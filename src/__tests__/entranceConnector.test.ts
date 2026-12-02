import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES, type CityPlace } from '../config/cityPlaces';
import { BLOCK_COORDS } from '../config/cityLayout';
import { footprintOf, segmentCrossesRect } from '../cityLife/buildingVisitPlanner';
import { SIDEWALK_LOOP_OFFSET, nearestLoopPoint, resolveEntranceConnection, } from '../cityLife/entranceConnector';
const place = (name: string): CityPlace => {
    const p = ALL_CITY_PLACES.find((x) => x.name === name);
    if (!p)
        throw new Error(`missing ${name}`);
    return p;
};
const onLoop = (x: number, z: number, bx: number, bz: number) => {
    const off = SIDEWALK_LOOP_OFFSET;
    const onX = Math.abs(Math.abs(x - bx) - off) < 1e-6 && Math.abs(z - bz) <= off + 1e-6;
    const onZ = Math.abs(Math.abs(z - bz) - off) < 1e-6 && Math.abs(x - bx) <= off + 1e-6;
    return onX || onZ;
};
describe('nearest point on a block walking loop', () => {
    it('projects an interior point onto the nearest edge of the loop', () => {
        const [x, z] = nearestLoopPoint(0, 0, [0, 0]);
        expect(onLoop(x, z, 0, 0)).toBe(true);
        expect(Math.abs(Math.abs(x) - SIDEWALK_LOOP_OFFSET) < 1e-6 || Math.abs(Math.abs(z) - SIDEWALK_LOOP_OFFSET) < 1e-6).toBe(true);
    });
    it('clamps an outside point to the nearest loop corner', () => {
        expect(nearestLoopPoint(100, 100, [0, 0])).toEqual([SIDEWALK_LOOP_OFFSET, SIDEWALK_LOOP_OFFSET]);
    });
});
describe('Harbor Kitchen entrance', () => {
    const kitchen = place('Harbor Kitchen');
    it('connects to a point on its block walking loop, from its real entrance', () => {
        const r = resolveEntranceConnection(kitchen);
        expect(r.ok, r.ok ? '' : r.reason).toBe(true);
        if (!r.ok)
            return;
        expect(r.connector[0]).toEqual(kitchen.entrance);
        expect(onLoop(r.sidewalk[0], r.sidewalk[1], r.block[0], r.block[1])).toBe(true);
    });
    it('does not cross any building on the way to the sidewalk', () => {
        const r = resolveEntranceConnection(kitchen);
        if (!r.ok)
            throw new Error(r.reason);
        const [[ax, az], [bx, bz]] = r.connector;
        for (const p of ALL_CITY_PLACES) {
            const f = footprintOf(p);
            expect(segmentCrossesRect(ax, az, bx, bz, f.cx - f.hw, f.cx + f.hw, f.cz - f.hd, f.cz + f.hd), `connector crosses ${p.id}`).toBe(false);
        }
    });
    it('the block it joins is a real city block', () => {
        const r = resolveEntranceConnection(kitchen);
        if (!r.ok)
            throw new Error(r.reason);
        expect(BLOCK_COORDS).toContain(r.block[0]);
        expect(BLOCK_COORDS).toContain(r.block[1]);
    });
});
describe('connection coverage across the food buildings', () => {
    it('resolves or explains every food building, with no silent failures', () => {
        const food = ALL_CITY_PLACES.filter((p) => p.category === 'food-hospitality');
        const results = food.map((p) => ({ name: p.name, r: resolveEntranceConnection(p) }));
        for (const { name, r } of results) {
            if (!r.ok)
                expect(r.reason.length, name).toBeGreaterThan(0);
        }
        const ok = results.filter((x) => x.r.ok).length;
        expect(ok).toBeGreaterThan(0);
    });
});
