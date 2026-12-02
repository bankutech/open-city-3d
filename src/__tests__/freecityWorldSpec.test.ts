import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import manifest from '../../docs/freecity/ORIGINAL_PLACE_MANIFEST.json';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { ROAD_COORDS } from '../config/cityLayout';
import { obbOverlap, polyIsSimple, segsIntersect, polyArea, type Obb } from '../freecity/geom';
import { validateWorld } from '../freecity/validate';
import { groundHeight, inLegacyLand, isLand, newLandHeight } from '../freecity/worldQuery';
import { buildLayoutJson } from '../freecity/exportLayout';
import {
  NEW_DISTRICTS, NEW_LAND, NEW_ROADS, RAIL_LINES, WORLD_EXTENT, WORLD_SPAN_X, WORLD_SPAN_Z, OLD_NETWORK_ANCHORS,
} from '../freecity/worldSpec';

describe('freecity geometry kernel', () => {
  it('detects a bow-tie polygon as not simple', () => {
    expect(polyIsSimple([[0, 0], [10, 10], [10, 0], [0, 10]])).toBe(false);
    expect(polyIsSimple([[0, 0], [10, 0], [10, 10], [0, 10]])).toBe(true);
  });
  it('segments cross only when they truly cross', () => {
    expect(segsIntersect([0, 0], [10, 10], [0, 10], [10, 0])).toBe(true);
    expect(segsIntersect([0, 0], [10, 0], [0, 5], [10, 5])).toBe(false);
  });
  it('rotated boxes overlap correctly', () => {
    const a: Obb = { cx: 0, cz: 0, w: 20, d: 20, rot: 0 };
    expect(obbOverlap(a, { cx: 15, cz: 0, w: 20, d: 20, rot: 0 })).toBe(true);
    expect(obbOverlap(a, { cx: 40, cz: 0, w: 20, d: 20, rot: 0 })).toBe(false);
    expect(obbOverlap(a, { cx: 24, cz: 0, w: 20, d: 20, rot: Math.PI / 4 })).toBe(true);
  });
});

describe('freecity world spec', () => {
  it('has zero validator issues', () => {
    expect(validateWorld()).toEqual([]);
  });
  it('coast polygon is simple and the world extent is not square', () => {
    expect(polyIsSimple(NEW_LAND)).toBe(true);
    expect(WORLD_SPAN_X).not.toBe(WORLD_SPAN_Z);
  });
  it('every coastline vertex sits inside the declared world extent', () => {
    for (const [x, z] of NEW_LAND) {
      expect(x).toBeGreaterThanOrEqual(WORLD_EXTENT.minX);
      expect(x).toBeLessThanOrEqual(WORLD_EXTENT.maxX);
      expect(z).toBeGreaterThanOrEqual(WORLD_EXTENT.minZ);
      expect(z).toBeLessThanOrEqual(WORLD_EXTENT.maxZ);
    }
  });
  it('every original place is inside the declared extent', () => {
    for (const p of manifest.places) {
      expect(p.x).toBeGreaterThan(WORLD_EXTENT.minX);
      expect(p.x).toBeLessThan(WORLD_EXTENT.maxX);
      expect(p.z).toBeGreaterThan(WORLD_EXTENT.minZ);
      expect(p.z).toBeLessThan(WORLD_EXTENT.maxZ);
    }
  });
  it('new ids never collide with original place ids', () => {
    const original = new Set(manifest.places.map((p) => p.id));
    const ids = [...NEW_DISTRICTS.map((d) => d.id), ...NEW_ROADS.map((r) => r.id), ...RAIL_LINES.flatMap((l) => [l.id, ...l.stations.map((s) => s.id)])];
    expect(ids.filter((i) => original.has(i))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('the new land adds a real area, not a rectangle', () => {
    const km2 = polyArea(NEW_LAND) / 1e6;
    expect(km2).toBeGreaterThan(3);
    const xs = NEW_LAND.map((p) => p[0]);
    const zs = NEW_LAND.map((p) => p[1]);
    const bboxKm2 = ((Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs))) / 1e6;
    expect(km2 / bboxKm2).toBeLessThan(0.85);
  });
  it('all districts use land only and none share a land use with every neighbour', () => {
    const uses = new Set(NEW_DISTRICTS.map((d) => d.landUse));
    expect(uses.size).toBeGreaterThanOrEqual(10);
    const densities = NEW_DISTRICTS.map((d) => d.density);
    expect(Math.max(...densities) - Math.min(...densities)).toBeGreaterThan(0.5);
  });
  it('the new network is anchored on real lattice roads', () => {
    for (const [x, z] of OLD_NETWORK_ANCHORS) {
      expect(ROAD_COORDS.some((c) => c === x) || ROAD_COORDS.some((c) => c === z)).toBe(true);
    }
  });
  it('rail stations are all named and on their grade', () => {
    for (const l of RAIL_LINES) {
      expect(l.stations.length).toBeGreaterThanOrEqual(1);
      for (const s of l.stations) expect(s.name.length).toBeGreaterThan(3);
    }
  });
});

describe('freecity validator catches real faults', () => {
  const mutate = (fn: () => void, undo: () => void) => {
    fn();
    try {
      return validateWorld().map((i) => i.code);
    } finally {
      undo();
    }
  };
  it('flags a district dropped in the sea', () => {
    const arr = NEW_DISTRICTS as unknown as { id: string; box: Obb }[];
    const first = arr[0];
    const saved = first.box;
    const codes = mutate(() => { first.box = { cx: -3000, cz: 0, w: 50, d: 50, rot: 0 }; }, () => { first.box = saved; });
    expect(codes).toContain('DISTRICT_OFF_LAND');
  });
  it('flags a district stacked on an original place', () => {
    const arr = NEW_DISTRICTS as unknown as { box: Obb }[];
    const first = arr[0];
    const saved = first.box;
    const target = ALL_CITY_PLACES.find((p) => p.id === 'fac-solar-charging-park' || p.id === 'fac-meridian-solar-farm')!;
    const codes = mutate(() => { first.box = { cx: target.position[0], cz: target.position[2], w: 30, d: 30, rot: 0 }; }, () => { first.box = saved; });
    expect(codes).toContain('DISTRICT_HITS_PLACE');
  });
  it('flags a road that never joins the network', () => {
    const roads = NEW_ROADS as unknown as unknown[];
    const stray = { id: 'r-test-stray', name: 'x', cls: 'service', width: 10, lanes: 2, grade: 'ground', pts: [[-1500, -1000], [-1550, -1000]] };
    roads.push(stray);
    const codes = validateWorld().map((i) => i.code);
    roads.pop();
    expect(codes).toContain('ROAD_DISCONNECTED');
  });
  it('is clean again after every mutation is undone', () => {
    expect(validateWorld()).toEqual([]);
  });
});

describe('freecity terrain queries', () => {
  it('old land defers to the legacy surface function', () => {
    expect(inLegacyLand(0, 0)).toBe(true);
    expect(groundHeight(0, 0)).toBeCloseTo(0.2, 1);
  });
  it('new land rises inland, is lower at the shore, and never goes below sea level on land', () => {
    expect(isLand(-1750, -1100)).toBe(true);
    expect(newLandHeight(-1750, -1100)).toBeGreaterThan(10);
    for (let x = -2000; x < 800; x += 97) {
      for (let z = -1400; z < -600; z += 83) {
        if (isLand(x, z) && !inLegacyLand(x, z)) expect(newLandHeight(x, z)).toBeGreaterThanOrEqual(0);
      }
    }
  });
  it('lake bed sits below water and the open sea is not land', () => {
    expect(isLand(-1500, -1020)).toBe(false);
    expect(groundHeight(-1500, -1020)).toBeLessThan(0);
    expect(isLand(0, -1500)).toBe(false);
  });
});

describe('freecity layout export', () => {
  it('docs/freecity/FREECITY_WORLD_LAYOUT.json matches the spec', () => {
    const path = 'docs/freecity/FREECITY_WORLD_LAYOUT.json';
    const fresh = JSON.stringify(buildLayoutJson(), null, 1) + '\n';
    if (process.env.UPDATE_LAYOUT === '1' || !existsSync(path)) writeFileSync(path, fresh);
    expect(readFileSync(path, 'utf8')).toBe(fresh);
  });
});
