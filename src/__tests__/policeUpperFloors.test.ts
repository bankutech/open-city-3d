import { describe, expect, it } from 'vitest';
import { POLICE_WALLS, POLICE_ROOM_HALF } from '../interiors/police/policeStationLayout';
import { POLICE_UPPER_BLOCKERS, POLICE_UPPER_LIFT, POLICE_UPPER_PROBES, POLICE_UPPER_ROOMS, getPoliceFloorData } from '../interiors/police/policeUpperFloors';
import { FIRE_STAIR_STATION_POSITIONS } from '../interiors/facilityStairs';

const R = 0.38;
const H = POLICE_ROOM_HALF;
const GRID = 0.2;

function freeAt(blockers: ReadonlyArray<{ x: number; z: number; w: number; d: number }>, x: number, z: number, r = R): boolean {
    if (Math.abs(x) > H - r || Math.abs(z) > H - r)
        return false;
    return blockers.every((b) => !(Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r));
}

function reachable(blockers: ReadonlyArray<{ x: number; z: number; w: number; d: number }>, start: readonly [number, number]): Set<string> {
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
            if (!freeAt(blockers, wx, wz))
                continue;
            seen.add(key(ni, nj));
            q.push([ni, nj]);
        }
    }
    return seen;
}

const isReached = (seen: Set<string>, p: readonly [number, number]) =>
    seen.has(`${Math.round((p[0] + H) / GRID)},${Math.round((p[1] + H) / GRID)}`);

describe('police upper floors (2-4)', () => {
    const floors = [2, 3, 4];

    it.each(floors)('floor %i: every room and the lift are reachable from the lift lobby', (floor) => {
        const data = getPoliceFloorData(floor);
        const seen = reachable(data.blockers, POLICE_UPPER_PROBES.lobby);
        for (const room of POLICE_UPPER_ROOMS) {
            expect(freeAt(data.blockers, room.probe[0], room.probe[1]), `${room.id} probe free`).toBe(true);
            expect(isReached(seen, room.probe), `${room.id} reachable`).toBe(true);
        }
        expect(isReached(seen, POLICE_UPPER_PROBES.liftStation), 'lift station reachable').toBe(true);
    });

    it.each(floors)('floor %i: fire-stair stations are free and reachable', (floor) => {
        const data = getPoliceFloorData(floor);
        const seen = reachable(data.blockers, POLICE_UPPER_PROBES.lobby);
        for (const p of [[FIRE_STAIR_STATION_POSITIONS.up[0], FIRE_STAIR_STATION_POSITIONS.up[2]], [FIRE_STAIR_STATION_POSITIONS.down[0], FIRE_STAIR_STATION_POSITIONS.down[2]]] as const) {
            expect(freeAt(data.blockers, p[0], p[1], 0.2), `stair station ${p}`).toBe(true);
            expect(isReached(seen, p), `stair station ${p} reachable`).toBe(true);
        }
    });

    it.each(floors)('floor %i: every door is at least 900 mm clear', (floor) => {
        for (const w of getPoliceFloorData(floor).walls) {
            for (const g of w.gaps)
                expect(g.to - g.from, `${w.id}`).toBeGreaterThanOrEqual(0.9);
        }
    });

    it('keeps the lift car out of the walking route', () => {
        const seen = reachable(POLICE_UPPER_BLOCKERS, POLICE_UPPER_PROBES.lobby);
        expect(isReached(seen, POLICE_UPPER_PROBES.liftStation)).toBe(true);
        expect(POLICE_UPPER_LIFT.doorZ).toBeGreaterThan(H - 1.2);
    });

    it('gives every upper-floor restricted room a lock-out reason', () => {
        for (const p of getPoliceFloorData(2).plaques) {
            expect(p.reason.length, p.text).toBeGreaterThan(8);
        }
    });

    it('has an upper-floor spine that differs from the ground floor (own plan, not a copy)', () => {
        const ground = POLICE_WALLS.find((w) => w.id === 'spine-west')!;
        const upper = getPoliceFloorData(2).walls.find((w) => w.id === 'spine-west')!;
        const groundDoors = ground.gaps.map((g) => g.from).join(',');
        const upperDoors = upper.gaps.map((g) => g.from).join(',');
        expect(upperDoors).not.toBe(groundDoors);
    });
});
