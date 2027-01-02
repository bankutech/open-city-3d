import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { validateRegion, type RegionPlan } from './compactRegion';
import { CompactAtmosphere } from './CompactAtmosphere';
import { CompactTerrainAndCity } from './CompactTerrainAndCity';
import { CompactRailNetwork } from './CompactRailNetwork';
import { CompactElevatorBank } from './CompactElevatorBank';
import { CompactStreetProps } from './CompactStreetProps';
import { CompactNpcSystem } from './CompactNpcSystem';
import { CompactRegionPlayer } from './CompactRegionPlayer';
import { CompactRegionHUD } from './CompactRegionHUD';
import { RegionAudioEngine } from './regionAudio';
import type { AppearanceRegistry, CompiledSiteCollision } from './siteMetadata';
import { useCompactRegionStore } from './useCompactRegionStore';

function RegionAudioBridge() {
  const engineRef = useRef<RegionAudioEngine | null>(null);
  const audioMuted = useCompactRegionStore((s) => s.audioMuted);
  const journey = useCompactRegionStore((s) => s.journey);
  const telemetry = useCompactRegionStore((s) => s.telemetry);
  const lifts = useCompactRegionStore((s) => s.lifts);
  const insideLift = useCompactRegionStore((s) => s.insideLift);

  useEffect(() => {
    const engine = new RegionAudioEngine();
    engineRef.current = engine;
    const unlock = () => engine.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setMuted(audioMuted);
  }, [audioMuted]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (journey) {
      const tel = telemetry[journey.serviceId];
      if (tel) {
        engine.updateRail(tel.speedKmh, true, tel.inTunnel, tel.doorsOpen);
      }
    } else {
      engine.updateRail(0, false, false, false);
    }
    engine.updateLift('A', lifts.A.phase, insideLift === 'A');
    engine.updateLift('B', lifts.B.phase, insideLift === 'B');
  }, [journey, telemetry, lifts, insideLift]);

  return null;
}

export default function CompactRegionApp() {
  const [plan, setPlan] = useState<RegionPlan | null>(null);
  const [registry, setRegistry] = useState<AppearanceRegistry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const collidersRef = useRef<Map<string, CompiledSiteCollision>>(new Map());
  const lowGraphics = useCompactRegionStore((s) => s.lowGraphics);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/models/blender/compact-region/layout.json').then((r) => {
        if (!r.ok) throw new Error(`Failed to load layout.json (${r.status})`);
        return r.json() as Promise<RegionPlan>;
      }),
      fetch('/models/blender/compact-region/appearance-site-registry.json')
        .then((r) => (r.ok ? (r.json() as Promise<AppearanceRegistry>) : null))
        .catch(() => null),
    ])
      .then(([loadedPlan, loadedReg]) => {
        if (!active) return;
        validateRegion(loadedPlan);
        setPlan(loadedPlan);
        setRegistry(loadedReg);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const services = useMemo(() => {
    if (!plan) return null;
    return validateRegion(plan);
  }, [plan]);

  if (error) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-slate-100">
        <h1 className="text-lg font-bold text-rose-400">Compact Region Failed to Load</h1>
        <p className="mt-2 max-w-md text-sm text-slate-300">{error}</p>
        <a
          href="/"
          className="mt-5 rounded-md border border-slate-600 bg-slate-900 px-4 py-2 text-xs font-semibold hover:bg-slate-800"
        >
          Return to Classic FreeCity
        </a>
      </div>
    );
  }

  if (!plan || !services) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-950 text-slate-100">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
        <p className="mt-4 font-mono text-xs uppercase tracking-widest text-slate-300">
          Loading Approved Compact Region (650 Sites · T1 &amp; T2 Rail)...
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      <Canvas
        dpr={lowGraphics ? [1, 1] : [1, 1.5]}
        camera={{ fov: 58, near: 0.25, far: 4800, position: [-1100, 12, -110] }}
        gl={{ antialias: !lowGraphics, powerPreference: 'high-performance' }}
      >
        <CompactAtmosphere />
        <CompactTerrainAndCity plan={plan} registry={registry} collidersRef={collidersRef} />
        <CompactRailNetwork services={services} />
        <CompactElevatorBank />
        <CompactStreetProps services={services} />
        <CompactNpcSystem plan={plan} services={services} />
        <CompactRegionPlayer plan={plan} services={services} collidersRef={collidersRef} />
      </Canvas>
      <RegionAudioBridge />
      <CompactRegionHUD plan={plan} services={services} registry={registry} />
    </div>
  );
}
