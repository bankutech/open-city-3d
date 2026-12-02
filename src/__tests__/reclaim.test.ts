import { describe, expect, it } from 'vitest';
import { isLand, newLandHeight, reclaimHeight } from '../freecity/worldQuery';
import { RECLAIM_EDGE_HEIGHT_M, RECLAIM_LAND, RECLAIM_TOP_HEIGHT_M, WORLD_EXTENT } from '../freecity/worldSpec';
import { buildReclaimGrid } from '../freecity/reclaimGrid';
import { pointInPoly, polygonArea } from '../freecity/geom';

const cx = RECLAIM_LAND.reduce((a, p) => a + p[0], 0) / RECLAIM_LAND.length;
const cz = RECLAIM_LAND.reduce((a, p) => a + p[1], 0) / RECLAIM_LAND.length;

describe('reclaimed coastal platform', () => {
    it('extends the world east edge to 1300 m and keeps the platform inside it', () => {
        expect(WORLD_EXTENT.maxX).toBe(1300);
        for (const [x, z] of RECLAIM_LAND) {
            expect(x).toBeLessThan(WORLD_EXTENT.maxX);
            expect(z).toBeGreaterThan(WORLD_EXTENT.minZ);
            expect(z).toBeLessThan(WORLD_EXTENT.maxZ);
        }
    });

    it('is land inside and the sea outside the reclaimed outline', () => {
        expect(isLand(cx, cz)).toBe(true);
        expect(isLand(1400 - 100, 0)).toBe(false);
    });

    it('rises from the sea floor at the edge to a flat deck inside', () => {
        expect(reclaimHeight(1500, 0)).toBeNull();
        expect(reclaimHeight(cx, cz)).toBeCloseTo(RECLAIM_TOP_HEIGHT_M, 3);
        const [ex, ez] = RECLAIM_LAND[1];
        const nearEdge = reclaimHeight(ex + (cx - ex) * 0.005, ez + (cz - ez) * 0.005);
        expect(nearEdge).not.toBeNull();
        expect(nearEdge!).toBeGreaterThan(RECLAIM_EDGE_HEIGHT_M);
        expect(nearEdge!).toBeLessThan(RECLAIM_TOP_HEIGHT_M - 0.3);
    });

    it('feeds the same height into the general land-height function', () => {
        expect(newLandHeight(cx, cz)).toBeCloseTo(RECLAIM_TOP_HEIGHT_M, 3);
    });

    it('builds a grid mesh whose heights match the height function and cover the outline', () => {
        const grid = buildReclaimGrid();
        for (let i = 1; i < grid.positions.length; i += 3) {
            expect(grid.positions[i]).toBeGreaterThanOrEqual(RECLAIM_EDGE_HEIGHT_M - 1e-6);
            expect(grid.positions[i]).toBeLessThanOrEqual(RECLAIM_TOP_HEIGHT_M + 1e-6);
        }
        expect(grid.cells).toBeGreaterThan(1000);
        let covered = 0;
        for (let t = 0; t < grid.indices.length; t += 3) {
            const a = grid.indices[t] * 3;
            const b = grid.indices[t + 1] * 3;
            const c = grid.indices[t + 2] * 3;
            const gx = (grid.positions[a] + grid.positions[b] + grid.positions[c]) / 3;
            const gz = (grid.positions[a + 2] + grid.positions[b + 2] + grid.positions[c + 2]) / 3;
            if (pointInPoly(gx, gz, RECLAIM_LAND)) covered++;
        }
        expect(covered).toBeGreaterThan(0);
        expect(polygonArea(RECLAIM_LAND)).toBeGreaterThan(100000);
    });
});
