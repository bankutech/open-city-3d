import { describe, expect, it } from 'vitest';
import { getCityBlueprint } from '../world/cityData';
import { clampCameraSpringArm, pushOutOfCircle, queryNearbyColliders, resolveWorldMovement, } from '../physics/cityCollision';
const { props, buildings } = getCityBlueprint();
describe('city collision', () => {
    it('stops the player at a palm tree instead of letting them pass through', () => {
        const palm = props.find((p) => p.kind === 'palm' && Math.abs(p.x) < 300 && p.z > -200 && p.z < 300)!;
        let x = palm.x - 6;
        const z = palm.z;
        for (let i = 0; i < 400; i++)
            [x] = resolveWorldMovement(x + 0.05, z, 0.55, 0);
        expect(x).toBeLessThan(palm.x);
    });
    it('stops the player at a building wall', () => {
        const b = buildings[0];
        let x = b.x - b.w / 2 - 4;
        for (let i = 0; i < 200; i++)
            [x] = resolveWorldMovement(x + 0.1, b.z, 0.55, 0);
        expect(x).toBeLessThanOrEqual(b.x - b.w / 2 + 1e-6);
    });
    it('camera ignores trees but not buildings', () => {
        const palm = props.find((p) => p.kind === 'palm' && Math.abs(p.x) < 300 && p.z > -200 && p.z < 300)!;
        const [cx] = clampCameraSpringArm(palm.x - 4, 1.5, palm.z, palm.x + 4, 1.5, palm.z);
        expect(cx).toBeCloseTo(palm.x + 4, 6);
    });
    it('spatial queries never return duplicates', () => {
        const ids = queryNearbyColliders(0, 0, 200).map((b) => b.id);
        expect(new Set(ids).size).toBe(ids.length);
    });
    it('pushOutOfCircle separates two circles to their combined radius', () => {
        const [x, z] = pushOutOfCircle(0, 0, 0.55, 1, 0, 2.0);
        expect(Math.hypot(x - 1, z)).toBeCloseTo(2.55, 6);
    });
    it('blocks entry inside finished downtown, suburban, airport hangar, market, and enclave buildings', () => {
        expect(buildings.some((b) => b.id === 'downtown-commerce-exchange')).toBe(true);
        expect(buildings.some((b) => b.id === 'suburban-house--480--360-0')).toBe(true);
        const interiorSamples: [
            string,
            number,
            number
        ][] = [
            ['downtown-commerce-exchange', -120, -120],
            ['suburban-house--480--360-0', -501, -381],
            ['fac-midtown-local-market', -381, -21],
            ['west-airport-hangar-0', -725, -420],
            ['palmwood-villa-0', -258, -376],
            ['palmcrest-villa-0', -496, 138],
            ['cemetery-chapel', -504, 381],
            ['west-pool-house', -501, 230.52],
            ['times-square-kiosk-0', -38, 165.5],
            ['school-bus-stop-booth', 240, -449],
        ];
        for (const [label, tx, tz] of interiorSamples) {
            const [rx, rz, hit] = resolveWorldMovement(tx, tz, 0.55, 0.2);
            expect(hit, `${label} must collide`).toBe(true);
            expect(Math.hypot(rx - tx, rz - tz), `${label} must eject player outside`).toBeGreaterThan(0.5);
        }
    });
});
