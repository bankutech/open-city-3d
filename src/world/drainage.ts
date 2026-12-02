import { ROAD_COORDS, ROAD_WIDTH, WORLD_MAX, WORLD_MIN } from '../config/cityLayout';

export const GRATE_SPACING = 36;
export const GRATE_INSET = 0.7;
export const GRATE_LENGTH = 0.9;
export const GRATE_WIDTH = 0.5;

export interface DrainageGrate {
  x: number;
  z: number;
  alongX: boolean;
}

function nearAnyCrossing(a: number): boolean {
  return ROAD_COORDS.some((c) => Math.abs(a - c) < ROAD_WIDTH * 1.5);
}

export function drainageGrates(): DrainageGrate[] {
  const out: DrainageGrate[] = [];
  const edge = ROAD_WIDTH / 2 - GRATE_INSET;
  const first = ROAD_COORDS[0];
  const last = ROAD_COORDS[ROAD_COORDS.length - 1];
  const start = Math.max(WORLD_MIN, first) + GRATE_SPACING / 2;
  const end = Math.min(WORLD_MAX, last) - GRATE_SPACING / 2;
  for (const r of ROAD_COORDS) {
    for (let a = start; a <= end; a += GRATE_SPACING) {
      if (nearAnyCrossing(a)) continue;
      out.push({ x: a, z: r - edge, alongX: true });
      out.push({ x: a, z: r + edge, alongX: true });
      out.push({ x: r - edge, z: a, alongX: false });
      out.push({ x: r + edge, z: a, alongX: false });
    }
  }
  return out;
}
