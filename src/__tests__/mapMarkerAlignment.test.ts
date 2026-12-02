import { describe, expect, it } from 'vitest';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { MAP_CANVAS_SIZE, mapPxToWorld, worldToMapPx } from '../navigation/mapRenderer';
import { RAIL_LINES, WORLD_EXTENT } from '../freecity/worldSpec';

const onCanvas = ([x, z]: [number, number]) => {
  const [px, py] = worldToMapPx(x, z);
  return px >= 0 && px <= MAP_CANVAS_SIZE && py >= 0 && py <= MAP_CANVAS_SIZE;
};

describe('map markers point at the same coordinates as the 3D world', () => {
  it('places every building destination on the canvas and round-trips its position', () => {
    expect(BUILDING_DESTINATIONS.length).toBeGreaterThan(0);
    for (const d of BUILDING_DESTINATIONS) {
      const [x, , z] = d.position;
      expect(onCanvas([x, z]), d.id).toBe(true);
      const [px, py] = worldToMapPx(x, z);
      const [rx, rz] = mapPxToWorld(px, py);
      expect(rx).toBeCloseTo(x, 5);
      expect(rz).toBeCloseTo(z, 5);
    }
  });

  it('keeps every destination inside the FreeCity world extent', () => {
    for (const d of BUILDING_DESTINATIONS) {
      const [x, , z] = d.position;
      expect(x >= WORLD_EXTENT.minX && x <= WORLD_EXTENT.maxX, d.id).toBe(true);
      expect(z >= WORLD_EXTENT.minZ && z <= WORLD_EXTENT.maxZ, d.id).toBe(true);
    }
  });

  it('places every rail station on the canvas', () => {
    for (const line of RAIL_LINES) {
      for (const st of line.stations) expect(onCanvas([st.x, st.z]), st.id).toBe(true);
    }
  });
});

import { clampToMapX, clampToMapZ, MAP_WORLD_MAX_X, MAP_WORLD_MAX_Z } from '../navigation/mapRenderer';

describe('roads stop at the map window edge', () => {
  it('clamps road ends that run past the window', () => {
    expect(clampToMapX(1400)).toBe(MAP_WORLD_MAX_X);
    expect(clampToMapZ(1800)).toBe(MAP_WORLD_MAX_Z);
    expect(clampToMapX(0)).toBe(0);
  });
});
