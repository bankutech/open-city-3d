import {
  BAYVIEW_ISLAND_CENTER, BAYVIEW_ISLAND_RADIUS, OFFSHORE_ISLETS, OPEN_CITY_COAST_CTRL,
  RACEWAY_PENINSULA_BOUNDS, WEST_AIRPORT_BOUNDS, getSurfaceHeight, sampleSmoothCoastline,
} from '../config/cityLayout';
import { distPointPolyEdge, distPointPolyline, pointInPoly, type Poly } from './geom';
import { AIRPORT_SPEC, HILLS, ISLANDS, LAKES, NEW_LAND, RECLAIM_EDGE_HEIGHT_M, RECLAIM_LAND, RECLAIM_SLOPE_M, RECLAIM_TOP_HEIGHT_M, WATERCOURSES } from './worldSpec';
import { distanceToRiver, riverBankHeight, riverCentreline, type RiverSample } from './riverProfile';

const MEANDER_RIVER_ID = 'river-lakeside-outflow';
const MEANDER_SAMPLES: RiverSample[] = riverCentreline(MEANDER_RIVER_ID);
const BANK_ZONE_M = 14;

const OLD_COAST: Poly = sampleSmoothCoastline(OPEN_CITY_COAST_CTRL, 6);

const inRect = (x: number, z: number, r: { minX: number; maxX: number; minZ: number; maxZ: number }) =>
  x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;

export function inLegacyLand(x: number, z: number): boolean {
  if (pointInPoly(x, z, OLD_COAST)) return true;
  if (inRect(x, z, WEST_AIRPORT_BOUNDS)) return true;
  if (inRect(x, z, RACEWAY_PENINSULA_BOUNDS)) return true;
  if (Math.hypot(x - BAYVIEW_ISLAND_CENTER[0], z - BAYVIEW_ISLAND_CENTER[1]) <= BAYVIEW_ISLAND_RADIUS) return true;
  return OFFSHORE_ISLETS.some((i) => Math.hypot(x - i.x, z - i.z) <= i.r);
}

export function inInlandWater(x: number, z: number): boolean {
  if (LAKES.some((l) => pointInPoly(x, z, l.outline))) return true;
  if (distanceToRiver(MEANDER_SAMPLES, x, z).d <= distanceToRiver(MEANDER_SAMPLES, x, z).width / 2) return true;
  return WATERCOURSES.some((w) => w.id !== MEANDER_RIVER_ID && distPointPolyline(x, z, w.pts) <= w.width / 2);
}

export function isLand(x: number, z: number): boolean {
  if (inInlandWater(x, z)) return false;
  if (inLegacyLand(x, z)) return true;
  if (pointInPoly(x, z, NEW_LAND)) return true;
  if (pointInPoly(x, z, RECLAIM_LAND)) return true;
  return ISLANDS.some((i) => Math.hypot(x - i.x, z - i.z) <= i.r);
}

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

export function reclaimHeight(x: number, z: number): number | null {
  if (!pointInPoly(x, z, RECLAIM_LAND)) return null;
  const d = distPointPolyEdge(x, z, RECLAIM_LAND);
  const t = smooth(d / RECLAIM_SLOPE_M);
  return RECLAIM_EDGE_HEIGHT_M + (RECLAIM_TOP_HEIGHT_M - RECLAIM_EDGE_HEIGHT_M) * t;
}

export function newLandHeight(x: number, z: number): number {
  if (inInlandWater(x, z)) return -2.2;
  const reclaimed = reclaimHeight(x, z);
  if (reclaimed !== null) return reclaimed;
  const river = distanceToRiver(MEANDER_SAMPLES, x, z);
  if (river.d <= river.width / 2 + BANK_ZONE_M) return riverBankHeight(river.d, river.width);
  if (!pointInPoly(x, z, NEW_LAND)) {
    const isle = ISLANDS.find((i) => Math.hypot(x - i.x, z - i.z) <= i.r);
    if (!isle) return -0.4;
    return smooth((isle.r - Math.hypot(x - isle.x, z - isle.z)) / 14) * 2.5;
  }
  let relief = 0;
  for (const h of HILLS) {
    const d2 = ((x - h.x) ** 2 + (z - h.z) ** 2) / (h.r * h.r);
    relief += h.h * Math.exp(-d2 * 1.6);
  }
  const shore = smooth(distPointPolyEdge(x, z, NEW_LAND) / 70);
  const beach = smooth(distPointPolyEdge(x, z, NEW_LAND) / 14);
  return 0.2 * beach + relief * shore + 0.05;
}

export function groundHeight(x: number, z: number, currentY = 0): number {
  if (inInlandWater(x, z)) return -2.2;
  if (inLegacyLand(x, z)) return getSurfaceHeight(x, z, currentY);
  return newLandHeight(x, z);
}

export function slopeAt(x: number, z: number, step = 8): number {
  const dx = (newLandHeight(x + step, z) - newLandHeight(x - step, z)) / (2 * step);
  const dz = (newLandHeight(x, z + step) - newLandHeight(x, z - step)) / (2 * step);
  return Math.hypot(dx, dz);
}

export function insideAirportPlatform(x: number, z: number): boolean {
  const p = AIRPORT_SPEC.platform;
  return x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ;
}
