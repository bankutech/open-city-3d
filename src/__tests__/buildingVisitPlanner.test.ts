import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES, type CityPlace } from '../config/cityPlaces';
import { DEFAULT_VISIT_CONFIG, VisitPlanner, approachRoute, footprintOf, segmentCrossesRect, wantsToEat, type VisitCandidate, } from '../cityLife/buildingVisitPlanner';
const place = (name: string): CityPlace => {
    const p = ALL_CITY_PLACES.find((x) => x.name === name);
    if (!p)
        throw new Error(`missing ${name}`);
    return p;
};
const hungry = { hunger: 80, energy: 50, social: 50, errand: 0 };
const fed = { hunger: 10, energy: 50, social: 50, errand: 0 };
const cand = (p: CityPlace, over: Partial<VisitCandidate> = {}): VisitCandidate => ({
    place: p,
    distanceM: 60,
    open: true,
    occupancy: 0,
    capacity: 20,
    ...over,
});
describe('who decides to eat', () => {
    it('ignores pedestrians who are not hungry, however lucky the roll', () => {
        expect(wantsToEat(fed, 'work', DEFAULT_VISIT_CONFIG, 0)).toBe(false);
    });
    it('applies the probability gate so most hungry pedestrians do not visit', () => {
        expect(wantsToEat(hungry, 'work', DEFAULT_VISIT_CONFIG, 0.5)).toBe(false);
        expect(wantsToEat(hungry, 'work', DEFAULT_VISIT_CONFIG, 0.01)).toBe(true);
    });
    it('lets a moderately hungry pedestrian go to lunch', () => {
        const peckish = { ...fed, hunger: 35 };
        expect(wantsToEat(peckish, 'lunch', DEFAULT_VISIT_CONFIG, 0)).toBe(true);
        expect(wantsToEat(peckish, 'work', DEFAULT_VISIT_CONFIG, 0)).toBe(false);
    });
});
describe('choosing a destination', () => {
    it('returns nothing for a closed building or one out of range', () => {
        const planner = new VisitPlanner();
        const kitchen = place('Harbor Kitchen');
        expect(planner.chooseDestination(1, [cand(kitchen, { open: false })], hungry, 'work', 0, 0)).toBeNull();
        expect(planner.chooseDestination(2, [cand(kitchen, { distanceM: 9999 })], hungry, 'work', 0, 0)).toBeNull();
    });
    it('skips a full building', () => {
        const planner = new VisitPlanner();
        const kitchen = place('Harbor Kitchen');
        expect(planner.chooseDestination(3, [cand(kitchen, { occupancy: 20, capacity: 20 })], hungry, 'work', 0, 0)).toBeNull();
    });
    it('spreads pedestrians: a crowded restaurant loses to an empty one of similar value', () => {
        const planner = new VisitPlanner();
        const a = place('Harbor Kitchen');
        const b = place('Corner Coffee House');
        const busy = [cand(a, { occupancy: 4, distanceM: 50 }), cand(b, { occupancy: 0, distanceM: 60 })];
        const pick = planner.chooseDestination(4, busy, hungry, 'work', 0, 0);
        expect(pick?.id).toBe(b.id);
    });
    it('keeps a cooldown so one pedestrian does not keep re-deciding', () => {
        const planner = new VisitPlanner();
        const a = place('Harbor Kitchen');
        const b = place('Corner Coffee House');
        expect(planner.chooseDestination(5, [cand(a)], hungry, 'work', 0, 0)).not.toBeNull();
        expect(planner.chooseDestination(5, [cand(b)], hungry, 'work', 10, 0)).toBeNull();
        expect(planner.chooseDestination(5, [cand(b)], hungry, 'work', 200, 0)?.id).toBe(b.id);
    });
    it('does not send the same pedestrian back to a recent destination', () => {
        const planner = new VisitPlanner({ ...DEFAULT_VISIT_CONFIG, cooldownSec: 0 });
        const a = place('Harbor Kitchen');
        expect(planner.chooseDestination(6, [cand(a)], hungry, 'work', 0, 0)?.id).toBe(a.id);
        expect(planner.chooseDestination(6, [cand(a)], hungry, 'work', 1, 0)).toBeNull();
    });
});
describe('route to the entrance', () => {
    const kitchen = place('Harbor Kitchen');
    const fp = footprintOf(kitchen);
    it('walks straight when nothing is in the way', () => {
        const dx = kitchen.entrance[0] - fp.cx;
        const dz = kitchen.entrance[1] - fp.cz;
        const len = Math.hypot(dx, dz);
        const start: [
            number,
            number
        ] = [kitchen.entrance[0] + (dx / len) * 60, kitchen.entrance[1] + (dz / len) * 60];
        const route = approachRoute(start, kitchen.entrance, fp);
        expect(route).toHaveLength(2);
    });
    it('never cuts through the building footprint from any side', () => {
        const minX = fp.cx - fp.hw;
        const maxX = fp.cx + fp.hw;
        const minZ = fp.cz - fp.hd;
        const maxZ = fp.cz + fp.hd;
        const starts: [
            number,
            number
        ][] = [
            [fp.cx - 60, fp.cz],
            [fp.cx + 60, fp.cz],
            [fp.cx, fp.cz - 60],
            [fp.cx, fp.cz + 60],
            [fp.cx - 50, fp.cz - 50],
            [fp.cx + 50, fp.cz + 50],
        ];
        for (const s of starts) {
            const route = approachRoute(s, kitchen.entrance, fp);
            for (let i = 1; i < route.length; i++) {
                const [ax, az] = route[i - 1];
                const [bx, bz] = route[i];
                expect(segmentCrossesRect(ax, az, bx, bz, minX, maxX, minZ, maxZ), `segment from start ${s.join(',')} crosses the building`).toBe(false);
            }
            expect(route[route.length - 1]).toEqual(kitchen.entrance);
        }
    });
    it('detects a segment that does cross a rectangle', () => {
        expect(segmentCrossesRect(-10, 0, 10, 0, -1, 1, -1, 1)).toBe(true);
        expect(segmentCrossesRect(-10, 5, 10, 5, -1, 1, -1, 1)).toBe(false);
    });
});
