import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../store/useGameStore';

const reset = () => useGameStore.setState({ swimmingActive: false, surfingActive: false, swimTubeId: null, slidingWaterSlide: false, activeInteriorId: null, ridingFerris: false });

describe('surfing (B key) in the sea', () => {
    beforeEach(reset);

    it('does not start on land', () => {
        useGameStore.getState().toggleSurfing();
        expect(useGameStore.getState().surfingActive).toBe(false);
    });

    it('starts when swimming in the sea', () => {
        useGameStore.getState().setSwimmingActive(true);
        useGameStore.getState().toggleSurfing();
        expect(useGameStore.getState().surfingActive).toBe(true);
    });

    it('toggles off again', () => {
        useGameStore.getState().setSwimmingActive(true);
        useGameStore.getState().toggleSurfing();
        useGameStore.getState().toggleSurfing();
        expect(useGameStore.getState().surfingActive).toBe(false);
    });

    it('ends when the player leaves the sea', () => {
        useGameStore.getState().setSwimmingActive(true);
        useGameStore.getState().toggleSurfing();
        useGameStore.getState().setSwimmingActive(false);
        expect(useGameStore.getState().surfingActive).toBe(false);
    });

    it('does not carry over into a new swim after leaving', () => {
        useGameStore.getState().setSwimmingActive(true);
        useGameStore.getState().toggleSurfing();
        useGameStore.getState().setSwimmingActive(false);
        useGameStore.getState().setSwimmingActive(true);
        expect(useGameStore.getState().surfingActive).toBe(false);
    });

    it('does not start while riding a swim tube or the aqua slide', () => {
        useGameStore.setState({ swimmingActive: true, swimTubeId: 'tube-flamingo' });
        useGameStore.getState().toggleSurfing();
        expect(useGameStore.getState().surfingActive).toBe(false);
        useGameStore.setState({ swimTubeId: null, slidingWaterSlide: true });
        useGameStore.getState().toggleSurfing();
        expect(useGameStore.getState().surfingActive).toBe(false);
    });

    it('ends when a boat or other mode resets swimming', () => {
        useGameStore.getState().setSwimmingActive(true);
        useGameStore.getState().toggleSurfing();
        useGameStore.getState().setBoatingActive(true);
        expect(useGameStore.getState().surfingActive).toBe(false);
    });

    it('leaves plain swimming unchanged', () => {
        useGameStore.getState().setSwimmingActive(true);
        expect(useGameStore.getState().swimmingActive).toBe(true);
        expect(useGameStore.getState().surfingActive).toBe(false);
        useGameStore.getState().setSwimmingActive(false);
        expect(useGameStore.getState().swimmingActive).toBe(false);
    });
});
