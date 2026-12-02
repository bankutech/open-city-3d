import { beforeAll, describe, expect, it } from 'vitest';
import { CITY_FACILITIES } from '../config/cityPlacesData';
import { getCityPlaceById } from '../config/cityPlaces';
import { ensureCollisionGrid, queryNearbyColliders } from '../physics/cityCollision';
import { isFuelForecourt } from '../world/fuelForecourt';

function solidAt(x: number, z: number): boolean {
    return queryNearbyColliders(x, z, 0.2).some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && b.maxY >= 1);
}

function localToWorld(fac: { x: number; z: number; facing: string }, lx: number, lz: number): [number, number] {
    const yaw = fac.facing === 'south' ? 0 : fac.facing === 'north' ? Math.PI : fac.facing === 'east' ? Math.PI / 2 : -Math.PI / 2;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return [fac.x + lx * c + lz * s, fac.z - lx * s + lz * c];
}

const fuel = CITY_FACILITIES.filter((f) => isFuelForecourt(f));

beforeAll(() => {
    ensureCollisionGrid();
});

describe('fuel and EV forecourts', () => {
    it('finds the petrol pump and the EV charging stations', () => {
        const ids = fuel.map((f) => f.id);
        expect(ids).toContain('fac-north-petrol-pump');
        expect(ids).toContain('fac-innovation-ev-hub');
    });

    it.each(fuel.map((f) => [f.id, f] as const))('%s: the entrance is open ground', (_id, fac) => {
        const [ex, ez] = getCityPlaceById(fac.id)!.entrance;
        expect(solidAt(ex, ez)).toBe(false);
    });

    it.each(fuel.map((f) => [f.id, f] as const))('%s: a car can wait on the forecourt in front of the canopy', (_id, fac) => {
        const [fx, fz] = localToWorld(fac, 0, 6);
        expect(solidAt(fx, fz)).toBe(false);
        const [px, pz] = localToWorld(fac, 4, 9);
        expect(solidAt(px, pz)).toBe(false);
    });

    it.each(fuel.map((f) => [f.id, f] as const))('%s: the mini-mart is still solid', (_id, fac) => {
        const depth = fac.facing === 'east' || fac.facing === 'west' ? fac.w : fac.d;
        const [mx, mz] = localToWorld(fac, 0, -depth * 0.3);
        expect(solidAt(mx, mz)).toBe(true);
    });
});
