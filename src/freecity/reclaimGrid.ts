import { pointInPoly } from './geom';
import { RECLAIM_EDGE_HEIGHT_M, RECLAIM_LAND } from './worldSpec';
import { reclaimHeight } from './worldQuery';

export const RECLAIM_CELL_M = 10;

export interface ReclaimGrid {
    positions: Float32Array;
    indices: Uint32Array;
    cells: number;
}

export function buildReclaimGrid(cell = RECLAIM_CELL_M): ReclaimGrid {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [x, z] of RECLAIM_LAND) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    const nx = Math.ceil((maxX - minX) / cell) + 1;
    const nz = Math.ceil((maxZ - minZ) / cell) + 1;
    const positions = new Float32Array(nx * nz * 3);
    for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
            const x = minX + i * cell;
            const z = minZ + j * cell;
            const h = reclaimHeight(x, z) ?? RECLAIM_EDGE_HEIGHT_M;
            const k = (j * nx + i) * 3;
            positions[k] = x;
            positions[k + 1] = h;
            positions[k + 2] = z;
        }
    }
    const idx: number[] = [];
    for (let j = 0; j < nz - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
            const cx = minX + (i + 0.5) * cell;
            const cz = minZ + (j + 0.5) * cell;
            if (!pointInPoly(cx, cz, RECLAIM_LAND)) continue;
            const a = j * nx + i;
            const b = a + 1;
            const c = a + nx;
            const d = c + 1;
            idx.push(a, c, b, b, c, d);
        }
    }
    return { positions, indices: Uint32Array.from(idx), cells: idx.length / 6 };
}
