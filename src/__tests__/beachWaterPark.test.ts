import { beforeEach, describe, expect, it } from 'vitest';
import { BEACH_SWIM_TUBES, BEACH_WATER_PARK_POS, clampOceanSwimPos, findNearestSwimTube, isInOceanSwimZone, liveSwimState, resetSwimStateForTests, sampleWaterSlidePose, SLIDE_ENTRY_POS, SWIM_COVE_BOUNDS, TUBE_RACK_POS, } from '../world/beachWaterLogic';
import { resolveWorldMovement } from '../physics/cityCollision';
import { WATER_START_Z } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
describe('Bayview Beach Water Slides, Swim Tubes, and Ocean Swimming', () => {
    beforeEach(() => {
        resetSwimStateForTests();
        useGameStore.setState({
            swimmingActive: false,
            swimTubeId: null,
            slidingWaterSlide: false,
        });
    });
    it('places both twin slides from the beach deck smoothly into sea swimming water', () => {
        expect(SLIDE_ENTRY_POS[1]).toBeGreaterThan(526);
        expect(BEACH_WATER_PARK_POS[1]).toBeLessThan(WATER_START_Z);
        expect(TUBE_RACK_POS[1]).toBeLessThan(WATER_START_Z);
        for (const slideIdx of [0, 1]) {
            const start = sampleWaterSlidePose(slideIdx, 0);
            const end = sampleWaterSlidePose(slideIdx, 1);
            expect(start.y).toBeGreaterThan(5.5);
            expect(end.y).toBeLessThan(0);
            expect(end.z).toBeGreaterThan(WATER_START_Z);
            expect(isInOceanSwimZone(end.x, end.z, 0.2)).toBe(true);
        }
    });
    it('keeps vehicle movement stopped at shore while allowing swimmers to wade & swim in the sea', () => {
        const [, blockedZ, hitWall] = resolveWorldMovement(-52, WATER_START_Z + 12, 1.2, 0.2, false);
        expect(hitWall).toBe(true);
        expect(blockedZ).toBeLessThanOrEqual(WATER_START_Z - 3);
        const [swimX, swimZ, hitSwim] = resolveWorldMovement(-52, WATER_START_Z + 12, 0.55, 0.2, true);
        expect(hitSwim).toBe(false);
        expect(swimX).toBe(-52);
        expect(swimZ).toBeGreaterThan(WATER_START_Z);
    });
    it('provides interactive ocean swim tubes that clamp cleanly inside the cove away from pier pilings', () => {
        expect(BEACH_SWIM_TUBES.length).toBeGreaterThanOrEqual(6);
        const nearest = findNearestSwimTube(-60, 566, 3.0);
        expect(nearest?.id).toBe('tube-coral');
        const [safePierX, safePierZ] = clampOceanSwimPos(180, 600);
        expect(Math.abs(safePierX - 180)).toBeGreaterThanOrEqual(5.59);
        expect(safePierZ).toBeLessThanOrEqual(SWIM_COVE_BOUNDS.maxZ);
        useGameStore.getState().setSwimTubeId('tube-flamingo');
        expect(useGameStore.getState().swimmingActive).toBe(true);
        expect(useGameStore.getState().swimTubeId).toBe('tube-flamingo');
        expect(liveSwimState.tubes['tube-flamingo']).toBeDefined();
    });
});
