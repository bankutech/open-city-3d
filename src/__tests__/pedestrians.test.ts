import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { launchPedestriansHitBy, livePedestrians, PED_KNOCK_TIME } from '../vehicles/liveMotion';
beforeEach(() => {
    livePedestrians.count = 0;
    livePedestrians.knockTimer.fill(0);
});
describe('vehicle hits on pedestrians', () => {
    it('launches a walker that is inside the car footprint, away from the car', () => {
        livePedestrians.count = 1;
        livePedestrians.x[0] = 2;
        livePedestrians.z[0] = 0;
        const hits = launchPedestriansHitBy(0, 0, 1.75, 0, 1, 12);
        expect(hits).toBe(1);
        expect(livePedestrians.knockTimer[0]).toBeCloseTo(PED_KNOCK_TIME, 6);
        expect(livePedestrians.knockVx[0]).toBeGreaterThan(0);
    });
    it('ignores walkers that are out of reach', () => {
        livePedestrians.count = 1;
        livePedestrians.x[0] = 10;
        livePedestrians.z[0] = 0;
        expect(launchPedestriansHitBy(0, 0, 1.75, 0, 1, 12)).toBe(0);
        expect(livePedestrians.knockTimer[0]).toBe(0);
    });
    it('does not re-launch a walker that is already knocked down', () => {
        livePedestrians.count = 1;
        livePedestrians.x[0] = 1;
        livePedestrians.z[0] = 0;
        launchPedestriansHitBy(0, 0, 1.75, 0, 1, 12);
        expect(launchPedestriansHitBy(0, 0, 1.75, 0, 1, 12)).toBe(0);
    });
    it('launch speed scales with car speed but stays within limits', () => {
        livePedestrians.count = 1;
        livePedestrians.x[0] = 1;
        livePedestrians.z[0] = 0;
        launchPedestriansHitBy(0, 0, 1.75, 1, 0, 2);
        const slow = Math.hypot(livePedestrians.knockVx[0], livePedestrians.knockVz[0]);
        livePedestrians.knockTimer[0] = 0;
        livePedestrians.x[0] = 1;
        launchPedestriansHitBy(0, 0, 1.75, 1, 0, 60);
        const fast = Math.hypot(livePedestrians.knockVx[0], livePedestrians.knockVz[0]);
        expect(slow).toBeGreaterThanOrEqual(4.5 - 1e-6);
        expect(fast).toBeLessThanOrEqual(14 + 1e-6);
        expect(fast).toBeGreaterThan(slow);
    });
    it('keeps frustumCulled={false} on all dynamic crowd & pedestrian instanced meshes so NPCs never vanish off-origin', () => {
        for (const file of ['src/cityLife/PedestrianSystem.tsx', 'src/world/TimesSquareDistrict.tsx']) {
            const src = readFileSync(file, 'utf8');
            const tags = [...src.matchAll(/<instancedMesh\b[^>]*>/g)].map((m) => m[0]);
            expect(tags.length).toBeGreaterThan(0);
            for (const tag of tags) {
                expect(tag, `${file} missing frustumCulled={false} on ${tag}`).toContain('frustumCulled={false}');
            }
        }
    });
});
