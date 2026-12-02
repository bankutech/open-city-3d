import { describe, expect, it } from 'vitest';
import { MAP_CANVAS_SIZE, worldToMapPx } from '../navigation/mapRenderer';
import {
  LAKES, NEW_DISTRICTS, NEW_LAND, NEW_ROADS, RAIL_LINES, WATERCOURSES, WORLD_EXTENT,
} from '../freecity/worldSpec';

const inExtent = (x: number, z: number) =>
  x >= WORLD_EXTENT.minX && x <= WORLD_EXTENT.maxX && z >= WORLD_EXTENT.minZ && z <= WORLD_EXTENT.maxZ;

const inCanvas = (x: number, z: number) => {
  const [px, py] = worldToMapPx(x, z);
  return px >= 0 && px <= MAP_CANVAS_SIZE && py >= 0 && py <= MAP_CANVAS_SIZE;
};

describe('map shows the FreeCity expansion', () => {
  it('keeps every new land vertex inside the world extent', () => {
    for (const [x, z] of NEW_LAND) expect(inExtent(x, z)).toBe(true);
  });

  it('keeps every new district corner on the map', () => {
    for (const d of NEW_DISTRICTS) {
      const hw = d.box.w / 2;
      const hd = d.box.d / 2;
      for (const [dx, dz] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]] as const) {
        expect(inCanvas(d.box.cx + dx, d.box.cz + dz), d.id).toBe(true);
      }
    }
  });

  it('keeps every new road, river, lake, rail and station on the map', () => {
    for (const r of NEW_ROADS) for (const [x, z] of r.pts) expect(inCanvas(x, z), r.id).toBe(true);
    for (const w of WATERCOURSES) for (const [x, z] of w.pts) expect(inCanvas(x, z), w.id).toBe(true);
    for (const l of LAKES) for (const [x, z] of l.outline) expect(inCanvas(x, z), l.id).toBe(true);
    for (const line of RAIL_LINES) {
      for (const seg of line.segments) for (const [x, z] of seg.pts) expect(inCanvas(x, z), line.id).toBe(true);
      for (const st of line.stations) expect(inCanvas(st.x, st.z), st.id).toBe(true);
    }
  });
});
