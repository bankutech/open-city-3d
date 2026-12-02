import { describe, expect, it } from 'vitest';
import { POLICE_ROOM_HALF as H } from '../interiors/police/policeStationLayout';
import { FIRE_GROUND_PROBES, FIRE_UPPER_PROBES, getFireFloorData } from '../interiors/fire/fireStationLayout';
import { FIRE_STATION_PLACE_ID } from '../interiors/fire/fireStationLayout';
import { FIRE_STAIR_STATION_POSITIONS } from '../interiors/facilityStairs';
import { CIVIC_LOTS } from '../config/civicLots';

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

describe('fire station: data', () => {
    it('is attached to the civic lot the map uses for it', () => {
        expect(CIVIC_LOTS.find((l) => l.id === FIRE_STATION_PLACE_ID)?.kind).toBe('fire-station');
    });

    it('keeps every door at least 900 mm clear on all floors', () => {
        for (const floor of [1, 2, 3, 4]) {
            for (const w of getFireFloorData(floor).walls)
                for (const g of w.gaps)
                    expect(g.to - g.from, `floor ${floor} ${w.id}`).toBeGreaterThanOrEqual(0.9);
        }
    });

    it('gives every restricted room a reason on the plaque', () => {
        for (const floor of [1, 2]) {
            for (const p of getFireFloorData(floor).plaques)
                expect(p.reason.length, p.text).toBeGreaterThan(8);
        }
    });
});

describe('fire station: ground floor walkability', () => {
    const { blockers } = getFireFloorData(1);
    const seen = reachable(blockers, FIRE_GROUND_PROBES.spawn);

    it('spawns on a free cell inside the public entrance', () => {
        expect(freeAt(blockers, FIRE_GROUND_PROBES.spawn[0], FIRE_GROUND_PROBES.spawn[1])).toBe(true);
    });

    it.each([
        ['lobby', FIRE_GROUND_PROBES.lobby],
        ['crew room', FIRE_GROUND_PROBES.crew],
        ['watch room', FIRE_GROUND_PROBES.watch],
        ['apparatus bay', FIRE_GROUND_PROBES.bay],
        ['toilets', FIRE_GROUND_PROBES.toilet],
    ] as const)('can walk from the entrance into the %s', (_label, p) => {
        expect(freeAt(blockers, p[0], p[1])).toBe(true);
        expect(isReached(seen, p)).toBe(true);
    });

    it('keeps the enquiries desk and lift station reachable', () => {
        expect(isReached(seen, FIRE_GROUND_PROBES.frontDesk)).toBe(true);
        expect(isReached(seen, FIRE_GROUND_PROBES.liftStation)).toBe(true);
    });

    it('keeps the fire-stair stations free and reachable', () => {
        for (const p of [FIRE_STAIR_STATION_POSITIONS.up, FIRE_STAIR_STATION_POSITIONS.down]) {
            expect(freeAt(blockers, p[0], p[2], 0.2)).toBe(true);
            expect(isReached(seen, [p[0], p[2]])).toBe(true);
        }
    });
});

describe('fire station: upper floors walkability', () => {
    it.each([2, 3, 4])('floor %i: rooms, lift and stairs are reachable from the lift lobby', (floor) => {
        const { blockers } = getFireFloorData(floor);
        const seen = reachable(blockers, FIRE_UPPER_PROBES.lobby);
        for (const p of [FIRE_UPPER_PROBES.investigation, FIRE_UPPER_PROBES.meeting, FIRE_UPPER_PROBES.open, FIRE_UPPER_PROBES.restroom, FIRE_UPPER_PROBES.supervisor, FIRE_UPPER_PROBES.liftStation]) {
            expect(freeAt(blockers, p[0], p[1]), `probe ${p} free`).toBe(true);
            expect(isReached(seen, p), `probe ${p} reachable`).toBe(true);
        }
    });
});

import { FIRE_CLEAR_OBJECTS, FIRE_CLEAR_ZONE, FIRE_DOOR_POINT, fireClearance } from '../world/fireStationSite';
import { civicLotDoorPoint } from '../config/civicLots';

describe('fire station: exterior site rules', () => {
    it('keeps the door point where the civic lot defines the entrance', () => {
        const lot = CIVIC_LOTS.find((l) => l.id === FIRE_STATION_PLACE_ID)!;
        const [dx, dz] = civicLotDoorPoint(lot);
        expect(dx - lot.blockX).toBeCloseTo(FIRE_DOOR_POINT.x, 5);
        expect(dz - lot.blockZ).toBeCloseTo(FIRE_DOOR_POINT.z, 5);
    });

    it('keeps every appliance bay, hydrant and lamp at least 3.0 m from the door point', () => {
        for (const o of FIRE_CLEAR_OBJECTS) {
            expect(fireClearance(FIRE_DOOR_POINT.x, FIRE_DOOR_POINT.z, o), o.id).toBeGreaterThanOrEqual(FIRE_CLEAR_ZONE);
        }
    });

    it('places the appliance bays either side of the public entrance, not on its axis', () => {
        const bays = FIRE_CLEAR_OBJECTS.filter((o) => o.id.startsWith('appliance-bay'));
        expect(bays).toHaveLength(2);
        for (const b of bays) expect(Math.abs(b.x)).toBeGreaterThanOrEqual(9);
    });
});
