import { describe, expect, it } from 'vitest';
import { resolveWorldMovement } from '../physics/cityCollision';

describe('walking onto the reclaimed platform', () => {
    it('lets the player walk onto the platform deck', () => {
        const [x, z] = resolveWorldMovement(1050, 40, 0.5, 0.6);
        expect(x).toBeCloseTo(1050, 3);
        expect(z).toBeCloseTo(40, 3);
    });

    it('still stops the player at the old shore when the target is open sea', () => {
        const [x] = resolveWorldMovement(1200, -180, 0.5, 0.6);
        expect(x).toBeLessThanOrEqual(778.01);
    });
});
