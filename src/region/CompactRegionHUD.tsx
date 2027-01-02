import { useEffect, useMemo, useState } from 'react';
import type { RegionPlan, RegionService, ServiceId } from './compactRegion';
import type { RegionCameraView } from './regionRuntime';
import { PRIORITY_LANDMARK_IDS, type AppearanceRegistry } from './siteMetadata';
import {
  LIFT_BUILDINGS,
  LIFT_BUILDING_IDS,
  canEnterLift,
  canExitLift,
  findNearestLiftBuilding,
  panelButtons,
  type LiftId,
} from './elevatorBank';
import { CompactMiniMap } from './CompactMiniMap';
import { useCompactRegionStore } from './useCompactRegionStore';

const VIEW_LABELS: Record<RegionCameraView, string> = {
  window: 'Window',
  interior: 'Interior',
  cinematic: 'Cinematic',
};

export function CompactRegionHUD({
  plan,
  services,
  registry,
}: {
  plan: RegionPlan;
  services: readonly [RegionService, RegionService];
  registry: AppearanceRegistry | null;
}) {
  const playerPos = useCompactRegionStore((s) => s.playerPos);
  const playerLevel = useCompactRegionStore((s) => s.playerLevel);
  const activeStopIndex = useCompactRegionStore((s) => s.activeStopIndex);
  const journey = useCompactRegionStore((s) => s.journey);
  const telemetry = useCompactRegionStore((s) => s.telemetry);
  const doorOpenRatio = useCompactRegionStore((s) => s.doorOpenRatio);
  const reducedMotion = useCompactRegionStore((s) => s.reducedMotion);
  const lowGraphics = useCompactRegionStore((s) => s.lowGraphics);
  const loadedSiteCount = useCompactRegionStore((s) => s.loadedSiteCount);
  const loadedSiteBytes = useCompactRegionStore((s) => s.loadedSiteBytes);
  const activeInteriorLights = useCompactRegionStore((s) => s.activeInteriorLights);
  const stationDrawerOpen = useCompactRegionStore((s) => s.stationDrawerOpen);
  const navTarget = useCompactRegionStore((s) => s.navTarget);
  const timeOfDay = useCompactRegionStore((s) => s.timeOfDay);
  const audioMuted = useCompactRegionStore((s) => s.audioMuted);
  const lifts = useCompactRegionStore((s) => s.lifts);
  const liftBanks = useCompactRegionStore((s) => s.liftBanks);
  const activeLiftBuilding = useCompactRegionStore((s) => s.activeLiftBuilding);
  const insideLift = useCompactRegionStore((s) => s.insideLift);
  const activeBuildingFloor = useCompactRegionStore((s) => s.activeBuildingFloor);
  const nearbyNpc = useCompactRegionStore((s) => s.nearbyNpc);
  const npcStats = useCompactRegionStore((s) => s.npcStats);
  const toast = useCompactRegionStore((s) => s.toast);

  const setView = useCompactRegionStore((s) => s.setView);
  const setSeat = useCompactRegionStore((s) => s.setSeat);
  const setDestination = useCompactRegionStore((s) => s.setDestination);
  const setNavTarget = useCompactRegionStore((s) => s.setNavTarget);
  const toggleReducedMotion = useCompactRegionStore((s) => s.toggleReducedMotion);
  const toggleLowGraphics = useCompactRegionStore((s) => s.toggleLowGraphics);
  const cycleTimeOfDay = useCompactRegionStore((s) => s.cycleTimeOfDay);
  const toggleAudioMuted = useCompactRegionStore((s) => s.toggleAudioMuted);
  const setStationDrawerOpen = useCompactRegionStore((s) => s.setStationDrawerOpen);
  const boardTrain = useCompactRegionStore((s) => s.boardTrain);
  const disembarkTrain = useCompactRegionStore((s) => s.disembarkTrain);
  const moveToStationPlatform = useCompactRegionStore((s) => s.moveToStationPlatform);
  const exitPlatformToSurface = useCompactRegionStore((s) => s.exitPlatformToSurface);
  const callLift = useCompactRegionStore((s) => s.callLift);
  const enterLift = useCompactRegionStore((s) => s.enterLift);
  const selectLiftFloor = useCompactRegionStore((s) => s.selectLiftFloor);
  const exitLift = useCompactRegionStore((s) => s.exitLift);
  const visitLiftBuilding = useCompactRegionStore((s) => s.visitLiftBuilding);
  const greetNearbyNpc = useCompactRegionStore((s) => s.greetNearbyNpc);
  const setToast = useCompactRegionStore((s) => s.setToast);

  const nearbyLiftBuildingId =
    !journey && !insideLift && playerLevel === 'surface'
      ? findNearestLiftBuilding(playerPos[0], playerPos[2], 48)
      : null;
  const activeLiftSpec = LIFT_BUILDINGS[insideLift ? activeLiftBuilding : nearbyLiftBuildingId ?? activeLiftBuilding];
  const floorBtns = useMemo(() => panelButtons(activeLiftSpec.floors), [activeLiftSpec.floors]);
  const displayedLifts = insideLift
    ? lifts
    : nearbyLiftBuildingId
      ? liftBanks[nearbyLiftBuildingId]
      : lifts;

  const [drawerTab, setDrawerTab] = useState<'stations' | 'sites'>('stations');
  const [search, setSearch] = useState('');
  const [tour, setTour] = useState({ npc: false, t1: false, harbor: false, lift: false });
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    setTour((prev) => {
      const next = {
        npc: prev.npc || (toast ? toast.includes(': "') : false),
        t1: prev.t1 || journey?.serviceId === 'T1',
        harbor:
          prev.harbor ||
          (playerLevel === 'T2' && activeStopIndex === 2) ||
          (journey?.serviceId === 'T2' && telemetry.T2?.station === 2 && telemetry.T2?.doorsOpen === true),
        lift: prev.lift || activeBuildingFloor >= 2,
      };
      if (next.npc === prev.npc && next.t1 === prev.t1 && next.harbor === prev.harbor && next.lift === prev.lift) {
        return prev;
      }
      return next;
    });
  }, [toast, journey, playerLevel, activeStopIndex, telemetry, activeBuildingFloor]);

  const tourDone = [tour.npc, tour.t1, tour.harbor, tour.lift].filter(Boolean).length;

  const serviceById: Record<ServiceId, RegionService> = { T1: services[0], T2: services[1] };

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(id);
  }, [toast, setToast]);

  const filteredSites = useMemo(() => {
    if (!registry) return [];
    const q = search.trim().toLowerCase();
    const list = q
      ? registry.sites.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.city.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q),
        )
      : [
          ...registry.sites.filter((s) => (PRIORITY_LANDMARK_IDS as readonly string[]).includes(s.id)),
          ...registry.sites.filter((s) => !(PRIORITY_LANDMARK_IDS as readonly string[]).includes(s.id)),
        ];
    return list.slice(0, 40);
  }, [registry, search]);

  const activeService = journey
    ? serviceById[journey.serviceId]
    : playerLevel !== 'surface'
      ? serviceById[playerLevel]
      : null;
  const activeTelemetry = activeService ? telemetry[activeService.id] : null;
  const activeDoorRatio = activeService ? doorOpenRatio[activeService.id] : 0;
  const canBoardHere =
    !journey &&
    activeService &&
    activeTelemetry &&
    activeStopIndex !== null &&
    activeTelemetry.stopped &&
    activeTelemetry.doorsOpen &&
    activeTelemetry.station === activeStopIndex;
  const canDisembark =
    !!journey && !!activeTelemetry && activeTelemetry.stopped && activeTelemetry.doorsOpen && activeTelemetry.station !== null;

  const doorLabel =
    activeDoorRatio > 0.88
      ? 'DOORS OPEN'
      : activeDoorRatio > 0.04
        ? activeTelemetry?.dwellRemainingS && activeTelemetry.dwellRemainingS <= 2
          ? 'CLOSING'
          : 'OPENING'
        : 'DOORS CLOSED';

  const navDist = navTarget
    ? Math.round(Math.hypot(navTarget.x - playerPos[0], navTarget.z - playerPos[2]))
    : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 font-sans text-slate-100">
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-lg border border-slate-700/80 bg-slate-950/82 px-3.5 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-200">
              Compact Region · 3 Cities · 650 Named Sites
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-slate-400">
            <span>
              XYZ {Math.round(playerPos[0])}, {playerPos[1].toFixed(1)}, {Math.round(playerPos[2])}
            </span>
            <span>
              Level: {playerLevel === 'surface' ? 'Surface' : playerLevel === 'T1' ? 'T1 Underground' : 'T2 Elevated'}
            </span>
            <span>
              GLBs: {loadedSiteCount} ({(loadedSiteBytes / 1048576).toFixed(1)} MB)
            </span>
            <span>Lights: {activeInteriorLights}</span>
            <span>NPCs: {npcStats.visible}/{npcStats.total}</span>
          </div>
          {navTarget && navDist !== null && (
            <div className="mt-1.5 flex items-center justify-between gap-3 rounded border border-cyan-500/40 bg-cyan-950/40 px-2 py-1 text-[11px] text-cyan-200">
              <span className="truncate">
                Waypoint: <strong>{navTarget.name}</strong> · {navDist} m
              </span>
              <button
                type="button"
                onClick={() => setNavTarget(null)}
                className="text-[10px] font-semibold uppercase text-cyan-300 hover:text-white"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowTour((v) => !v)}
            className="rounded-md border border-indigo-400/50 bg-indigo-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-500/25"
          >
            Tour {tourDone}/4
          </button>
          <button
            type="button"
            onClick={cycleTimeOfDay}
            className="rounded-md border border-amber-500/40 bg-slate-900/85 px-2.5 py-1.5 text-[11px] font-medium capitalize text-amber-200 hover:bg-slate-800"
          >
            Sky: {timeOfDay}
          </button>
          <button
            type="button"
            onClick={toggleAudioMuted}
            className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition ${
              audioMuted
                ? 'border-slate-700 bg-slate-900/80 text-slate-400 hover:bg-slate-800'
                : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
            }`}
          >
            {audioMuted ? 'Audio: OFF' : 'Audio: ON'}
          </button>
          <button
            type="button"
            onClick={toggleReducedMotion}
            className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition ${
              reducedMotion
                ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {reducedMotion ? 'Reduced Motion: ON' : 'Reduced Motion: OFF'}
          </button>
          <button
            type="button"
            onClick={toggleLowGraphics}
            className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition ${
              lowGraphics
                ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {lowGraphics ? 'Low GFX: ON' : 'Low GFX: OFF'}
          </button>
          {!journey && (
            <button
              type="button"
              onClick={() => setStationDrawerOpen(!stationDrawerOpen)}
              className="rounded-md border border-slate-600 bg-slate-900/85 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 hover:bg-slate-800"
            >
              Map &amp; Rail (Tab)
            </button>
          )}
          <a
            href="/"
            className="rounded-md border border-slate-700 bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-slate-800"
          >
            Classic FreeCity
          </a>
        </div>
      </div>

      {nearbyNpc && !journey && !insideLift && (
        <div className="pointer-events-auto fixed bottom-28 left-4 z-30">
          <button
            type="button"
            onClick={greetNearbyNpc}
            className="flex items-center gap-2 rounded-lg border border-cyan-400/60 bg-slate-950/92 px-3 py-1.5 text-xs font-medium text-cyan-100 shadow-lg backdrop-blur hover:bg-slate-900"
          >
            <span className="rounded bg-cyan-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950">E</span>
            <span>
              Talk to <strong>{nearbyNpc.name}</strong> ({nearbyNpc.role})
            </span>
          </button>
        </div>
      )}

      {showTour && (
        <div className="pointer-events-auto fixed left-4 top-24 w-64 rounded-lg border border-indigo-500/40 bg-slate-950/92 p-3 text-xs shadow-xl backdrop-blur-md">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-indigo-300">
            <span>Scenic Tour ({tourDone}/4)</span>
            <button type="button" onClick={() => setShowTour(false)} className="text-slate-400 hover:text-white">
              Hide
            </button>
          </div>
          <ul className="space-y-1 text-[11px]">
            <li className={tour.npc ? 'text-emerald-300' : 'text-slate-300'}>{tour.npc ? '✓' : '○'} Greet a resident (E)</li>
            <li className={tour.t1 ? 'text-emerald-300' : 'text-slate-300'}>{tour.t1 ? '✓' : '○'} Ride T1 Local Metro</li>
            <li className={tour.harbor ? 'text-emerald-300' : 'text-slate-300'}>{tour.harbor ? '✓' : '○'} Reach Harbor Central (T2)</li>
            <li className={tour.lift ? 'text-emerald-300' : 'text-slate-300'}>{tour.lift ? '✓' : '○'} Ride a lift to Floor 2+</li>
          </ul>
        </div>
      )}

      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-20 -translate-x-1/2 rounded-md border border-cyan-500/50 bg-slate-950/92 px-4 py-1.5 text-xs font-medium text-cyan-100 shadow-lg backdrop-blur">
          {toast}
        </div>
      )}

      {stationDrawerOpen && !journey && (
        <div className="pointer-events-auto fixed right-4 top-20 flex max-h-[72vh] w-84 flex-col rounded-xl border border-slate-700/90 bg-slate-950/94 p-3 shadow-2xl backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setDrawerTab('stations')}
                className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                  drawerTab === 'stations' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Rail (11)
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('sites')}
                className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                  drawerTab === 'sites' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Named Sites (650)
              </button>
            </div>
            <button
              type="button"
              onClick={() => setStationDrawerOpen(false)}
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              Close
            </button>
          </div>

          {drawerTab === 'stations' ? (
            <div className="overflow-y-auto pr-1">
              <div className="mb-3 flex flex-col gap-1">
                {LIFT_BUILDING_IDS.map((id) => {
                  const spec = LIFT_BUILDINGS[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => visitLiftBuilding(id)}
                      className="flex w-full items-center justify-between rounded-md border border-amber-500/45 bg-amber-500/12 px-2.5 py-1.5 text-left text-xs font-semibold text-amber-200 hover:bg-amber-500/22"
                    >
                      <span className="truncate">Shortcut: {spec.name} (Lifts A &amp; B)</span>
                      <span className="ml-2 shrink-0 font-mono text-[10px]">{spec.floors}F</span>
                    </button>
                  );
                })}
              </div>
              {services.map((svc) => (
                <div key={svc.id} className="mb-3">
                  <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    <span>
                      {svc.id} · {svc.name}
                    </span>
                    <span>{svc.stops.length} stops</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {svc.stops.map((st, idx) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => moveToStationPlatform(svc, idx)}
                        className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-xs transition ${
                          playerLevel === svc.id && activeStopIndex === idx
                            ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-100'
                            : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{st.name}</span>
                        <span className="ml-2 font-mono text-[10px] uppercase text-slate-400">{st.city}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 650 named destinations..."
                className="mb-2 w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
              <div className="overflow-y-auto pr-1">
                {filteredSites.map((s) => {
                  const d = Math.round(Math.hypot(s.entryWorldXZ[0] - playerPos[0], s.entryWorldXZ[1] - playerPos[2]));
                  return (
                    <div
                      key={s.id}
                      className="mb-1.5 flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-900/70 px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-slate-100">{s.name}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {s.city} · {d} m · {(s.bytes / 1048576).toFixed(1)} MB
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNavTarget({
                            id: s.id,
                            name: s.name,
                            city: s.city,
                            x: s.entryWorldXZ[0],
                            z: s.entryWorldXZ[1],
                          });
                          setToast(`Waypoint set: ${s.name} (${d} m)`);
                        }}
                        className="shrink-0 rounded border border-cyan-500/50 bg-cyan-500/15 px-2 py-1 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/30"
                      >
                        Nav
                      </button>
                    </div>
                  );
                })}
                <div className="mt-1 text-center font-mono text-[10px] text-slate-500">
                  Generic 1,400 context roofs excluded from directory
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex items-end justify-between gap-4">
        {journey && activeService && activeTelemetry ? (
          <div className="pointer-events-auto w-full max-w-2xl rounded-xl border border-slate-700/90 bg-slate-950/88 p-4 shadow-2xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      journey.serviceId === 'T1' ? 'bg-cyan-500/20 text-cyan-300' : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {journey.serviceId}
                  </span>
                  <span className="text-sm font-bold text-white">{activeService.name}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      activeTelemetry.doorsOpen
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {doorLabel}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  {activeTelemetry.stationName ? (
                    <>
                      At <strong>{activeTelemetry.stationName}</strong> · Dwell {activeTelemetry.dwellRemainingS}s
                    </>
                  ) : (
                    <>
                      Next stop: <strong>{activeTelemetry.nextName}</strong> · Toward {activeTelemetry.terminusName}
                    </>
                  )}
                </div>
              </div>

              <div className="text-right font-mono">
                <div className="text-lg font-bold text-white">{activeTelemetry.speedKmh} km/h</div>
                <div className="text-[11px] text-slate-400">
                  {activeTelemetry.arrived ? 'ARRIVED' : `${activeTelemetry.remainingM} m to destination`}
                </div>
              </div>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-150 ${
                  journey.serviceId === 'T1' ? 'bg-cyan-400' : 'bg-amber-400'
                }`}
                style={{ width: `${activeTelemetry.progressPct}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['window', 'interior', 'cinematic'] as RegionCameraView[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                      journey.view === v
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {VIEW_LABELS[v]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSeat(journey.seat === 'right' ? 'left' : 'right')}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800"
                >
                  Seat: {journey.seat === 'right' ? 'Right' : 'Left'}
                </button>
                <label className="ml-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                  Dest:
                  <select
                    value={journey.destination}
                    onChange={(e) => setDestination(Number(e.target.value))}
                    className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100"
                  >
                    {activeService.stops.map((st, idx) => (
                      <option key={st.id} value={idx}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                type="button"
                disabled={!canDisembark}
                onClick={() => disembarkTrain(activeService)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                  canDisembark
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'cursor-not-allowed border border-slate-700 bg-slate-900 text-slate-500'
                }`}
              >
                {canDisembark ? 'Disembark (E)' : 'Locked While Moving'}
              </button>
            </div>
          </div>
        ) : activeService && activeTelemetry && activeStopIndex !== null ? (
          <div className="pointer-events-auto w-full max-w-xl rounded-xl border border-slate-700/90 bg-slate-950/88 p-4 shadow-2xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Platform Display · {activeService.id} {activeService.name}
                </div>
                <div className="mt-0.5 text-sm font-bold text-white">
                  {activeService.stops[activeStopIndex]?.name}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  {activeTelemetry.station === activeStopIndex && activeTelemetry.doorsOpen ? (
                    <>Train stopped · {doorLabel} ({activeTelemetry.dwellRemainingS}s remaining)</>
                  ) : (
                    <>
                      Train is {activeTelemetry.stationName ? `at ${activeTelemetry.stationName}` : `moving toward ${activeTelemetry.nextName}`} ({activeTelemetry.speedKmh} km/h)
                    </>
                  )}
                </div>
              </div>
              <span
                className={`shrink-0 rounded px-2 py-1 font-mono text-[10px] font-bold ${
                  canBoardHere ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {canBoardHere ? 'BOARDING' : 'WAITING'}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!canBoardHere}
                onClick={() => boardTrain(activeService, activeStopIndex)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                  canBoardHere
                    ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                    : 'cursor-not-allowed border border-slate-700 bg-slate-900 text-slate-500'
                }`}
              >
                {canBoardHere ? 'Board Train (E)' : 'Wait for Train'}
              </button>
              <button
                type="button"
                onClick={() => exitPlatformToSurface(activeService, activeStopIndex)}
                className="rounded-md border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Exit via Ramp to Street
              </button>
            </div>
          </div>
        ) : insideLift ? (
          <div className="pointer-events-auto w-full max-w-lg rounded-xl border border-amber-500/60 bg-slate-950/92 p-4 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
                  {activeLiftSpec.name} · Lift {insideLift}
                </div>
                <div className="text-sm font-bold text-white">
                  Floor {lifts[insideLift].floor === 1 ? 'G' : lifts[insideLift].floor} · {lifts[insideLift].phase.toUpperCase()}
                  {lifts[insideLift].phase === 'moving' ? ` → ${lifts[insideLift].target === 1 ? 'G' : lifts[insideLift].target}` : ''}
                </div>
              </div>
              <button
                type="button"
                disabled={!canExitLift(lifts[insideLift]).ok}
                onClick={exitLift}
                className={`rounded-md px-3.5 py-1.5 text-xs font-bold ${
                  canExitLift(lifts[insideLift]).ok
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'cursor-not-allowed border border-slate-700 bg-slate-900 text-slate-500'
                }`}
              >
                {canExitLift(lifts[insideLift]).ok ? 'Exit Lift' : 'Doors Locked'}
              </button>
            </div>
            <div className="mt-3 grid max-h-36 grid-cols-7 gap-1.5 overflow-y-auto pr-1">
              {floorBtns.map((btn) => (
                <button
                  key={btn.floor}
                  type="button"
                  onClick={() => selectLiftFloor(btn.floor)}
                  disabled={lifts[insideLift].phase !== 'idle'}
                  className={`rounded border py-1 font-mono text-xs font-bold transition ${
                    lifts[insideLift].floor === btn.floor
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : lifts[insideLift].target === btn.floor && lifts[insideLift].phase !== 'idle'
                        ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 disabled:opacity-50'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        ) : nearbyLiftBuildingId ? (
          <div className="pointer-events-auto w-full max-w-lg rounded-xl border border-amber-500/50 bg-slate-950/90 p-4 shadow-2xl backdrop-blur-md">
            <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
              {activeLiftSpec.name} · Floor {activeBuildingFloor === 1 ? 'G' : activeBuildingFloor} Landing ({activeLiftSpec.floors}F)
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              {(['A', 'B'] as LiftId[]).map((id) => {
                const st = displayedLifts[id];
                const canIn = canEnterLift(st, activeBuildingFloor).ok;
                return (
                  <div key={id} className="rounded-lg border border-slate-700 bg-slate-900/80 p-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-white">
                      <span>Lift {id}</span>
                      <span className="font-mono text-[10px] text-slate-300">
                        F{st.floor === 1 ? 'G' : st.floor} · {st.phase}
                      </span>
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => callLift(id, activeBuildingFloor, nearbyLiftBuildingId)}
                        className="flex-1 rounded border border-slate-600 bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-100 hover:bg-slate-700"
                      >
                        Call
                      </button>
                      <button
                        type="button"
                        disabled={!canIn}
                        onClick={() => enterLift(id, nearbyLiftBuildingId)}
                        className={`flex-1 rounded px-2 py-1 text-[11px] font-bold ${
                          canIn
                            ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                            : 'cursor-not-allowed border border-slate-700 bg-slate-900 text-slate-500'
                        }`}
                      >
                        Enter
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto rounded-lg border border-slate-700/80 bg-slate-950/80 px-3.5 py-2 text-xs text-slate-300 backdrop-blur">
            Surface exploration · WASD/Arrows move · Drag or Q turn · Shift sprint · Walk station ramp or Tab map
          </div>
        )}

        <div className="flex flex-col items-end gap-2">
          <div className="hidden md:block">
            <CompactMiniMap plan={plan} services={services} registry={registry} />
          </div>
          <div className="hidden rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 font-mono text-[10px] text-slate-400 md:block">
            E board/exit · C camera · M reduced motion · Tab map
          </div>
        </div>
      </div>
    </div>
  );
}
