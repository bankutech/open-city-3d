import { describe, expect, it } from 'vitest';
import { shouldStopForSignal } from '../cityLife/trafficRules';
import { getTrafficSignalPhase } from '../cityLife/trafficSignals';

describe('vehicles and signals', () => {
    it('stops for a red light while it is still approaching', () => {
        expect(shouldStopForSignal(16, 'red', 13)).toBe(true);
    });

    it('does not stop for a red light it is too far away to react to yet', () => {
        expect(shouldStopForSignal(30, 'red', 13)).toBe(false);
    });

    it('does not stop once committed to the junction', () => {
        expect(shouldStopForSignal(6, 'red', 13)).toBe(false);
    });

    it('never stops for green', () => {
        for (const d of [9, 12, 16, 20, 23]) expect(shouldStopForSignal(d, 'green', 13)).toBe(false);
    });

    it('stops on yellow only when it can stop safely (beyond the dilemma distance)', () => {
        expect(shouldStopForSignal(20, 'yellow', 13)).toBe(true);
        expect(shouldStopForSignal(10, 'yellow', 13)).toBe(false);
    });

    it('cycles through red, yellow and green for each axis, so the lamps and the cars agree', () => {
        const seen = new Set<string>();
        for (let t = 0; t < 60; t += 0.5) seen.add(getTrafficSignalPhase(t, 'z'));
        expect([...seen].sort()).toEqual(['green', 'red', 'yellow']);
    });

    it('never shows green to both axes at once', () => {
        for (let t = 0; t < 60; t += 0.25) {
            const z = getTrafficSignalPhase(t, 'z');
            const x = getTrafficSignalPhase(t, 'x');
            expect(z === 'green' && x === 'green').toBe(false);
        }
    });
});
