import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { ROAD_COORDS } from '../config/cityLayout';
import {
  distPointPolyline, obbCorners, obbDistToPolyline, obbFromPlace, obbOverlap, polyIsSimple,
  segsIntersect, type Obb, type Pt,
} from './geom';
import { inInlandWater, isLand, slopeAt } from './worldQuery';
import {
  AIRPORT_SPEC, CORRIDOR_CLEARANCE, ISLANDS, LAKES, NEW_DISTRICTS, NEW_LAND, NEW_ROADS,
  OLD_NETWORK_ANCHORS, RAIL_LINES,
} from './worldSpec';

export interface Issue {
  code: string;
  subject: string;
  detail: string;
}

const sample = (line: readonly Pt[], step = 25): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i];
    const [bx, bz] = line[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  out.push(line[line.length - 1]);
  return out;
};

export interface SurfaceLine {
  id: string;
  kind: 'road' | 'rail';
  grade: string;
  halfWidth: number;
  pts: readonly Pt[];
}

export function surfaceLines(): SurfaceLine[] {
  const roads = NEW_ROADS.map((r): SurfaceLine => ({ id: r.id, kind: 'road', grade: r.grade, halfWidth: r.width / 2, pts: r.pts }));
  const rails = RAIL_LINES.flatMap((l) =>
    l.segments.map((s, i): SurfaceLine => ({ id: `${l.id}#${i}`, kind: l.kind, grade: s.grade, halfWidth: 6, pts: s.pts })),
  );
  return [...roads, ...rails];
}

export function validateWorld(): Issue[] {
  const issues: Issue[] = [];
  const add = (code: string, subject: string, detail: string) => issues.push({ code, subject, detail });

  if (!polyIsSimple(NEW_LAND)) add('LAND_SELF_INTERSECT', 'NEW_LAND', 'coast polygon crosses itself');
  for (const l of LAKES) {
    if (!polyIsSimple(l.outline)) add('LAKE_SELF_INTERSECT', l.id, 'lake outline crosses itself');
    if (!l.outline.every(([x, z]) => isLand(x, z) || inInlandWater(x, z))) add('LAKE_OFF_LAND', l.id, 'lake outline leaves the landmass');
  }
  for (const i of ISLANDS) if (isLand(i.x, i.z) === false) add('ISLAND_DRY', i.id, 'island centre not land');

  const places = ALL_CITY_PLACES.map((p) => ({ id: p.id, name: p.name, obb: obbFromPlace(p.position[0], p.position[2], p.size[0], p.size[2]) }));

  for (const d of NEW_DISTRICTS) {
    const corners = obbCorners(d.box, 0);
    if (!corners.every(([x, z]) => isLand(x, z))) add('DISTRICT_OFF_LAND', d.id, 'a corner is in water or off the landmass');
    for (const [x, z] of sample(corners.concat([corners[0]]), 20)) {
      if (inInlandWater(x, z)) { add('DISTRICT_IN_WATER', d.id, 'edge crosses a lake or channel'); break; }
    }
    for (const o of NEW_DISTRICTS) {
      if (o.id < d.id && obbOverlap(d.box, o.box, 4)) add('DISTRICT_OVERLAP', `${o.id} / ${d.id}`, 'footprints overlap or sit within 4 m');
    }
    for (const p of places) {
      if (obbOverlap(d.box, p.obb, 8)) add('DISTRICT_HITS_PLACE', `${d.id} / ${p.id}`, `${p.name} overlaps the district box`);
    }
    for (const s of surfaceLines()) {
      if (s.grade === 'tunnel') continue;
      if (d.access?.includes(s.id.split('#')[0])) continue;
      const clear = s.kind === 'road' ? s.halfWidth + 6 : CORRIDOR_CLEARANCE;
      const dist = obbDistToPolyline(d.box as Obb, s.pts);
      if (dist < clear) add('DISTRICT_NEAR_CORRIDOR', `${d.id} / ${s.id}`, `${dist.toFixed(1)} m, needs ${clear.toFixed(1)} m`);
    }
    for (const w of AIRPORT_SPEC.platform ? [AIRPORT_SPEC.platform] : []) {
      const box: Obb = { cx: (w.minX + w.maxX) / 2, cz: (w.minZ + w.maxZ) / 2, w: w.maxX - w.minX, d: w.maxZ - w.minZ, rot: 0 };
      if (obbOverlap(d.box, box, 10)) add('DISTRICT_ON_AIRPORT', d.id, 'overlaps the airport platform');
    }
  }

  const lines = surfaceLines();
  for (const s of lines) {
    for (const [x, z] of sample(s.pts, 30)) {
      if (!isLand(x, z)) { add('LINE_IN_WATER', s.id, `point (${x.toFixed(0)}, ${z.toFixed(0)}) is not on land`); break; }
    }
    if (s.grade === 'tunnel') continue;
    for (const p of places) {
      const clear = s.halfWidth + (s.kind === 'road' ? 4 : 10);
      const dist = obbDistToPolyline(p.obb, s.pts);
      if (dist < clear) add('LINE_HITS_PLACE', `${s.id} / ${p.id}`, `${p.name} is ${dist.toFixed(1)} m away, needs ${clear.toFixed(1)} m`);
    }
  }

  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const a = lines[i];
      const b = lines[j];
      if (a.id.split('#')[0] === b.id.split('#')[0]) continue;
      if (a.grade !== 'ground' && b.grade !== 'ground' && a.grade !== b.grade) continue;
      if (a.grade === 'tunnel' || b.grade === 'tunnel') {
        if (a.grade !== b.grade) continue;
      }
      let hit = false;
      for (let p = 0; p < a.pts.length - 1 && !hit; p++)
        for (let q = 0; q < b.pts.length - 1 && !hit; q++)
          if (segsIntersect(a.pts[p], a.pts[p + 1], b.pts[q], b.pts[q + 1])) hit = true;
      if (!hit) continue;
      const sameLevel = a.grade === b.grade;
      if (sameLevel && (a.kind === 'road') !== (b.kind === 'road')) add('AT_GRADE_CROSSING', `${a.id} x ${b.id}`, `${a.kind} and ${b.kind} cross at the same level`);
      if (sameLevel && a.kind !== 'road' && b.kind !== 'road') add('RAIL_AT_GRADE', `${a.id} x ${b.id}`, 'two rail lines cross at the same level');
    }
  }

  for (const l of RAIL_LINES) {
    for (const st of l.stations) {
      if (!isLand(st.x, st.z)) add('STATION_OFF_LAND', st.id, 'station not on land');
      const segs = l.segments.filter((s) => s.grade === st.grade);
      const d = Math.min(...segs.map((s) => distPointPolyline(st.x, st.z, s.pts)), Infinity);
      if (!(d <= 4)) add('STATION_OFF_LINE', st.id, `${Number.isFinite(d) ? d.toFixed(1) : 'no segment of its grade'} m from its line`);
    }
  }

  const ends = (r: { pts: readonly Pt[] }) => [r.pts[0], r.pts[r.pts.length - 1]] as const;
  const nodes: Pt[] = [...OLD_NETWORK_ANCHORS];
  const lattice = (x: number, z: number) => ROAD_COORDS.some((c) => Math.abs(c - x) < 1) || ROAD_COORDS.some((c) => Math.abs(c - z) < 1);
  for (const a of OLD_NETWORK_ANCHORS) if (!lattice(a[0], a[1])) add('ANCHOR_NOT_ON_ROAD', `${a}`, 'anchor not on an existing road line');
  const parent = new Map<string, string>(NEW_ROADS.map((r) => [r.id, r.id]));
  const find = (k: string): string => (parent.get(k) === k ? k : (parent.set(k, find(parent.get(k)!)), parent.get(k)!));
  const touches = (r: { pts: readonly Pt[] }, p: Pt) => distPointPolyline(p[0], p[1], r.pts) <= 8;
  for (const a of NEW_ROADS) {
    for (const b of NEW_ROADS) {
      if (a.id >= b.id) continue;
      if (ends(a).some((p) => touches(b, p)) || ends(b).some((p) => touches(a, p))) parent.set(find(a.id), find(b.id));
    }
  }
  const root = find(NEW_ROADS[0].id);
  for (const r of NEW_ROADS) if (find(r.id) !== root) add('ROAD_DISCONNECTED', r.id, 'not joined to the main new network');
  if (!NEW_ROADS.some((r) => ends(r).some((p) => nodes.some((n) => Math.hypot(p[0] - n[0], p[1] - n[1]) <= 8)))) add('NO_OLD_CITY_LINK', 'network', 'no new road meets the old grid');
  const gate = NEW_ROADS.find((r) => r.id === AIRPORT_SPEC.accessRoadId);
  if (!gate) add('AIRPORT_NO_ACCESS', 'airport', 'access road missing');
  else if (Math.abs(gate.pts[gate.pts.length - 1][1] - AIRPORT_SPEC.platform.minZ) > 6) add('AIRPORT_ACCESS_GAP', gate.id, 'does not reach the airport boundary');

  for (const rw of AIRPORT_SPEC.runways) {
    const p = AIRPORT_SPEC.platform;
    for (const end of [rw.a, rw.b]) {
      const dz = end[1] < 0 ? end[1] - rw.resa : end[1] + rw.resa;
      if (end[0] - rw.width / 2 < p.minX || end[0] + rw.width / 2 > p.maxX || dz < p.minZ || dz > p.maxZ) add('RUNWAY_OUTSIDE_PLATFORM', rw.id, 'runway or safety area leaves the platform');
    }
  }

  for (const d of NEW_DISTRICTS) {
    const c: Pt = [d.box.cx, d.box.cz];
    if (d.landUse !== 'park' && d.landUse !== 'open' && slopeAt(c[0], c[1]) > 0.18) add('DISTRICT_TOO_STEEP', d.id, `slope ${slopeAt(c[0], c[1]).toFixed(2)}`);
  }
  void LAKES;
  return issues;
}
