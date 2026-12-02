import { groundHeight, inInlandWater, isLand } from './worldQuery';
import { WORLD_EXTENT } from './worldSpec';

export const CHUNK_SIZE_M = 200;
export const CELL_M = 10;
export const WATER_LEVEL_M = -2.2;

export interface TerrainChunk {
  id: string;
  x0: number;
  z0: number;
  cols: number;
  rows: number;
  heights: Float32Array;
}

export function chunkGrid(): { cols: number; rows: number } {
  return {
    cols: Math.ceil((WORLD_EXTENT.maxX - WORLD_EXTENT.minX) / CHUNK_SIZE_M),
    rows: Math.ceil((WORLD_EXTENT.maxZ - WORLD_EXTENT.minZ) / CHUNK_SIZE_M),
  };
}

export function buildTerrainChunks(): TerrainChunk[] {
  const { cols, rows } = chunkGrid();
  const verts = CHUNK_SIZE_M / CELL_M + 1;
  const chunks: TerrainChunk[] = [];
  for (let cz = 0; cz < rows; cz++) {
    for (let cx = 0; cx < cols; cx++) {
      const x0 = WORLD_EXTENT.minX + cx * CHUNK_SIZE_M;
      const z0 = WORLD_EXTENT.minZ + cz * CHUNK_SIZE_M;
      const heights = new Float32Array(verts * verts);
      for (let j = 0; j < verts; j++) {
        for (let i = 0; i < verts; i++) {
          const x = x0 + i * CELL_M;
          const z = z0 + j * CELL_M;
          heights[j * verts + i] = inInlandWater(x, z) ? WATER_LEVEL_M : groundHeight(x, z);
        }
      }
      chunks.push({ id: `terrain-${cx}-${cz}`, x0, z0, cols: verts, rows: verts, heights });
    }
  }
  return chunks;
}

export function sampleChunkHeight(chunks: TerrainChunk[], x: number, z: number): number | null {
  for (const c of chunks) {
    if (x < c.x0 || x > c.x0 + CHUNK_SIZE_M || z < c.z0 || z > c.z0 + CHUNK_SIZE_M) continue;
    const i = Math.round((x - c.x0) / CELL_M);
    const j = Math.round((z - c.z0) / CELL_M);
    return c.heights[j * c.cols + i];
  }
  return null;
}

export const landAt = (x: number, z: number) => isLand(x, z);
