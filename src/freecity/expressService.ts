import { buildCoreNetwork, buildCoreStations, type CoreRoad } from './coreNetwork';
import type { Pt } from './geom';

export const EXPRESS_MAX_SPEED_MS = 40;
export const EXPRESS_ACCEL_MS2 = 1.1;
export const EXPRESS_BRAKE_MS2 = 1.3;
export const STATION_DWELL_S = 20;
export const TERMINAL_DWELL_S = 40;

export interface TrackFrame {
  x: number;
  z: number;
  headingX: number;
  headingZ: number;
  s: number;
}

export function trackLength(pts: readonly Pt[]): number {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return total;
}

export function frameAt(pts: readonly Pt[], s: number): TrackFrame {
  let remaining = Math.max(0, s);
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1];
    const [x1, z1] = pts[i];
    const seg = Math.hypot(x1 - x0, z1 - z0);
    if (remaining <= seg || i === pts.length - 1) {
      const t = seg === 0 ? 0 : Math.min(1, remaining / seg);
      const hx = seg === 0 ? 1 : (x1 - x0) / seg;
      const hz = seg === 0 ? 0 : (z1 - z0) / seg;
      return { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, headingX: hx, headingZ: hz, s };
    }
    remaining -= seg;
  }
  const last = pts[pts.length - 1];
  return { x: last[0], z: last[1], headingX: 1, headingZ: 0, s };
}

export function arcPositionOf(pts: readonly Pt[], x: number, z: number): number {
  let best = Infinity;
  let bestS = 0;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1];
    const [x1, z1] = pts[i];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len2 = dx * dx + dz * dz || 1;
    const seg = Math.sqrt(len2);
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / len2));
    const d = Math.hypot(x - (x0 + dx * t), z - (z0 + dz * t));
    if (d < best) {
      best = d;
      bestS = acc + seg * t;
    }
    acc += seg;
  }
  return bestS;
}

interface Phase {
  kind: 'dwell' | 'move';
  t0: number;
  t1: number;
  s0: number;
  s1: number;
  stationIndex: number | null;
  vp: number;
  ta: number;
  tb: number;
  da: number;
  db: number;
}

function movePhase(t0: number, s0: number, s1: number, stationIndex: number | null): Phase {
  const D = Math.abs(s1 - s0);
  const a = EXPRESS_ACCEL_MS2;
  const b = EXPRESS_BRAKE_MS2;
  const vp = Math.min(EXPRESS_MAX_SPEED_MS, Math.sqrt((2 * D * a * b) / (a + b)));
  const ta = vp / a;
  const tb = vp / b;
  const da = (vp * vp) / (2 * a);
  const db = (vp * vp) / (2 * b);
  const cruise = Math.max(0, D - da - db);
  const tc = cruise / vp;
  return { kind: 'move', t0, t1: t0 + ta + tc + tb, s0, s1, stationIndex, vp, ta, tb, da, db };
}

function dwellPhase(t0: number, s: number, dwell: number, stationIndex: number | null): Phase {
  return { kind: 'dwell', t0, t1: t0 + dwell, s0: s, s1: s, stationIndex, vp: 0, ta: 0, tb: 0, da: 0, db: 0 };
}

export interface ExpressSchedule {
  period: number;
  phases: Phase[];
  length: number;
  stations: { stationIndex: number; s: number }[];
}

export function buildExpressSchedule(track: CoreRoad, stationS: { stationIndex: number; s: number }[]): ExpressSchedule {
  const L = trackLength(track.pts);
  const forward = [...stationS].sort((p, q) => p.s - q.s);
  const reverse = [...forward].reverse();
  const stops: { s: number; dwell: number; stationIndex: number | null }[] = [
    { s: 0, dwell: TERMINAL_DWELL_S, stationIndex: null },
    ...forward.map((st) => ({ s: st.s, dwell: STATION_DWELL_S, stationIndex: st.stationIndex })),
    { s: L, dwell: TERMINAL_DWELL_S, stationIndex: null },
    ...reverse.map((st) => ({ s: st.s, dwell: STATION_DWELL_S, stationIndex: st.stationIndex })),
    { s: 0, dwell: 0, stationIndex: null },
  ];
  const phases: Phase[] = [];
  let t = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    const here = stops[i];
    const next = stops[i + 1];
    phases.push(dwellPhase(t, here.s, here.dwell, here.stationIndex));
    t += here.dwell;
    const mv = movePhase(t, here.s, next.s, null);
    phases.push(mv);
    t = mv.t1;
  }
  return { period: t, phases, length: L, stations: stationS };
}

export interface TrainState {
  s: number;
  speed: number;
  atStation: number | null;
  doorsOpen: boolean;
  stopped: boolean;
}

export function trainStateAt(schedule: ExpressSchedule, time: number): TrainState {
  const t = ((time % schedule.period) + schedule.period) % schedule.period;
  for (const p of schedule.phases) {
    if (t < p.t0 || t >= p.t1) continue;
    if (p.kind === 'dwell') {
      const station = p.stationIndex;
      return { s: p.s0, speed: 0, atStation: station, doorsOpen: station !== null, stopped: true };
    }
    const u = t - p.t0;
    const dir = Math.sign(p.s1 - p.s0) || 1;
    let dist: number;
    let speed: number;
    if (u < p.ta) {
      speed = EXPRESS_ACCEL_MS2 * u;
      dist = 0.5 * EXPRESS_ACCEL_MS2 * u * u;
    } else if (u < p.t1 - p.t0 - p.tb) {
      speed = p.vp;
      dist = p.da + p.vp * (u - p.ta);
    } else {
      const rem = p.t1 - p.t0 - u;
      speed = EXPRESS_BRAKE_MS2 * rem;
      dist = Math.abs(p.s1 - p.s0) - 0.5 * EXPRESS_BRAKE_MS2 * rem * rem;
    }
    return { s: p.s0 + dir * dist, speed, atStation: null, doorsOpen: false, stopped: false };
  }
  const last = schedule.phases[schedule.phases.length - 1];
  return { s: last.s1, speed: 0, atStation: null, doorsOpen: false, stopped: true };
}

export function buildExpressFromCore(seed = 17) {
  const roads = buildCoreNetwork(seed);
  const track = roads.find((r) => r.cls === 'track')!;
  const stations = buildCoreStations(roads);
  const stationS = stations.map((st, i) => ({ stationIndex: i, s: arcPositionOf(track.pts, st.x, st.z) }));
  return { track, stations, schedule: buildExpressSchedule(track, stationS) };
}

export function canBoardOrAlight(state: TrainState, stationIndex: number): boolean {
  return state.doorsOpen && state.stopped && state.atStation === stationIndex;
}
