import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { buildCoreNetwork } from '../freecity/coreNetwork';
import { buildCorePlots, validateCorePlots } from '../freecity/corePlots';

const places = ALL_CITY_PLACES.map((p) => [p.position[0], p.position[2]] as const);

describe('core parcel plan', () => {
  const roads = buildCoreNetwork(17);
  const plots = buildCorePlots(roads, places, 41);

  it('places a useful number of footprints', () => {
    expect(plots.length).toBeGreaterThan(80);
  });

  it('passes the independent validator with no issues', () => {
    expect(validateCorePlots(plots, roads, places)).toEqual([]);
  });

  it('mixes shops, midrise and towers', () => {
    const kinds = new Set(plots.map((p) => p.kind));
    expect(kinds.size).toBe(3);
  });

  it('leaves open space: plots cover less than 35% of the core', () => {
    const area = plots.reduce((sum, p) => sum + p.w * p.d, 0);
    expect(area / (1080 * 1080)).toBeLessThan(0.35);
  });

  it('is deterministic for a given seed', () => {
    expect(buildCorePlots(roads, places, 41)).toEqual(plots);
  });
});
