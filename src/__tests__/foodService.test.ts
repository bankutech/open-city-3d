import { describe, expect, it } from 'vitest';
import { getCityPlaceById } from '../config/cityPlaces';
import { POLICE_ROOM_HALF as H } from '../interiors/police/policeStationLayout';
import { POLICE_UPPER_PROBES } from '../interiors/police/policeUpperFloors';
import { FIRE_STAIR_STATION_POSITIONS } from '../interiors/facilityStairs';
import { FOOD_PLANS, getFoodPlan } from '../interiors/food/foodServiceConfigs';
import { foodFloorBlockers, type FoodPlan } from '../interiors/food/foodServicePlan';
import { FOOD_GROUND_WALLS, FOOD_UPPER_WALLS } from '../interiors/food/foodServicePlan';

const R = 0.38;
const GRID = 0.2;
type Box = { x: number; z: number; w: number; d: number };

function freeAt(blockers: readonly Box[], x: number, z: number, r = R): boolean {
    if (Math.abs(x) > H - r || Math.abs(z) > H - r)
        return false;
    return blockers.every((b) => !(Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r));
}

function reachable(blockers: readonly Box[], start: readonly [number, number]): Set<string> {
    const n = Math.round((2 * H) / GRID);
    const key = (i: number, j: number) => `${i},${j}`;
    const world = (i: number, j: number): [number, number] => [-H + i * GRID, -H + j * GRID];
    const si = Math.round((start[0] + H) / GRID);
    const sj = Math.round((start[1] + H) / GRID);
    const seen = new Set([key(si, sj)]);
    const q: Array<[number, number]> = [[si, sj]];
    while (q.length) {
        const [i, j] = q.shift()!;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const ni = i + di;
            const nj = j + dj;
            if (ni < 0 || nj < 0 || ni > n || nj > n || seen.has(key(ni, nj)))
                continue;
            const [wx, wz] = world(ni, nj);
            if (freeAt(blockers, wx, wz))
                seen.add(key(ni, nj)), q.push([ni, nj]);
        }
    }
    return seen;
}

const isReached = (seen: Set<string>, p: readonly [number, number]) =>
    seen.has(`${Math.round((p[0] + H) / GRID)},${Math.round((p[1] + H) / GRID)}`);

describe.each(FOOD_PLANS.map((p) => [p.placeId, p] as const))('food service %s', (placeId: string, plan: FoodPlan) => {
    it('is a real city place and has a plan', () => {
        expect(getCityPlaceById(placeId)).toBeDefined();
        expect(getFoodPlan(placeId)).toBe(plan);
    });

    it('keeps every door at least 900 mm clear on all floors', () => {
        for (const w of [...FOOD_GROUND_WALLS, ...FOOD_UPPER_WALLS])
            for (const g of w.gaps)
                expect(g.to - g.from, w.id).toBeGreaterThanOrEqual(0.9);
    });

    it('gives each restricted room a reason on its plaque', () => {
        for (const p of [...plan.ground.plaques, ...plan.upper.plaques])
            expect(p.reason.length, p.text).toBeGreaterThan(8);
    });

    describe('ground floor', () => {
        const blockers = foodFloorBlockers(plan, 1);
        const seen = reachable(blockers, plan.ground.probes.spawn);

        it('spawns on a free cell', () => {
            expect(freeAt(blockers, plan.ground.probes.spawn[0], plan.ground.probes.spawn[1])).toBe(true);
        });

        it.each(['dining', 'diningEast', 'kitchen', 'corridor', 'staff', 'restroom'] as const)('can walk from the entrance to %s', (name) => {
            const p = plan.ground.probes[name];
            expect(freeAt(blockers, p[0], p[1])).toBe(true);
            expect(isReached(seen, p)).toBe(true);
        });

        it('keeps every counter station and the lift station reachable', () => {
            for (const s of plan.ground.stations) {
                expect(freeAt(blockers, s.x, s.z), s.id).toBe(true);
                expect(isReached(seen, [s.x, s.z]), s.id).toBe(true);
            }
            expect(isReached(seen, plan.ground.probes.liftStation)).toBe(true);
        });

        it('keeps the fire-stair stations free and reachable', () => {
            for (const p of [FIRE_STAIR_STATION_POSITIONS.up, FIRE_STAIR_STATION_POSITIONS.down]) {
                expect(freeAt(blockers, p[0], p[2], 0.2)).toBe(true);
                expect(isReached(seen, [p[0], p[2]])).toBe(true);
            }
        });
    });

    describe('upper floors', () => {
        it.each([2, 3, 4])('floor %i: rooms and lift are reachable from the lift lobby', (floor) => {
            const blockers = foodFloorBlockers(plan, floor);
            const seen = reachable(blockers, POLICE_UPPER_PROBES.lobby);
            for (const p of [POLICE_UPPER_PROBES.investigation, POLICE_UPPER_PROBES.meeting, POLICE_UPPER_PROBES.open, POLICE_UPPER_PROBES.restroom, POLICE_UPPER_PROBES.supervisor, POLICE_UPPER_PROBES.liftStation]) {
                expect(freeAt(blockers, p[0], p[1]), `probe ${p} free`).toBe(true);
                expect(isReached(seen, p), `probe ${p} reachable`).toBe(true);
            }
        });
    });
});

describe('food service plans are distinct buildings', () => {
    it('gives each place its own counter stations', () => {
        const [a, b] = FOOD_PLANS;
        expect(a.ground.stations.map((s) => s.label)).not.toEqual(b.ground.stations.map((s) => s.label));
    });
});

import { ECHELON_PLAN, ECLIPSE_PLAN, MIDNIGHT_LOUNGE_PLAN } from '../interiors/food/foodServiceConfigs';

describe('nightlife venues', () => {
    it.each([MIDNIGHT_LOUNGE_PLAN, ECHELON_PLAN, ECLIPSE_PLAN])('%s has a bar station and a non-blocking dance floor', (plan) => {
        expect(plan.ground.stations.some((s) => /BAR/.test(s.label))).toBe(true);
        const floor = plan.ground.furniture.find((f) => f.kind === 'dancefloor');
        expect(floor).toBeDefined();
        expect(floor!.solid).toBe(false);
    });

    it('does not block the dance floor with the drink stools or the cloakroom route', () => {
        const blockers = foodFloorBlockers(MIDNIGHT_LOUNGE_PLAN, 1);
        const seen = reachable(blockers, MIDNIGHT_LOUNGE_PLAN.ground.probes.spawn);
        expect(isReached(seen, [6.5, 9.5])).toBe(true);
    });
});
