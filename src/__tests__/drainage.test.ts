import { describe, expect, it } from 'vitest';
import { ROAD_COORDS, ROAD_WIDTH, WORLD_MAX, WORLD_MIN } from '../config/cityLayout';
import { GRATE_INSET, drainageGrates } from '../world/drainage';

describe('street drainage grates', () => {
  const grates = drainageGrates();

  it('places grates along the gutters of the city', () => {
    expect(grates.length).toBeGreaterThan(100);
  });

  it('keeps every grate inside the world', () => {
    for (const g of grates) {
      expect(g.x).toBeGreaterThanOrEqual(WORLD_MIN);
      expect(g.x).toBeLessThanOrEqual(WORLD_MAX);
      expect(g.z).toBeGreaterThanOrEqual(WORLD_MIN);
      expect(g.z).toBeLessThanOrEqual(WORLD_MAX);
    }
  });

  it('puts every grate in a gutter, not in the lane centre', () => {
    const half = ROAD_WIDTH / 2;
    for (const g of grates) {
      const lateral = g.alongX
        ? ROAD_COORDS.map((r) => Math.abs(g.z - r)).reduce((a, b) => Math.min(a, b))
        : ROAD_COORDS.map((r) => Math.abs(g.x - r)).reduce((a, b) => Math.min(a, b));
      expect(lateral).toBeCloseTo(half - GRATE_INSET, 6);
    }
  });

  it('never places a grate at an intersection or crosswalk', () => {
    for (const g of grates) {
      const along = g.alongX ? g.x : g.z;
      for (const c of ROAD_COORDS) {
        expect(Math.abs(along - c), `grate at ${along} near crossing ${c}`).toBeGreaterThanOrEqual(ROAD_WIDTH * 1.5);
      }
    }
  });

  it('is deterministic', () => {
    expect(drainageGrates()).toEqual(grates);
  });
});
