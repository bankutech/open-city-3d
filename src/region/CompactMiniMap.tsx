import { useMemo, useState } from 'react';
import type { RegionPlan, RegionService } from './compactRegion';
import { PRIORITY_LANDMARK_IDS, type AppearanceRegistry } from './siteMetadata';
import { useCompactRegionStore } from './useCompactRegionStore';

export function projectToMiniMap(
  x: number,
  z: number,
  bounds: RegionPlan['bounds'],
  width: number,
  height: number,
  pad = 8,
): [number, number] {
  const rx = (x - bounds.minX) / Math.max(1, bounds.maxX - bounds.minX);
  const rz = (z - bounds.minZ) / Math.max(1, bounds.maxZ - bounds.minZ);
  return [pad + rx * (width - pad * 2), pad + rz * (height - pad * 2)];
}

export function CompactMiniMap({
  plan,
  services,
  registry,
}: {
  plan: RegionPlan;
  services: readonly [RegionService, RegionService];
  registry: AppearanceRegistry | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const playerPos = useCompactRegionStore((s) => s.playerPos);
  const telemetry = useCompactRegionStore((s) => s.telemetry);
  const navTarget = useCompactRegionStore((s) => s.navTarget);
  const setNavTarget = useCompactRegionStore((s) => s.setNavTarget);
  const setToast = useCompactRegionStore((s) => s.setToast);

  const width = expanded ? 320 : 196;
  const height = expanded ? 210 : 130;

  const landPoints = useMemo(
    () => plan.land.map(([x, z]) => projectToMiniMap(x, z, plan.bounds, width, height).join(',')).join(' '),
    [plan, width, height],
  );
  const riverPoints = useMemo(
    () => plan.river.map(([x, z]) => projectToMiniMap(x, z, plan.bounds, width, height).join(',')).join(' '),
    [plan, width, height],
  );
  const t1Points = useMemo(
    () => services[0].points.map(([x, z]) => projectToMiniMap(x, z, plan.bounds, width, height).join(',')).join(' '),
    [services, plan.bounds, width, height],
  );
  const t2Points = useMemo(
    () => services[1].points.map(([x, z]) => projectToMiniMap(x, z, plan.bounds, width, height).join(',')).join(' '),
    [services, plan.bounds, width, height],
  );
  const landmarks = useMemo(() => {
    if (!registry) return [];
    return registry.sites.filter((s) => (PRIORITY_LANDMARK_IDS as readonly string[]).includes(s.id));
  }, [registry]);

  const [px, py] = projectToMiniMap(playerPos[0], playerPos[2], plan.bounds, width, height);
  const t1Tel = telemetry.T1;
  const t2Tel = telemetry.T2;
  const t1Pos = t1Tel ? projectToMiniMap(t1Tel.x, t1Tel.z, plan.bounds, width, height) : null;
  const t2Pos = t2Tel ? projectToMiniMap(t2Tel.x, t2Tel.z, plan.bounds, width, height) : null;
  const navPos = navTarget ? projectToMiniMap(navTarget.x, navTarget.z, plan.bounds, width, height) : null;

  return (
    <div
      className="pointer-events-auto rounded-lg border border-slate-700/90 bg-slate-950/88 p-2 shadow-xl backdrop-blur-md"
      data-testid="compact-minimap"
    >
      <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-wider text-slate-400">
        <span>Region Map</span>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="rounded border border-slate-700 px-1.5 py-0.5 text-slate-300 hover:bg-slate-800"
        >
          {expanded ? 'Shrink' : 'Expand'}
        </button>
      </div>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block rounded bg-[#153c52]">
        <polygon points={landPoints} fill="#2f4a3c" stroke="#6c8d74" strokeWidth={0.9} />
        <polyline points={riverPoints} fill="none" stroke="#38bdf8" strokeWidth={2.2} strokeOpacity={0.75} />
        <polyline points={t1Points} fill="none" stroke="#06b6d4" strokeWidth={1.6} strokeDasharray="3 2" />
        <polyline points={t2Points} fill="none" stroke="#f59e0b" strokeWidth={1.8} />

        {services[0].stops.map((st) => {
          const [sx, sy] = projectToMiniMap(st.platform[0], st.platform[1], plan.bounds, width, height);
          return <circle key={st.id} cx={sx} cy={sy} r={2} fill="#67e8f9" />;
        })}
        {services[1].stops.map((st) => {
          const [sx, sy] = projectToMiniMap(st.platform[0], st.platform[1], plan.bounds, width, height);
          return <circle key={st.id} cx={sx} cy={sy} r={2.8} fill="#fcd34d" stroke="#0f172a" strokeWidth={0.6} />;
        })}

        {expanded &&
          landmarks.map((lm) => {
            const [lx, ly] = projectToMiniMap(lm.entryWorldXZ[0], lm.entryWorldXZ[1], plan.bounds, width, height);
            return (
              <circle
                key={lm.id}
                cx={lx}
                cy={ly}
                r={3.2}
                fill="#e2e8f0"
                stroke="#0f172a"
                strokeWidth={0.7}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setNavTarget({
                    id: lm.id,
                    name: lm.name,
                    city: lm.city,
                    x: lm.entryWorldXZ[0],
                    z: lm.entryWorldXZ[1],
                  });
                  setToast(`Waypoint set: ${lm.name}`);
                }}
              >
                <title>{lm.name}</title>
              </circle>
            );
          })}

        {navPos && (
          <>
            <line x1={px} y1={py} x2={navPos[0]} y2={navPos[1]} stroke="#22d3ee" strokeWidth={1} strokeDasharray="2 2" />
            <circle cx={navPos[0]} cy={navPos[1]} r={4} fill="none" stroke="#22d3ee" strokeWidth={1.3} />
          </>
        )}
        {t1Pos && <circle cx={t1Pos[0]} cy={t1Pos[1]} r={3.4} fill="#06b6d4" stroke="#ffffff" strokeWidth={0.9} />}
        {t2Pos && <circle cx={t2Pos[0]} cy={t2Pos[1]} r={3.8} fill="#f59e0b" stroke="#ffffff" strokeWidth={0.9} />}
        <circle cx={px} cy={py} r={3.2} fill="#f43f5e" stroke="#ffffff" strokeWidth={1} />
      </svg>
      <div className="mt-1 flex items-center justify-between font-mono text-[9px] text-slate-400">
        <span className="flex items-center gap-1">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-400" /> T1
          <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400" /> T2
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-rose-500" /> You
        </span>
      </div>
    </div>
  );
}
