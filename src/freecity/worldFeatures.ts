import { BAYVIEW_ISLAND_CENTER, BAYVIEW_ISLAND_RADIUS, RACEWAY_PENINSULA_BOUNDS, WEST_AIRPORT_BOUNDS, sampleSmoothCoastline } from '../config/cityLayout';
import type { Obb, Pt } from './geom';
import { LAKES, NEW_LAND, WATERCOURSES } from './worldSpec';

export interface RectFeature {
  kind: 'airport' | 'raceway';
  id: string;
  name: string;
  box: Obb;
}

export interface CircleFeature {
  kind: 'island';
  id: string;
  name: string;
  cx: number;
  cz: number;
  r: number;
}

export const FEATURE_CLEARANCE = 12;

const rectToObb = (r: { minX: number; maxX: number; minZ: number; maxZ: number }): Obb => ({
  cx: (r.minX + r.maxX) / 2,
  cz: (r.minZ + r.maxZ) / 2,
  w: r.maxX - r.minX,
  d: r.maxZ - r.minZ,
  rot: 0,
});

export const RECT_FEATURES: readonly RectFeature[] = [
  { kind: 'airport', id: 'feat-airport', name: 'FreeCity International Airport', box: rectToObb(WEST_AIRPORT_BOUNDS) },
  { kind: 'raceway', id: 'feat-raceway', name: 'Raceway Peninsula', box: rectToObb(RACEWAY_PENINSULA_BOUNDS) },
];

export const CIRCLE_FEATURES: readonly CircleFeature[] = [
  { kind: 'island', id: 'feat-bayview-island', name: 'Bayview Island', cx: BAYVIEW_ISLAND_CENTER[0], cz: BAYVIEW_ISLAND_CENTER[1], r: BAYVIEW_ISLAND_RADIUS },
];

export const OLD_COAST_POLY: readonly Pt[] = sampleSmoothCoastline();
export const LAKE_OUTLINES = LAKES;
export const RIVER_LINES = WATERCOURSES;
export const NORTHWEST_LAND = NEW_LAND;

export function clearOfRectFeature(box: Obb, feature: RectFeature): boolean {
  const hw = box.w / 2 + FEATURE_CLEARANCE;
  const hd = box.d / 2 + FEATURE_CLEARANCE;
  const f = feature.box;
  return box.cx + hw <= f.cx - f.w / 2 || box.cx - hw >= f.cx + f.w / 2
    || box.cz + hd <= f.cz - f.d / 2 || box.cz - hd >= f.cz + f.d / 2;
}

export function clearOfCircleFeature(box: Obb, feature: CircleFeature): boolean {
  const nearestX = Math.max(box.cx - box.w / 2, Math.min(feature.cx, box.cx + box.w / 2));
  const nearestZ = Math.max(box.cz - box.d / 2, Math.min(feature.cz, box.cz + box.d / 2));
  return Math.hypot(nearestX - feature.cx, nearestZ - feature.cz) > feature.r + FEATURE_CLEARANCE;
}

export function clearOfAllFeatures(box: Obb): boolean {
  return RECT_FEATURES.every((f) => clearOfRectFeature(box, f)) && CIRCLE_FEATURES.every((f) => clearOfCircleFeature(box, f));
}
