import { obbCorners, polyArea, polylineLength } from './geom';
import { surfaceLines } from './validate';
import {
  AIRPORT_SPEC, HILLS, ISLANDS, LAKES, NEW_DISTRICTS, NEW_LAND, NEW_ROADS, RAIL_LINES, WATERCOURSES,
  WORLD_EXTENT, WORLD_SPAN_X, WORLD_SPAN_Z,
} from './worldSpec';

const r1 = (n: number) => Math.round(n * 10) / 10;

export function buildLayoutJson() {
  const roadKm = NEW_ROADS.reduce((a, r) => a + polylineLength(r.pts), 0) / 1000;
  const railSegs = RAIL_LINES.flatMap((l) => l.segments.map((s) => ({ kind: l.kind, grade: s.grade, len: polylineLength(s.pts) })));
  const sum = (kind: string, grade?: string) => railSegs.filter((s) => s.kind === kind && (!grade || s.grade === grade)).reduce((a, s) => a + s.len, 0);
  return {
    schema: 'freecity-world-layout/1',
    units: 'metres, x east, z south, y up',
    extent: { ...WORLD_EXTENT, spanX: WORLD_SPAN_X, spanZ: WORLD_SPAN_Z },
    newLand: { polygon: NEW_LAND, areaKm2: r1(polyArea(NEW_LAND) / 1e4) / 100 },
    lakes: LAKES,
    watercourses: WATERCOURSES,
    islands: ISLANDS,
    hills: HILLS,
    districts: NEW_DISTRICTS.map((d) => ({
      id: d.id, name: d.name, zone: d.zone, landUse: d.landUse, density: d.density, pattern: d.pattern,
      program: d.program, access: d.access ?? [], center: [d.box.cx, d.box.cz], size: [d.box.w, d.box.d],
      rotationRad: r1(d.box.rot * 1000) / 1000, corners: obbCorners(d.box).map(([x, z]) => [r1(x), r1(z)]),
    })),
    roads: NEW_ROADS,
    rail: RAIL_LINES,
    airport: AIRPORT_SPEC,
    stats: {
      districts: NEW_DISTRICTS.length,
      roads: NEW_ROADS.length,
      roadKm: Math.round(roadKm * 100) / 100,
      railMetres: Math.round(sum('rail')),
      railTunnelMetres: Math.round(sum('rail', 'tunnel')),
      railElevatedMetres: Math.round(sum('rail', 'elevated')),
      stations: RAIL_LINES.reduce((a, l) => a + l.stations.length, 0),
      surfaceLines: surfaceLines().length,
    },
  };
}
