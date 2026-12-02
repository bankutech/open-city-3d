import { describe, expect, it } from 'vitest';
import { WORLD_EXTENT, NEW_ROADS, LAKES } from '../freecity/worldSpec';
import { buildTerrainChunks, chunkGrid, sampleChunkHeight, WATER_LEVEL_M, CHUNK_SIZE_M } from '../freecity/terrainChunks';
import { groundHeight, inInlandWater, isLand } from '../freecity/worldQuery';

const chunks = buildTerrainChunks();

describe('terrain chunks', () => {
  it('covers the whole world extent with no gaps', () => {
    const { cols, rows } = chunkGrid();
    expect(chunks).toHaveLength(cols * rows);
    expect(chunks[0].x0).toBe(WORLD_EXTENT.minX);
    const last = chunks[chunks.length - 1];
    expect(last.x0 + CHUNK_SIZE_M).toBeGreaterThanOrEqual(WORLD_EXTENT.maxX);
    expect(last.z0 + CHUNK_SIZE_M).toBeGreaterThanOrEqual(WORLD_EXTENT.maxZ);
  });

  it('sets lake cells to the water level at their centre', () => {
    for (const lake of LAKES) {
      const cx = lake.outline.reduce((a, p) => a + p[0], 0) / lake.outline.length;
      const cz = lake.outline.reduce((a, p) => a + p[1], 0) / lake.outline.length;
      expect(inInlandWater(cx, cz), lake.id).toBe(true);
      expect(sampleChunkHeight(chunks, cx, cz), lake.id).toBeLessThanOrEqual(WATER_LEVEL_M + 0.01);
    }
  });

  it('never puts land below the water level', () => {
    for (const c of chunks) {
      for (let j = 0; j < c.rows; j++) {
        for (let i = 0; i < c.cols; i++) {
          const x = c.x0 + i * 10;
          const z = c.z0 + j * 10;
          if (isLand(x, z) && !inInlandWater(x, z)) expect(c.heights[j * c.cols + i]).toBeGreaterThan(WATER_LEVEL_M);
        }
      }
    }
    // Full-grid sample: ~3 s alone, but it can exceed Vitest's 5 s default under parallel load.
  }, 30_000);

  it('keeps the seam with the old north shore within 0.3 m per 2 m step', () => {
    let worst = 0;
    for (const z of [-560, -580, -600, -620]) {
      let prev: number | null = null;
      for (let x = -700; x <= 500; x += 2) {
        if (!isLand(x, z)) { prev = null; continue; }
        const h = groundHeight(x, z);
        if (prev !== null) worst = Math.max(worst, Math.abs(h - prev));
        prev = h;
      }
    }
    expect(worst).toBeLessThanOrEqual(0.3);
  });

  it('keeps every new road centreline out of the water', () => {
    for (const r of NEW_ROADS) {
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1];
        const [bx, bz] = r.pts[i];
        for (let t = 0; t <= 1; t += 0.1) {
          const x = ax + (bx - ax) * t;
          const z = az + (bz - az) * t;
          if (r.grade === 'ground') expect(inInlandWater(x, z), r.id).toBe(false);
        }
      }
    }
  });
});
