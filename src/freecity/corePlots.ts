import { obbCorners, obbDistToPolyline, obbOverlap, type Obb, type Pt } from './geom';
import { buildCoreNetwork, type CoreRoad } from './coreNetwork';
import { CORE_POLY, inCore } from './corePolygon';
import { distPointPolyEdge } from './geom';

export type PlotKind = 'shop' | 'midrise' | 'tower';

export interface CorePlot extends Obb {
  id: string;
  kind: PlotKind;
  road: string;
}

const SETBACK = 4;
const CLEAR_FROM_PLACE = 26;
const EDGE_MARGIN = 10;
const STEP = 26;

const KIND_SIZES: Record<PlotKind, { frontage: [number, number]; depth: [number, number] }> = {
  shop: { frontage: [12, 16], depth: [14, 18] },
  midrise: { frontage: [20, 26], depth: [20, 26] },
  tower: { frontage: [30, 36], depth: [30, 36] },
};

const ROAD_ACCEPT: Record<string, number> = { highway: 0.7, avenue: 0.85, street: 0.6, lane: 0.3, track: 0 };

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

function pointAlong(line: readonly Pt[], dist: number): { p: Pt; tx: number; tz: number } {
  let remaining = dist;
  for (let i = 1; i < line.length; i++) {
    const [x0, z0] = line[i - 1];
    const [x1, z1] = line[i];
    const seg = Math.hypot(x1 - x0, z1 - z0);
    if (remaining <= seg || i === line.length - 1) {
      const t = seg === 0 ? 0 : Math.min(1, remaining / seg);
      const tl = seg || 1;
      return { p: [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], tx: (x1 - x0) / tl, tz: (z1 - z0) / tl };
    }
    remaining -= seg;
  }
  const last = line[line.length - 1];
  return { p: last, tx: 1, tz: 0 };
}

function lineLength(line: readonly Pt[]): number {
  let total = 0;
  for (let i = 1; i < line.length; i++) total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  return total;
}

export function buildCorePlots(roads: CoreRoad[], places: readonly Pt[], seed = 41): CorePlot[] {
  const rnd = mulberry32(seed);
  const plots: CorePlot[] = [];
  let n = 0;

  const accepts = (box: Obb, host: CoreRoad): boolean => {
    for (const [x, z] of obbCorners(box)) {
      if (!inCore(x, z) || distPointPolyEdge(x, z, CORE_POLY) < EDGE_MARGIN) return false;
    }
    for (const r of roads) {
      const d = obbDistToPolyline(box, r.pts);
      const need = r === host ? r.width / 2 + SETBACK / 2 : r.width / 2 + SETBACK;
      if (d < need) return false;
    }
    for (const p of plots) if (obbOverlap(box, p, 2)) return false;
    for (const [px, pz] of places) if (Math.hypot(box.cx - px, box.cz - pz) < CLEAR_FROM_PLACE) return false;
    return true;
  };

  for (const road of roads) {
    if (road.cls === 'track') continue;
    const total = lineLength(road.pts);
    const accept = ROAD_ACCEPT[road.cls] ?? 0.5;
    for (let s = STEP / 2; s < total; s += STEP) {
      const { p, tx, tz } = pointAlong(road.pts, s);
      const nx = -tz;
      const nz = tx;
      for (const side of [1, -1]) {
        if (rnd() > accept) continue;
        const kindRoll = rnd();
        const kind: PlotKind = (road.cls === 'avenue' || road.cls === 'highway') && kindRoll < 0.35 ? 'tower' : kindRoll < 0.6 ? 'shop' : 'midrise';
        const sz = KIND_SIZES[kind];
        const frontage = sz.frontage[0] + rnd() * (sz.frontage[1] - sz.frontage[0]);
        const depth = sz.depth[0] + rnd() * (sz.depth[1] - sz.depth[0]);
        const offset = road.width / 2 + SETBACK + depth / 2;
        const box: Obb = {
          cx: p[0] + nx * side * offset,
          cz: p[1] + nz * side * offset,
          w: frontage,
          d: depth,
          rot: Math.atan2(tz, tx),
        };
        if (!accepts(box, road)) continue;
        plots.push({ ...box, id: `core-plot-${n++}`, kind, road: road.id });
      }
    }
  }
  return plots;
}

export interface PlotIssue {
  code: string;
  plot: string;
  detail: string;
}

export function validateCorePlots(plots: CorePlot[], roads: CoreRoad[], places: readonly Pt[]): PlotIssue[] {
  const issues: PlotIssue[] = [];
  for (const p of plots) {
    if (!inCore(p.cx, p.cz)) issues.push({ code: 'OFF_CORE', plot: p.id, detail: 'outside the coastline' });
    for (const r of roads) {
      if (obbDistToPolyline(p, r.pts) < r.width / 2) issues.push({ code: 'ON_ROAD', plot: p.id, detail: `touches ${r.id}` });
    }
    for (const [px, pz] of places) {
      if (Math.hypot(p.cx - px, p.cz - pz) < CLEAR_FROM_PLACE) issues.push({ code: 'ON_PLACE', plot: p.id, detail: 'too close to an existing place' });
    }
  }
  for (let i = 0; i < plots.length; i++) {
    for (let j = i + 1; j < plots.length; j++) {
      if (obbOverlap(plots[i], plots[j], 0)) issues.push({ code: 'PLOT_OVERLAP', plot: plots[i].id, detail: `overlaps ${plots[j].id}` });
    }
  }
  return issues;
}

export function buildCorePlan(seed = 41) {
  const roads = buildCoreNetwork(17);
  return { roads, plots: buildCorePlots(roads, [], seed) };
}
