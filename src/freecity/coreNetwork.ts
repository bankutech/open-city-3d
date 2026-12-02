import { distPointPolyline, type Pt } from './geom';
import { CORE_POLY, nearestOnCoreEdge, projectIntoCore } from './corePolygon';

export type CoreRoadClass = 'highway' | 'avenue' | 'street' | 'lane' | 'track';

export interface CoreStation {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface CoreRoad {
  id: string;
  cls: CoreRoadClass;
  width: number;
  pts: Pt[];
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const sampleCurve = (from: Pt, to: Pt, bend: number, steps: number, wobble: number, phase: number): Pt[] => {
  const [x0, z0] = from;
  const [x1, z1] = to;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len;
  const nz = dx / len;
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const off = bend * Math.sin(Math.PI * t) + wobble * Math.sin(t * Math.PI * 3 + phase) * Math.sin(Math.PI * t);
    pts.push([x0 + dx * t + nx * off, z0 + dz * t + nz * off]);
  }
  return pts;
};

export function buildCoreNetwork(seed = 17): CoreRoad[] {
  const rnd = mulberry32(seed);
  const roads: CoreRoad[] = [];

  roads.push({
    id: 'core-highway-coast',
    cls: 'highway',
    width: 22,
    pts: [...CORE_POLY, CORE_POLY[0]],
  });

  const avenueSpecs: { id: string; from: Pt; to: Pt; bend: number }[] = [
    { id: 'core-avenue-north-shore', from: [-600, -210], to: [600, -170], bend: 46 },
    { id: 'core-avenue-harbour', from: [-600, 230], to: [600, 280], bend: -38 },
    { id: 'core-avenue-west-gate', from: [-360, -600], to: [-300, 600], bend: 52 },
    { id: 'core-avenue-old-town', from: [110, -600], to: [140, 600], bend: -34 },
    { id: 'core-boulevard-diagonal', from: [-600, -560], to: [330, 600], bend: 70 },
  ];
  for (const spec of avenueSpecs) {
    const start = nearestOnCoreEdge(spec.from[0], spec.from[1]);
    const end = nearestOnCoreEdge(spec.to[0], spec.to[1]);
    const pts = sampleCurve(start, end, spec.bend, 28, 16, rnd() * 6).map(([x, z]): Pt => projectIntoCore(x, z, 6));
    const isHighway = spec.id === 'core-boulevard-diagonal';
    roads.push({ id: spec.id, cls: isHighway ? 'highway' : 'avenue', width: isHighway ? 24 : 20, pts });
  }

  const railStart = nearestOnCoreEdge(-600, 120);
  const railEnd = nearestOnCoreEdge(600, 150);
  const trackPts = sampleCurve(railStart, railEnd, 40, 40, 2, rnd() * 6).map(([x, z]): Pt => projectIntoCore(x, z, 10));
  roads.push({ id: 'core-track-rail', cls: 'track', width: 6, pts: trackPts });

  const avenues = roads.filter((r) => r.cls === 'avenue' || r.cls === 'highway');
  const pointOn = (road: CoreRoad, lo: number, hi: number): Pt => {
    const idx = Math.floor(lo + rnd() * (hi - lo) * (road.pts.length - 1));
    return road.pts[Math.min(road.pts.length - 1, idx)];
  };

  for (let k = 0; k < 18; k++) {
    const host = avenues[Math.floor(rnd() * avenues.length)];
    const at = pointOn(host, 0.05, 0.95);
    const branchLen = 90 + rnd() * 110;
    const ref = host.pts[Math.max(0, Math.floor(host.pts.length / 2) - 1)];
    const head = Math.atan2(at[1] - ref[1], at[0] - ref[0]);
    const turn = (rnd() < 0.5 ? -1 : 1) * (Math.PI / 2 - rnd() * 0.4);
    const ang = head + turn;
    let end: Pt = [at[0] + Math.cos(ang) * branchLen, at[1] + Math.sin(ang) * branchLen];
    for (let s = 0; s < 12 && (!inCoreSafe(end)); s++) {
      end = [at[0] + (end[0] - at[0]) * 0.85, at[1] + (end[1] - at[1]) * 0.85];
    }
    const pts = sampleCurve(at, end, (rnd() - 0.5) * 50, 10, 3, rnd() * 6).map(([x, z]): Pt => projectIntoCore(x, z, 6));
    const streetLen = pts.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
    if (streetLen < 30) continue;
    roads.push({ id: `core-street-${k}`, cls: 'street', width: 12, pts });
  }

  for (let k = 0; k < 8; k++) {
    const host = avenues[Math.floor(rnd() * avenues.length)];
    const at = pointOn(host, 0.1, 0.9);
    const sideways = rnd() < 0.5;
    const len = 70 + rnd() * 60;
    const tangent = host.pts[Math.min(host.pts.length - 1, 1)];
    const dx = tangent[0] - host.pts[0][0];
    const dz = tangent[1] - host.pts[0][1];
    const dl = Math.hypot(dx, dz) || 1;
    const sign = rnd() < 0.5 ? 1 : -1;
    const nx = sideways ? (-dz / dl) * sign : (dx / dl) * sign;
    const nz = sideways ? (dx / dl) * sign : (dz / dl) * sign;
    let end: Pt = [at[0] + nx * len, at[1] + nz * len];
    for (let s = 0; s < 12 && !inCoreSafe(end); s++) {
      end = [at[0] + (end[0] - at[0]) * 0.85, at[1] + (end[1] - at[1]) * 0.85];
    }
    const lanePts: Pt[] = [at, end].map(([x, z]): Pt => projectIntoCore(x, z, 6));
    const laneLen = Math.hypot(lanePts[1][0] - lanePts[0][0], lanePts[1][1] - lanePts[0][1]);
    if (laneLen < 30) continue;
    roads.push({ id: `core-lane-${k}`, cls: 'lane', width: 8, pts: lanePts });
  }

  return roads;
}

export function buildCoreStations(roads: CoreRoad[]): CoreStation[] {
  const track = roads.find((r) => r.cls === 'track');
  if (!track) return [];
  const fractions = [0.1, 0.3, 0.5, 0.7, 0.9];
  return fractions.map((t, i) => {
    const [x, z] = track.pts[Math.round(t * (track.pts.length - 1))];
    return { id: `core-station-${i + 1}`, name: `Express Station ${i + 1}`, x, z };
  });
}

function inCoreSafe(p: Pt): boolean {
  return projectIntoCore(p[0], p[1], 6)[0] === p[0] && projectIntoCore(p[0], p[1], 6)[1] === p[1];
}

export interface CoreIssue {
  code: string;
  road: string;
  detail: string;
}

export function validateCoreNetwork(roads: CoreRoad[]): CoreIssue[] {
  const issues: CoreIssue[] = [];
  for (const r of roads) {
    if (r.cls === 'highway' && r.id === 'core-highway-coast') continue;
    for (const [x, z] of r.pts) {
      if (projectIntoCore(x, z, 0)[0] !== x || projectIntoCore(x, z, 0)[1] !== z) {
        issues.push({ code: 'OUT_OF_CORE', road: r.id, detail: `point ${x.toFixed(0)},${z.toFixed(0)} leaves the coastline` });
        break;
      }
    }
    let length = 0;
    for (let i = 1; i < r.pts.length; i++) {
      length += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
    }
    if (length < 30) issues.push({ code: 'SLIVER', road: r.id, detail: `length ${length.toFixed(0)} m is too short` });
  }
  return issues;
}

export function coreComponents(allRoads: CoreRoad[], touch = 4): number {
  const roads = allRoads.filter((r) => r.cls !== 'track');
  const parent = roads.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < roads.length; i++) {
    for (let j = i + 1; j < roads.length; j++) {
      const a = roads[i];
      const b = roads[j];
      const near = a.pts.some((p) => distPointPolyline(p[0], p[1], b.pts) <= touch + b.width / 2)
        || b.pts.some((p) => distPointPolyline(p[0], p[1], a.pts) <= touch + a.width / 2);
      if (near) parent[find(i)] = find(j);
    }
  }
  return new Set(roads.map((_, i) => find(i))).size;
}
