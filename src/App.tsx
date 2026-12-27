import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { TrackMusicController } from './audio/TrackMusicController';
import { DrainageGrates } from './world/DrainageGrates';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isCityAudioMutedForVideo, useGameStore } from './store/useGameStore';
import { audioEngine } from './audio/AudioEngine';
import { detectSoftwareGl } from './utils/glCaps';
import { LoadingOverlay } from './ui/LoadingOverlay';
import { LiveAnnouncer } from './ui/LiveAnnouncer';
import { AtmosphereSystem } from './world/AtmosphereSystem';
import { WeatherSystem } from './world/WeatherSystem';
import { TerrainAndRoads } from './world/TerrainAndRoads';
import { Walkways } from './world/Walkways';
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
import { CarWashSystem } from './world/CarWashSystem';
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
const FullMapModal = lazy(() => import('./ui/FullMapModal').then((m) => ({ default: m.FullMapModal })));
import { GroceryPanel, ShopEntrancePrompt } from './ui/GroceryPanel';
import { CivicInfoCard } from './ui/CivicInfoCard';
import { CivicBuildings } from './world/CivicBuildings';
import { CityFacilities } from './world/CityFacilities';
import { BuildingDetailSystem } from './world/BuildingDetailSystem';
import { ProceduralInstancedProps } from './world/InstancedScatter';
import { VolumetricSunShafts } from './world/VolumetricSunShafts';
import { PlanarReflectionSurface } from './world/PlanarReflectionSurface';
import { VolumetricSmokeSystem } from './world/VolumetricSmokeSystem';
import { HeatHazeLayer } from './world/HeatHazeLayer';
import { GpuParticleSystem } from './world/GpuParticleSystem';
import { VehicleTrailSystem } from './world/VehicleTrailSystem';
import { MissionBeaconSystem } from './world/MissionBeaconSystem';
import { HeroCivilianWalker } from './cityLife/HeroCivilianWalker';
import { HeroStreetProps } from './world/HeroStreetProps';
import { HeroShowcaseBuildings } from './world/HeroShowcaseBuildings';
import { HeroServiceVehicles } from './world/HeroServiceVehicles';
import { MeridianHighStreetSlice } from './world/MeridianHighStreetSlice';
import { BlenderCityReplacement } from './world/BlenderCityReplacement';
import { BlenderExtendedAssets } from './world/BlenderExtendedAssets';
import { TimesSquareDistrict } from './world/TimesSquareDistrict';
import { PolicePursuitSystem } from './vehicles/PolicePursuitSystem';
import { EmergencyDispatchSystem } from './cityLife/EmergencyDispatchSystem';
import { TransportServiceSystem } from './cityLife/TransportServiceSystem';
import { PlaceDetailsPanel } from './ui/PlaceDetailsPanel';
import { WardrobePanel } from './ui/WardrobePanel';
import { BusinessDashboard } from './ui/BusinessDashboard';
import { ElevatorRideOverlay } from './ui/ElevatorRideOverlay';
import { NpcEconomyDriver } from './ui/NpcEconomyDriver';
import { TransactionHistory } from './ui/TransactionHistory';
import { MeridianRentalPanel } from './ui/MeridianRentalPanel';
const SettingsMenu = lazy(() => import('./ui/SettingsMenu').then((m) => ({ default: m.SettingsMenu })));
const WebsiteBrowserModal = lazy(() => import('./ui/WebsiteBrowserModal').then((m) => ({ default: m.WebsiteBrowserModal })));
const DreamHouseInspector = lazy(() => import('./ui/DreamHouseInspector').then((m) => ({ default: m.DreamHouseInspector })));
class WebGLErrorBoundary extends Component<{
    children: ReactNode;
    onRetry?: () => void;
}, {
    hasError: boolean;
    message: string;
}> {
    constructor(props: {
        children: ReactNode;
        onRetry?: () => void;
    }) {
        super(props);
        this.state = { hasError: false, message: '' };
    }
    static getDerivedStateFromError(err: Error) {
        return { hasError: true, message: err.message };
    }
    render() {
        if (this.state.hasError) {
            return (
                <div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="webgl-fallback-title"
                    className="fixed inset-0 flex h-dvh w-screen flex-col items-center justify-center overflow-y-auto bg-[#0b1018] p-6 text-center text-white"
                >
                    <h1 id="webgl-fallback-title" className="font-display text-2xl font-bold tracking-wider text-[#ffc23a] uppercase">
                        3D Renderer Unavailable
                    </h1>
                    <p className="mt-2 max-w-md text-sm text-slate-300">
                        FreeCity requires WebGL 2 graphics. WebGL could not initialize on this context — retry 3D startup once hardware graphics is ready.
                        {import.meta.env.DEV && this.state.message ? ` (${this.state.message})` : ''}
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                this.setState({ hasError: false });
                                this.props.onRetry?.();
                            }}
                            className="min-h-[44px] rounded bg-amber-400 px-5 py-2 text-xs font-bold tracking-wider text-slate-950 uppercase hover:bg-amber-300"
                        >
                            Retry 3D View
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}
function FramePacer({ isSoftGl }: {
    isSoftGl: boolean;
}) {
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
            if (typeof document !== 'undefined' && document.hidden) {
                lastTime = now;
                raf = requestAnimationFrame(tick);
                return;
            }
            const stepMs = now - lastTime;
            if (stepMs < 0) {
                lastTime = now;
            }
            else if (stepMs >= minInterval) {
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
function ViewportSync({ isSoftGl }: {
    isSoftGl: boolean;
}) {
    const { gl, camera } = useThree();
    const renderScale = useGameStore((s) => s.renderScale);
    useEffect(() => {
        const syncViewport = () => {
            const w = Math.max(1, window.innerWidth);
            const h = Math.max(1, window.innerHeight);
            const effectiveScale = Math.min(1.5, Math.max(0.5, renderScale));
            const dprCap = effectiveScale > 1 ? 1.5 : 1.25;
            const dpr = isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, dprCap) * effectiveScale;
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
function ShaderWarmup() {
    const { gl, scene, camera } = useThree();
    const warmedRef = useRef(false);
    useEffect(() => {
        if (warmedRef.current)
            return;
        warmedRef.current = true;
        const raf = requestAnimationFrame(() => {
            if (typeof gl.compileAsync === 'function') {
                void gl.compileAsync(scene, camera).catch(() => {});
            }
        });
        return () => cancelAnimationFrame(raf);
    }, [gl, scene, camera]);
    return null;
}
function RenderTelemetryProbe() {
    const { gl } = useThree();
    useEffect(() => {
        const timer = window.setInterval(() => {
            const s = useGameStore.getState();
            const win = window as unknown as Record<string, unknown>;
            const nearestVeh = Object.values(s.vehicles).reduce<{ id: string; dist: number; pos: [number, number, number] } | null>((best, v) => {
                const d = Math.hypot(v.position[0] - s.playerPos[0], v.position[2] - s.playerPos[2]);
                if (!best || d < best.dist) return { id: v.id, dist: Number(d.toFixed(2)), pos: v.position };
                return best;
            }, null);
            win.__FC_RENDER_INFO__ = {
                calls: gl.info.render.calls,
                triangles: gl.info.render.triangles,
                geometries: gl.info.memory.geometries,
                textures: gl.info.memory.textures,
                programs: gl.info.programs?.length ?? 0,
                quality: s.quality,
                fps: s.fps,
                playerPos: s.playerPos,
                playerSpeed: s.playerSpeed,
                activeVehicleId: s.activeVehicleId,
                nearestVehicle: nearestVeh,
                activeInteriorId: s.activeInteriorId,
                landmarkFloor: s.landmarkFloor,
                isMapOpen: s.isMapOpen,
                webglContextLost: s.webglContextLost,
            };
        }, 1000);
        return () => window.clearInterval(timer);
    }, [gl]);
    return null;
}
function CityWorldScene({ isSoftGl }: {
    isSoftGl: boolean;
}) {
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const quality = useGameStore((s) => s.quality);
    const isLow = quality === 'LOW';
    return (<>
      <ViewportSync isSoftGl={isSoftGl}/>
      <FramePacer isSoftGl={isSoftGl}/>
      <ShaderWarmup />
      <RenderTelemetryProbe />
      <IntroCameraRig />
      {!activeInteriorId ? (<>
          <AtmosphereSystem />
          <WeatherSystem />
          <TerrainAndRoads />
          <Walkways />
          <DrainageGrates />
          <ProceduralCity />
          <LandmarkBuildings />
          <CivicBuildings />
          <CityFacilities />
          <BuildingDetailSystem />
          <ProceduralInstancedProps />
          {!isLow && <VolumetricSunShafts />}
          <PlanarReflectionSurface />
          {!isLow && <VolumetricSmokeSystem />}
          {!isLow && <HeatHazeLayer />}
          <GpuParticleSystem />
          {!isLow && <VehicleTrailSystem />}
          <MissionBeaconSystem />
          <HeroCivilianWalker />
          <HeroStreetProps />
          {!isLow && <HeroShowcaseBuildings />}
          {!isLow && <HeroServiceVehicles />}
          <MeridianHighStreetSlice />
          <BlenderCityReplacement />
          <BlenderExtendedAssets />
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
          <EmergencyDispatchSystem />
          <TransportServiceSystem />
          <CarWashSystem />
          <PhysicsWorld />
        </>) : (<InteriorScene />)}
      <PlayerController />
      <PostEffects />
    </>);
}
export function App() {
    const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
    const antiAliasing = useGameStore((s) => s.antiAliasing);
    const renderScale = useGameStore((s) => s.renderScale);
    const introPlaying = useGameStore((s) => s.introPlaying);
    const isMapOpen = useGameStore((s) => s.isMapOpen);
    const isPaused = useGameStore((s) => s.isPaused);
    const webglContextLost = useGameStore((s) => s.webglContextLost);
    const setWebglContextLost = useGameStore((s) => s.setWebglContextLost);
    const hasSelectedPlace = useGameStore((s) => Boolean(s.selectedPlaceId));
    const hasWebsite = useGameStore((s) => Boolean(s.websiteOverlay));
    const hasExhibit = useGameStore((s) => Boolean(s.activeExhibit));
    const [canvasEpoch, setCanvasEpoch] = useState(0);
    const glCleanupRef = useRef<(() => void) | null>(null);
    const isSoftGl = detectSoftwareGl();
    const effectiveScale = Math.min(1.5, Math.max(0.5, renderScale));
    const dprCap = effectiveScale > 1 ? 1.5 : 1.25;
    const pixelRatio = isSoftGl || typeof window === 'undefined'
        ? 1
        : Math.max(0.5, Math.min(window.devicePixelRatio || 1, dprCap) * effectiveScale);

    useEffect(() => {
        void hydrateResidentMemory();
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const gs = useGameStore.getState();
        const prefersReduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
        if (prefersReduced) {
            gs.setReducedCameraMotion(true);
        }
    }, []);

    useEffect(() => {
        const clearTransientInput = () => {
            const gs = useGameStore.getState();
            gs.setTouchMove(0, 0);
            gs.setTouchSprint(false);
            gs.setTouchBrake(false);
            gs.setTouchJump(false);
            gs.setTouchClimb(0);
        };
        const onVisibility = () => {
            if (document.hidden) clearTransientInput();
        };
        window.addEventListener('blur', clearTransientInput);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            window.removeEventListener('blur', clearTransientInput);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, []);

    useEffect(() => {
        return () => {
            glCleanupRef.current?.();
            glCleanupRef.current = null;
        };
    }, []);

    useEffect(() => {
        const syncSilence = (state: ReturnType<typeof useGameStore.getState>) => {
            audioEngine.setVideoSilenced(isCityAudioMutedForVideo(state));
        };
        syncSilence(useGameStore.getState());
        return useGameStore.subscribe(syncSilence);
    }, []);

    return (
        <WebGLErrorBoundary
            onRetry={() => setCanvasEpoch((n) => n + 1)}
        >
            <div data-testid="city-app-root" data-state={introPlaying ? 'intro' : 'playing'} className="fixed inset-0 h-dvh w-screen overflow-hidden bg-[#0b1018]">
                <div className="relative z-[1] h-full w-full isolate overflow-hidden">
                    <div id="cinema-video-layer" className="pointer-events-none fixed inset-0 z-[1] overflow-hidden">
                        <CinemaVideoOverlay />
                    </div>
                    <div className="relative z-[2] h-full w-full">
                        <Canvas
                            key={canvasEpoch}
                            shadows={shadowsEnabled && !isSoftGl ? 'soft' : false}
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
                            onCreated={({ gl, scene, camera }) => {
                                if (import.meta.env.DEV) {
                                    // Dev-only handle so QA tooling can force a frame while the
                                    // editor window is backgrounded (browsers pause rAF there).
                                    (window as unknown as { __freecityGL?: unknown }).__freecityGL = { gl, scene, camera };
                                }
                                glCleanupRef.current?.();
                                const canvasEl = gl.domElement;
                                const onLost = (ev: Event) => {
                                    ev.preventDefault();
                                    setWebglContextLost(true);
                                };
                                const onRestored = () => {
                                    try {
                                        gl.resetState();
                                    }
                                    catch {
                                        // Safe no-op if driver has not finished initializing GL state
                                    }
                                    setWebglContextLost(false);
                                };
                                canvasEl.addEventListener('webglcontextlost', onLost, false);
                                canvasEl.addEventListener('webglcontextrestored', onRestored, false);
                                glCleanupRef.current = () => {
                                    canvasEl.removeEventListener('webglcontextlost', onLost);
                                    canvasEl.removeEventListener('webglcontextrestored', onRestored);
                                };
                            }}
                        >
                            <Suspense fallback={null}>
                                <CityWorldScene isSoftGl={isSoftGl} />
                            </Suspense>
                        </Canvas>
                    </div>
                </div>

                {!webglContextLost && (
                    <Suspense fallback={<LoadingOverlay variant="scene" />}>
                        <IntroCinematicOverlay />
                        <SpeechBubblesOverlay />
                        <HUD />
                        <TrackMusicController />
                        {hasSelectedPlace && <PlaceDetailsPanel />}
                        <TouchControls />
                    </Suspense>
                )}

                {webglContextLost && (
                    <div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="gl-lost-title"
                        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080c14]/95 p-6 text-center text-white"
                    >
                        <h2 id="gl-lost-title" className="font-display text-2xl font-bold tracking-wider text-amber-300 uppercase">
                            3D Graphics Context Paused
                        </h2>
                        <p className="mt-2 max-w-md text-sm text-slate-300">
                            The browser suspended WebGL rendering to reclaim graphics memory. Restore the High-Quality 3D scene to continue.
                        </p>
                        <div className="mt-5 flex flex-wrap justify-center gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setWebglContextLost(false);
                                    setCanvasEpoch((n) => n + 1);
                                }}
                                className="min-h-[44px] rounded bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 uppercase hover:bg-amber-300"
                            >
                                Restore 3D Scene
                            </button>
                        </div>
                    </div>
                )}

                <Suspense fallback={<LoadingOverlay variant="panel" />}>
                    <LiveAnnouncer />
                    {isMapOpen && <FullMapModal />}
                    {isPaused && <SettingsMenu />}
                    <GroceryPanel />
                    <WardrobePanel />
                    <BusinessDashboard />
                    <ElevatorRideOverlay />
                    <NpcEconomyDriver />
                    <TransactionHistory />
                    <MeridianRentalPanel />
                    <ShopEntrancePrompt />
                    <CivicInfoCard />
                    {hasWebsite && <WebsiteBrowserModal />}
                    {hasExhibit && <DreamHouseInspector />}
                </Suspense>
            </div>
        </WebGLErrorBoundary>
    );
}
