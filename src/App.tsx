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
import { AmbientLifeSystem } from './cityLife/AmbientLifeSystem';
import { CityCollectibles } from './world/CityCollectibles';
import { HarborSpeedboat } from './world/HarborSpeedboat';
import { CityHelipadSystem } from './world/CityHelipad';
import { SkywatchTower } from './world/SkywatchTower';
import { SpeechBubbles, SpeechBubblesOverlay } from './social/SpeechBubbles';
import { hydrateResidentMemory } from './social/resident';
import { IntroCameraRig, IntroCinematicOverlay } from './ui/IntroCinematic';
import { HUD } from './ui/HUD';
import { TouchControls } from './ui/TouchControls';
import { InteriorScene } from './interiors/InteriorScene';

const FullMapModal = lazy(() =>
  import('./ui/FullMapModal').then((m) => ({ default: m.FullMapModal })),
);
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
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0b1018] p-6 text-center text-white">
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

function FramePacer() {
  const fpsLimit = useGameStore((s) => s.fpsLimit);
  const sceneInactive = useGameStore((s) => Boolean(s.websiteOverlay || s.isMapOpen || s.isPaused));
  const clock = useThree((s) => s.clock);
  const setFrameloop = useThree((s) => s.setFrameloop);
  const advance = useThree((s) => s.advance);
  const simTimeRef = useRef(0);

  useEffect(() => {
    const target = sceneInactive ? Math.min(fpsLimit, 20) : fpsLimit;
    if (target >= 120) {
      setFrameloop('always');
      clock.elapsedTime = simTimeRef.current;
      return;
    }

    // Preserve monotonic seconds across frameloop resets (R3F resets clock.elapsedTime to 0)
    simTimeRef.current = Math.max(simTimeRef.current, clock.elapsedTime);
    setFrameloop('never');
    clock.elapsedTime = simTimeRef.current;
    let raf = 0;
    let lastTime = performance.now();

    const minInterval = 1000 / target - 2.5;

    const tick = (now: number) => {
      const stepMs = now - lastTime;
      if (stepMs < 0) {
        lastTime = now;
      } else if (stepMs >= minInterval) {
        lastTime = now;
        simTimeRef.current += Math.min(0.1, Math.max(0.001, stepMs * 0.001));
        advance(simTimeRef.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [fpsLimit, sceneInactive, clock, setFrameloop, advance]);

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

function CityWorldScene() {
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);

  return (
    <>
      <AdaptiveQuality />
      <FramePacer />
      <IntroCameraRig />
      {!activeInteriorId ? (
        <>
          <AtmosphereSystem />
          <WeatherSystem />
          <TerrainAndRoads />
          <ProceduralCity />
          <LandmarkBuildings />
          <NavigationRibbon />
          <TrafficSystem />
          <PedestrianSystem />
          <AmbientLifeSystem />
          <CityCollectibles />
          <HarborSpeedboat />
          <CityHelipadSystem />
          <SkywatchTower />
          <SpeechBubbles />
          <VehicleController />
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
  const quality = useGameStore((s) => s.quality);

  const maxDpr = quality === 'ULTRA' ? 1.5 : quality === 'LOW' ? 0.85 : 1.25;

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
      <div className="relative h-screen w-screen overflow-hidden bg-[#0b1018]">
        <Canvas
          shadows={shadowsEnabled ? 'percentage' : false}
          dpr={Math.min(maxDpr, window.devicePixelRatio * renderScale)}
          camera={{ fov: 60, near: 2.0, far: 2800, position: [60, 170, -150] }}
          gl={{
            antialias: antiAliasing,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
        >
          <Suspense fallback={null}>
            <CityWorldScene />
          </Suspense>
        </Canvas>

        <IntroCinematicOverlay />
        <SpeechBubblesOverlay />
        <HUD />
        <TouchControls />
        <Suspense fallback={null}>
          <FullMapModal />
          <SettingsMenu />
          <WebsiteBrowserModal />
          <DreamHouseInspector />
        </Suspense>
      </div>
    </WebGLErrorBoundary>
  );
}
