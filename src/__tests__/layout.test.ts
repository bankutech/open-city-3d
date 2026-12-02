import { describe, expect, it } from 'vitest';
import { interiorBlockers, resolveInteriorCollision, wallLayout } from '../interiors/layout';
describe('wallLayout', () => {
    it('leaves the doorway completely open', () => {
        const { solid } = wallLayout(28, 7.2, [{ from: 11.6, to: 16.4, bottom: 0, top: 3.9, kind: 'door' }]);
        const blockingDoor = solid.filter((p) => p.u0 < 16.4 && p.u1 > 11.6 && p.v0 < 3.9 && p.v1 > 0.01);
        expect(blockingDoor).toHaveLength(0);
    });
    it('puts glass only where windows are declared', () => {
        const { glass } = wallLayout(28, 7.2, [
            { from: 0.6, to: 11.2, bottom: 0.9, top: 6.2, kind: 'window' },
            { from: 16.8, to: 27.4, bottom: 0.9, top: 6.2, kind: 'window' },
        ]);
        expect(glass.map((g) => [g.u0, g.u1])).toEqual([
            [0.6, 11.2],
            [16.8, 27.4],
        ]);
    });
    it('solid wall above a door and below a window sill', () => {
        const { solid } = wallLayout(10, 3, [{ from: 4, to: 6, bottom: 0, top: 2, kind: 'door' }]);
        expect(solid).toContainEqual({ u0: 4, u1: 6, v0: 2, v1: 3 });
    });
    it('a full-length wall is one solid piece', () => {
        expect(wallLayout(5, 3, []).solid).toEqual([{ u0: 0, u1: 5, v0: 0, v1: 3 }]);
    });
});
describe('resolveInteriorCollision', () => {
    it('pushes the player out of furniture', () => {
        interiorBlockers.length = 0;
        interiorBlockers.push({ x: 0, z: 0, hw: 1.3, hd: 0.5 });
        const [, z] = resolveInteriorCollision(0, 0.2, 0.38);
        expect(z).toBeCloseTo(0.88, 5);
    });
    it('leaves a clear spot untouched', () => {
        interiorBlockers.length = 0;
        interiorBlockers.push({ x: 0, z: 0, hw: 1.3, hd: 0.5 });
        expect(resolveInteriorCollision(4, 4, 0.38)).toEqual([4, 4]);
    });
    it('exits along the short side when approached from an end', () => {
        interiorBlockers.length = 0;
        interiorBlockers.push({ x: 0, z: 0, hw: 1.3, hd: 0.5 });
        const [x] = resolveInteriorCollision(1.2, 0, 0.38);
        expect(x).toBeCloseTo(1.68, 5);
    });
});
