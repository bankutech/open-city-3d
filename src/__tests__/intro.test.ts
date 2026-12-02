import { describe, expect, it } from 'vitest';
import { buildIntroPath } from '../ui/introPath';
import { ensureCollisionGrid, queryNearbyColliders } from '../physics/cityCollision';
import { clampDelta } from '../utils/frameDelta';
describe('intro flyover path', () => {
    const path = buildIntroPath();
    ensureCollisionGrid();
    it('never places the lens inside a building', () => {
        let inside = 0;
        for (let i = 0; i < path.count; i++) {
            const x = path.position[i * 3];
            const y = path.position[i * 3 + 1];
            const z = path.position[i * 3 + 2];
            for (const c of queryNearbyColliders(x, z, 1)) {
                if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && y < c.maxY) {
                    inside++;
                    break;
                }
            }
        }
        expect(inside).toBe(0);
    });
    it('keeps the lens above nearby towers, not beside their facades', () => {
        let tooLow = 0;
        for (let i = 0; i < path.count; i++) {
            const x = path.position[i * 3];
            const y = path.position[i * 3 + 1];
            const z = path.position[i * 3 + 2];
            for (const c of queryNearbyColliders(x, z, 30)) {
                if (c.maxY < 14 || c.blocksCamera === false)
                    continue;
                const dx = Math.max(c.minX - x, 0, x - c.maxX);
                const dz = Math.max(c.minZ - z, 0, z - c.maxZ);
                if (Math.hypot(dx, dz) < 24 && y < c.maxY + 20)
                    tooLow++;
            }
        }
        expect(tooLow).toBe(0);
    });
    it('is a closed loop with no teleport at the wrap point', () => {
        const N = path.count;
        const dist = (a: number, b: number) => Math.hypot(path.position[a * 3] - path.position[b * 3], path.position[a * 3 + 1] - path.position[b * 3 + 1], path.position[a * 3 + 2] - path.position[b * 3 + 2]);
        let worstStep = 0;
        for (let i = 0; i < N; i++)
            worstStep = Math.max(worstStep, dist(i, (i + 1) % N));
        expect(dist(N - 1, 0)).toBeLessThan(worstStep * 1.5);
    });
    it('climbs and descends gently', () => {
        const N = path.count;
        let worst = 0;
        for (let i = 0; i < N; i++) {
            const j = (i + 1) % N;
            const horiz = Math.hypot(path.position[i * 3] - path.position[j * 3], path.position[i * 3 + 2] - path.position[j * 3 + 2]);
            const dy = Math.abs(path.position[i * 3 + 1] - path.position[j * 3 + 1]);
            if (horiz > 0)
                worst = Math.max(worst, dy / horiz);
        }
        expect(worst).toBeLessThan(0.6);
    });
    it('stays above the ground and the bridge deck', () => {
        let lowest = Infinity;
        for (let i = 0; i < path.count; i++)
            lowest = Math.min(lowest, path.position[i * 3 + 1]);
        expect(lowest).toBeGreaterThan(30);
    });
    it('produces finite positions and look targets at every sample', () => {
        for (let i = 0; i < path.position.length; i++) {
            expect(Number.isFinite(path.position[i])).toBe(true);
            expect(Number.isFinite(path.look[i])).toBe(true);
        }
    });
    it('clamps negative, huge, and non-finite frame deltas safely', () => {
        expect(clampDelta(-5)).toBe(0);
        expect(clampDelta(Number.NaN)).toBe(0);
        expect(clampDelta(Number.POSITIVE_INFINITY)).toBe(0);
        expect(clampDelta(0.016)).toBe(0.016);
        expect(clampDelta(2)).toBe(0.05);
    });
});
