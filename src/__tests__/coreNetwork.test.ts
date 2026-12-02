import { describe, expect, it } from 'vitest';
import { buildCoreNetwork, coreComponents, validateCoreNetwork } from '../freecity/coreNetwork';
import { CORE_POLY, coreInsideCoast } from '../freecity/corePolygon';
import { pointInPoly } from '../freecity/geom';

describe('organic core road network', () => {
  const roads = buildCoreNetwork(17);

  it('stays inside the core outline and has no sliver roads', () => {
    expect(validateCoreNetwork(roads)).toEqual([]);
  });

  it('has no square boundary: the ring is the coastline', () => {
    const ring = roads.find((r) => r.id === 'core-highway-coast')!;
    expect(ring.pts.length).toBe(CORE_POLY.length + 1);
    const xs = ring.pts.map((p) => p[0]);
    const zs = ring.pts.map((p) => p[1]);
    const boxArea = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs));
    const polyArea = Math.abs(ring.pts.reduce((a, p, i) => {
      const q = ring.pts[(i + 1) % ring.pts.length];
      return a + (p[0] * q[1] - q[0] * p[1]);
    }, 0)) / 2;
    expect(polyArea / boxArea).toBeLessThan(0.85);
  });

  it('sits inside the real coastline with a beach margin', () => {
    expect(coreInsideCoast()).toBe(true);
  });

  it('keeps every street inside the coastline', () => {
    for (const r of roads) {
      if (r.id === 'core-highway-coast') continue;
      for (const [x, z] of r.pts) expect(pointInPoly(x, z, CORE_POLY), r.id).toBe(true);
    }
  });

  it('connects every road into one network', () => {
    expect(coreComponents(roads)).toBe(1);
  });

  it('is deterministic for a given seed', () => {
    expect(buildCoreNetwork(17)).toEqual(roads);
    expect(buildCoreNetwork(18)).not.toEqual(roads);
  });

  it('uses curved and varied roads, not one straight lattice', () => {
    const straight = roads.filter((r) => r.pts.length === 2).length;
    expect(straight).toBeLessThan(roads.length / 2);
    const widths = new Set(roads.map((r) => r.width));
    expect(widths.size).toBeGreaterThanOrEqual(4);
  });
});

import { buildCoreStations } from '../freecity/coreNetwork';
describe('typed road classes', () => {
  const roads = buildCoreNetwork(17);
  it('uses highway, avenue, street, lane and track types', () => {
    const classes = new Set(roads.map((r) => r.cls));
    expect(classes).toEqual(new Set(['highway', 'avenue', 'street', 'lane', 'track']));
  });
  it('has exactly one fast rail track with five stations on it', () => {
    expect(roads.filter((r) => r.cls === 'track')).toHaveLength(1);
    expect(buildCoreStations(roads)).toHaveLength(5);
  });
  it('keeps the highway as the coastal ring plus one boulevard', () => {
    expect(roads.filter((r) => r.cls === 'highway')).toHaveLength(2);
  });
});
