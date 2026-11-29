import { Component, lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  isCityAudioMutedForVideo,
  useGameStore,
  type GraphicsQuality,
} from './store/useGameStore';
import { audioEngine } from './audio/AudioEngine';
import { clampDelta } from './utils/frameDelta';
import { detectSoftwareGl } from './utils/glCaps';
import { AtmosphereSystem } from './world/AtmosphereSystem';
import { WeatherSystem } from './world/WeatherSystem';
import { TerrainAndRoads } from './world/TerrainAndRoads';
import { ProceduralCity } from './world/ProceduralCity';
import { LandmarkBuildings } from './world/LandmarkBuildings';
import { NavigationRibbon } from './world/NavigationRibbon';
import { PostEffects } from './world/PostEffects';
import { PlayerController } from './player/PlayerController';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { VehicleController } from './vehicles/VehicleController';
import { TrafficSystem } from './cityLife/TrafficSystem';
import { PedestrianSystem } from './cityLife/PedestrianSystem';
import { AirportLivingSystem } from './cityLife/AirportLivingSystem';
import { AmbientLifeSystem } from './cityLife/AmbientLifeSystem';
import { CityCollectibles } from './world/CityCollectibles';
import { HarborSpeedboat } from './world/HarborSpeedboat';
import { BeachWaterPark } from './world/BeachWaterPark';
import { CityHelipadSystem } from './world/CityHelipad';
import { SkywatchTower } from './world/SkywatchTower';
import { SpeechBubbles, SpeechBubblesOverlay } from './social/SpeechBubbles';
import { hydrateResidentMemory } from './social/resident';
import { IntroCameraRig, IntroCinematicOverlay } from './ui/IntroCinematic';
import { HUD } from './ui/HUD';
import { TouchControls } from './ui/TouchControls';
import { InteriorScene } from './interiors/InteriorScene';
import { CinemaVideoOverlay } from './interiors/CinemaVideoOverlay';

const FullMapModal = lazy(() =>
  import('./ui/FullMapModal').then((m) => ({ default: m.FullMapModal })),
);
import { GroceryPanel, ShopEntrancePrompt } from './ui/GroceryPanel';
import { CivicInfoCard } from './ui/CivicInfoCard';
import { CivicBuildings } from './world/CivicBuildings';
import { CityFacilities } from './world/CityFacilities';
import { TimesSquareDistrict } from './world/TimesSquareDistrict';
import { PolicePursuitSystem } from './vehicles/PolicePursuitSystem';
import { PlaceDetailsPanel } from './ui/PlaceDetailsPanel';
const SettingsMenu = lazy(() =>
  import('./ui/SettingsMenu').then((m) => ({ default: m.SettingsMenu })),
);
const WebsiteBrowserModal = lazy(() =>
  import('./ui/WebsiteBrowserModal').then((m) => ({ default: m.WebsiteBrowserModal })),
);
const DreamHouseInspector = lazy(() =>
  import('./ui/DreamHouseInspector').then((m) => ({ default: m.DreamHouseInspector })),
);

class WebGLErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(err: Error) {
    return { hasError: true, message: err.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex h-dvh w-screen flex-col items-center justify-center overflow-hidden bg-[#0b1018] p-6 text-center text-white">
          <h1 className="font-display text-2xl font-bold tracking-wider text-[#ffc23a] uppercase">
            WebGL Renderer Unavailable
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            Open City requires hardware-accelerated WebGL to render the 3D metropolis.
            {import.meta.env.DEV && this.state.message ? ` (${this.state.message})` : ''}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function FramePacer({ isSoftGl }: { isSoftGl: boolean }) {
  const fpsLimit = useGameStore((s) => s.fpsLimit);
  const sceneInactive = useGameStore((s) => Boolean(s.websiteOverlay || s.isMapOpen || s.isPaused));
  const clock = useThree((s) => s.clock);
  const gl = useThree((s) => s.gl);
  const setFrameloop = useThree((s) => s.setFrameloop);
  const advance = useThree((s) => s.advance);
  const simTimeRef = useRef(0);

  useEffect(() => {
    const target = isSoftGl
      ? sceneInactive
        ? 10
        : Math.min(fpsLimit, 18)
      : sceneInactive
        ? Math.min(fpsLimit, 20)
        : fpsLimit;

    if (!isSoftGl && !sceneInactive && fpsLimit >= 60) {
      setFrameloop('always');
      clock.elapsedTime = simTimeRef.current;
      return;
    }

    simTimeRef.current = Math.max(simTimeRef.current, clock.elapsedTime);
    setFrameloop('never');
    clock.elapsedTime = simTimeRef.current;
    let raf = 0;
    let lastTime = performance.now();
    let pendingSync: WebGLSync | null = null;
    const rawCtx = isSoftGl ? gl.getContext() : null;
    const gl2 = rawCtx && 'fenceSync' in rawCtx ? (rawCtx as WebGL2RenderingContext) : null;

    const minInterval = 1000 / Math.max(1, target) - 2.5;

    const tick = (now: number) => {
      if (pendingSync && gl2) {
        const status = gl2.clientWaitSync(pendingSync, 0, 0);
        if (status === gl2.TIMEOUT_EXPIRED) {
          raf = requestAnimationFrame(tick);
          return;
        }
        gl2.deleteSync(pendingSync);
        pendingSync = null;
      }

      const stepMs = now - lastTime;
      if (stepMs < 0) {
        lastTime = now;
      } else if (stepMs >= minInterval) {
        lastTime = now;
        simTimeRef.current += Math.min(0.1, Math.max(0.001, stepMs * 0.001));
        advance(simTimeRef.current);
        if (gl2) {
          pendingSync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl2.flush();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (pendingSync && gl2) {
        gl2.deleteSync(pendingSync);
      }
    };
  }, [fpsLimit, sceneInactive, isSoftGl, clock, gl, setFrameloop, advance]);

  return null;
}

const AUTO_QUALITY_CEILING: GraphicsQuality = 'HIGH';
const QUALITY_LADDER: GraphicsQuality[] = ['ULTRA', 'HIGH', 'MEDIUM', 'LOW'];

function AdaptiveQuality() {
  const acc = useRef({ time: 0, frames: 0, slowScore: 0, fastScore: 0, cooldown: 0 });

  useFrame((_, rawDelta) => {
    const dt = clampDelta(rawDelta);
    const s = useGameStore.getState();
    const a = acc.current;
    const inactive = s.introPlaying || s.isPaused || s.isMapOpen || Boolean(s.websiteOverlay) || s.activeInteriorId !== null;
    if (!s.autoQuality || inactive) {
      a.time = 0;
      a.frames = 0;
      a.slowScore = 0;
      a.fastScore = 0;
      return;
    }

    a.time += dt;
    a.frames += 1;
    a.cooldown = Math.max(0, a.cooldown - dt);
    if (a.time < 2) return;

    const fps = a.frames / a.time;
    a.time = 0;
    a.frames = 0;
    if (fps < 42) {
      a.slowScore += 2;
      a.fastScore = 0;
    } else if (fps > 57) {
      a.fastScore += 2;
      a.slowScore = 0;
    } else {
      a.slowScore = 0;
      a.fastScore = 0;
    }
    if (a.cooldown > 0) return;

    const idx = QUALITY_LADDER.indexOf(s.quality);
    if (a.slowScore >= 6 && idx < QUALITY_LADDER.length - 1) {
      s.applyQualityPreset(QUALITY_LADDER[idx + 1], true);
      a.slowScore = 0;
      a.cooldown = 10;
    } else if (a.fastScore >= 30 && idx > QUALITY_LADDER.indexOf(AUTO_QUALITY_CEILING)) {
      s.applyQualityPreset(QUALITY_LADDER[idx - 1], true);
      a.fastScore = 0;
      a.cooldown = 20;
    }
  });
  return null;
}

function ViewportSync({ isSoftGl }: { isSoftGl: boolean }) {
  const { gl, camera } = useThree();
  const renderScale = useGameStore((s) => s.renderScale);

  useEffect(() => {
    const syncViewport = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const dprCap = renderScale > 1 ? 1.75 : 1.35;
      const dpr = isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, dprCap) * renderScale;
      gl.setPixelRatio(Math.max(0.5, dpr));
      gl.setSize(w, h, false);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, [gl, camera, renderScale, isSoftGl]);

  return null;
}

function CityWorldScene({ isSoftGl }: { isSoftGl: boolean }) {
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);

  return (
    <>
      <ViewportSync isSoftGl={isSoftGl} />
      <AdaptiveQuality />
      <FramePacer isSoftGl={isSoftGl} />
      <IntroCameraRig />
      {!activeInteriorId ? (
        <>
          <AtmosphereSystem />
          <WeatherSystem />
          <TerrainAndRoads />
          <ProceduralCity />
          <LandmarkBuildings />
          <CivicBuildings />
          <CityFacilities />
          <TimesSquareDistrict />
          <NavigationRibbon />
          <TrafficSystem />
          <PedestrianSystem />
          <AirportLivingSystem />
          <AmbientLifeSystem />
          <CityCollectibles />
          <HarborSpeedboat />
          <BeachWaterPark />
          <CityHelipadSystem />
          <SkywatchTower />
          <SpeechBubbles />
          <VehicleController />
          <PolicePursuitSystem />
          <PhysicsWorld />
        </>
      ) : (
        <InteriorScene />
      )}
      <PlayerController />
      <PostEffects />
    </>
  );
}

export function App() {
  const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
  const antiAliasing = useGameStore((s) => s.antiAliasing);
  const renderScale = useGameStore((s) => s.renderScale);
  const introPlaying = useGameStore((s) => s.introPlaying);
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const isPaused = useGameStore((s) => s.isPaused);
  const hasSelectedPlace = useGameStore((s) => Boolean(s.selectedPlaceId));
  const hasWebsite = useGameStore((s) => Boolean(s.websiteOverlay));
  const hasExhibit = useGameStore((s) => Boolean(s.activeExhibit));
  const isSoftGl = detectSoftwareGl();
  const dprCap = renderScale > 1 ? 1.75 : 1.35;
  const pixelRatio =
    isSoftGl || typeof window === 'undefined'
      ? 1
      : Math.max(0.5, Math.min(window.devicePixelRatio || 1, dprCap) * renderScale);

  useEffect(() => {
    void hydrateResidentMemory();
  }, []);

  useEffect(() => {
    const syncSilence = (state: ReturnType<typeof useGameStore.getState>) => {
      audioEngine.setVideoSilenced(isCityAudioMutedForVideo(state));
    };
    syncSilence(useGameStore.getState());
    return useGameStore.subscribe(syncSilence);
  }, []);

  return (
    <WebGLErrorBoundary>
      <div
        data-testid="city-app-root"
        data-state={introPlaying ? 'intro' : 'playing'}
        className="fixed inset-0 h-dvh w-screen overflow-hidden bg-[#0b1018]"
      >
        <div className="relative z-[1] h-full w-full isolate overflow-hidden">
          <div id="cinema-video-layer" className="pointer-events-none fixed inset-0 z-[1] overflow-hidden">
            <CinemaVideoOverlay />
          </div>
          <div className="relative z-[2] h-full w-full">
            <Canvas
              shadows={shadowsEnabled && !isSoftGl ? true : false}
              dpr={pixelRatio}
              style={{ width: '100%', height: '100%', display: 'block' }}
              camera={{ fov: 60, near: 2.0, far: 2800, position: [60, 170, -150] }}
              gl={{
                antialias: antiAliasing && !isSoftGl,
                alpha: false,
                stencil: false,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.06,
              }}
            >
              <Suspense fallback={null}>
                <CityWorldScene isSoftGl={isSoftGl} />
              </Suspense>
            </Canvas>
          </div>
        </div>

        <IntroCinematicOverlay />
        <SpeechBubblesOverlay />
        <HUD />
        {hasSelectedPlace && <PlaceDetailsPanel />}
        <TouchControls />
        <Suspense fallback={null}>
          {isMapOpen && <FullMapModal />}
          {isPaused && <SettingsMenu />}
          <GroceryPanel />
          <ShopEntrancePrompt />
          <CivicInfoCard />
          {hasWebsite && <WebsiteBrowserModal />}
          {hasExhibit && <DreamHouseInspector />}
        </Suspense>
      </div>
    </WebGLErrorBoundary>
  );
}
