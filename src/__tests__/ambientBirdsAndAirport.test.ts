import { describe, expect, it } from 'vitest';
import { createBirds } from '../cityLife/ambientBirds';
import {
  getStreetLabelAt,
  getSurfaceHeight,
  sampleSmoothCoastline,
  WEST_AIRPORT_BOUNDS,
  WEST_AIRPORT_BRIDGES,
} from '../config/cityLayout';
import { ensureCollisionGrid, resolveWorldMovement } from '../physics/cityCollision';

describe('expanded city bird flocks', () => {
  it('generates abundant flocks across coast, plaza streets, parks, districts, and high V-formations', () => {
    const birds = createBirds();
    expect(birds.length).toBeGreaterThanOrEqual(140);

    const kinds = new Set(birds.map((b) => b.kind));
    expect(kinds.has('seagull')).toBe(true);
    expect(kinds.has('pigeon')).toBe(true);
    expect(kinds.has('swallow')).toBe(true);
    expect(kinds.has('hawk')).toBe(true);

    // Low street/park-level birds visible to pedestrians
    expect(birds.some((b) => b.y < 12 && b.kind === 'pigeon')).toBe(true);

    // Every bird agent has valid finite flight parameters and avoids airport runway lanes
    for (const b of birds) {
      expect(Number.isFinite(b.cx)).toBe(true);
      expect(Number.isFinite(b.cz)).toBe(true);
      expect(Number.isFinite(b.y)).toBe(true);
      expect(b.scale).toBeGreaterThan(0.5);
      expect(Math.abs(b.speed)).toBeGreaterThan(0.1);
      // Clear of west airport runways (-1060 and -930)
      if (b.cz >= WEST_AIRPORT_BOUNDS.minZ && b.cz <= WEST_AIRPORT_BOUNDS.maxZ) {
        expect(b.cx - b.r).toBeGreaterThan(-760);
      }
    }
  });
});

describe('airport bridge heights, coastline separation, and jet colliders', () => {
  it('matches airport bridge, concourse, and runway ground heights cleanly', () => {
    for (const bz of WEST_AIRPORT_BRIDGES) {
      expect(getSurfaceHeight(-562, bz, 0)).toBeCloseTo(0.27, 2);
    }
    // Terminal concourse terrazzo floor
    expect(getSurfaceHeight(-711, -60, 0)).toBeCloseTo(0.095, 3);
    // Runways
    expect(getSurfaceHeight(-1060, -60, 0)).toBeCloseTo(0.072, 3);
    expect(getSurfaceHeight(-930, -60, 0)).toBeCloseTo(0.072, 3);
    // Airport street labels
    expect(getStreetLabelAt(-648, -60)).toBe('Mega-Airport Terminal Dr');
    expect(getStreetLabelAt(-930, -60)).toBe('Mega-Airport Runways');
  });

  it('keeps western mainland coastline clear of airport island bounds to prevent shoreline z-fighting', () => {
    const poly = sampleSmoothCoastline();
    for (const [wx, wz] of poly) {
      if (wz >= WEST_AIRPORT_BOUNDS.minZ && wz <= WEST_AIRPORT_BOUNDS.maxZ) {
        // Sand expands by 1.032x; keep mainland coastline east of the airport slab (-576)
        expect(wx * 1.032).toBeGreaterThan(WEST_AIRPORT_BOUNDS.maxX);
      }
    }
  });

  it('keeps airport parked widebody jets and gate lounge benches solid while doorways stay clear', () => {
    ensureCollisionGrid();
    // Parked jumbo jet at Gate 3 (-812, -75) must block movement
    const [, , hitJet] = resolveWorldMovement(-810, -75, 0.55, 0.2);
    expect(hitJet).toBe(true);

    // Waiting bench at Gate 3 (-725, -75) must block movement
    const [, , hitBench] = resolveWorldMovement(-725, -75, 0.55, 0.2);
    expect(hitBench).toBe(true);

    // Concourse aisle between desks and benches stays walkable
    const [, , hitAisle] = resolveWorldMovement(-710, -60, 0.55, 0.2);
    expect(hitAisle).toBe(false);
  });
});
