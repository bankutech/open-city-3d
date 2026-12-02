import { describe, expect, it } from 'vitest';
import { CIVIC_LOTS, civicLotDoorPoint } from '../config/civicLots';
import { POLICE_COMPOUND_WALL, POLICE_DOOR_LOCAL, POLICE_GROUND_OBJECTS, clearanceFromPoint } from '../world/policeStationSite';
import { POLICE_PLAQUES } from '../interiors/police/policeStationLayout';
import {
    POLICE_BLOCKERS,
    POLICE_FURNITURE,
    POLICE_DOOR_HEIGHT,
    POLICE_EXIT_POINT,
    POLICE_ROOMS,
    POLICE_ROOM_HALF,
    POLICE_SPAWN,
    POLICE_STATION_POINTS,
    POLICE_STATION_PLACE_ID,
    POLICE_WALLS,
    POLICE_WALL_THICKNESS,
    solidRuns,
} from '../interiors/police/policeStationLayout';

const PLAYER_RADIUS = 0.38;
const GRID = 0.2;
const H = POLICE_ROOM_HALF;

function isFree(x: number, z: number, r = PLAYER_RADIUS): boolean {
    if (Math.abs(x) > H - r || Math.abs(z) > H - r)
        return false;
    for (const b of POLICE_BLOCKERS) {
        if (Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r)
            return false;
    }
    return true;
}

function reachableFrom(start: readonly [number, number]): Set<string> {
    const n = Math.round((2 * H) / GRID);
    const key = (i: number, j: number) => `${i},${j}`;
    const toWorld = (i: number, j: number): [number, number] => [-H + i * GRID, -H + j * GRID];
    const si = Math.round((start[0] + H) / GRID);
    const sj = Math.round((start[1] + H) / GRID);
    const seen = new Set<string>([key(si, sj)]);
    const queue: Array<[number, number]> = [[si, sj]];
    while (queue.length > 0) {
        const [i, j] = queue.shift() as [number, number];
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const ni = i + di;
            const nj = j + dj;
            if (ni < 0 || nj < 0 || ni > n || nj > n || seen.has(key(ni, nj)))
                continue;
            const [wx, wz] = toWorld(ni, nj);
            if (!isFree(wx, wz))
                continue;
            seen.add(key(ni, nj));
            queue.push([ni, nj]);
        }
    }
    return seen;
}

function isReachable(reached: Set<string>, p: readonly [number, number]): boolean {
    const i = Math.round((p[0] + H) / GRID);
    const j = Math.round((p[1] + H) / GRID);
    return reached.has(`${i},${j}`);
}

describe('police station interior: layout data', () => {
    it('uses the same lot id as the civic lot it is attached to', () => {
        const lot = CIVIC_LOTS.find((l) => l.id === POLICE_STATION_PLACE_ID);
        expect(lot).toBeDefined();
        expect(lot?.kind).toBe('police-station');
    });

    it('keeps every wall gap inside its wall extent', () => {
        for (const w of POLICE_WALLS) {
            for (const g of w.gaps) {
                expect(g.from, `${w.id} gap start`).toBeGreaterThanOrEqual(w.from);
                expect(g.to, `${w.id} gap end`).toBeLessThanOrEqual(w.to);
                expect(g.to).toBeGreaterThan(g.from);
            }
        }
    });

    it('produces wall runs that never have negative length', () => {
        for (const w of POLICE_WALLS) {
            for (const [s, e] of solidRuns(w.from, w.to, w.gaps)) {
                expect(e).toBeGreaterThan(s);
            }
        }
    });

    it('keeps all blockers inside the room shell', () => {
        for (const b of POLICE_BLOCKERS) {
            expect(Math.abs(b.x) + b.w / 2, b.id).toBeLessThanOrEqual(H + POLICE_WALL_THICKNESS);
            expect(Math.abs(b.z) + b.d / 2, b.id).toBeLessThanOrEqual(H + POLICE_WALL_THICKNESS);
        }
    });

    it('has no two furniture footprints overlapping each other', () => {
        const furniture = POLICE_FURNITURE;
        for (let i = 0; i < furniture.length; i++) {
            for (let j = i + 1; j < furniture.length; j++) {
                const a = furniture[i];
                const b = furniture[j];
                const overlapX = Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.01;
                const overlapZ = Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 0.01;
                expect(overlapX && overlapZ, `${a.id} overlaps ${b.id}`).toBe(false);
            }
        }
    });
});

describe('police station interior: walkability', () => {
    const reached = reachableFrom(POLICE_EXIT_POINT);

    it('spawn and exit points are free to stand on', () => {
        expect(isFree(POLICE_SPAWN[0], POLICE_SPAWN[1])).toBe(true);
        expect(isFree(POLICE_EXIT_POINT[0], POLICE_EXIT_POINT[1])).toBe(true);
    });

    it.each(POLICE_ROOMS.map((r) => [r.id, r.label, r.probe] as const))(
        'can walk from the entrance into %s (%s)',
        (_id, _label, probe) => {
            expect(isFree(probe[0], probe[1])).toBe(true);
            expect(isReachable(reached, probe)).toBe(true);
        },
    );

    it('keeps each station point free and reachable', () => {
        for (const [name, p] of Object.entries(POLICE_STATION_POINTS)) {
            expect(isReachable(reached, p), name).toBe(true);
        }
    });

    it('allows the player to reach the front desk station from the public entrance', () => {
        expect(isReachable(reached, POLICE_STATION_POINTS.frontDesk)).toBe(true);
    });

    it('has a public entrance opening wide enough for a standard door and taller than a person', () => {
        const outerSouth = POLICE_WALLS.find((w) => w.id === 'outer-south');
        expect(outerSouth).toBeDefined();
        const gap = outerSouth!.gaps[0];
        expect(gap.to - gap.from).toBeGreaterThanOrEqual(0.9);
        expect(POLICE_DOOR_HEIGHT).toBeGreaterThanOrEqual(2.1);
    });
});

describe('police station exterior entrance', () => {
    it('places the street-side door point in front of the building facade, clear of the lot', () => {
        const lot = CIVIC_LOTS.find((l) => l.id === POLICE_STATION_PLACE_ID)!;
        const [, dz] = civicLotDoorPoint(lot);
        const frontZ = lot.blockZ - lot.depth / 2;
        expect(dz).toBeLessThan(frontZ);
        expect(Math.abs(dz - (frontZ - 2))).toBeLessThan(lot.promptRadius);
    });
});

describe('police station: docx blueprint rules', () => {
    it('keeps a 3.0 m clear zone around the entrance free of planters, lamps, booth, vehicles and flagpole', () => {
        for (const o of POLICE_GROUND_OBJECTS) {
            expect(clearanceFromPoint(POLICE_DOOR_LOCAL.x, POLICE_DOOR_LOCAL.z, o), o.id).toBeGreaterThanOrEqual(POLICE_COMPOUND_WALL.clearZone);
        }
    });

    it('centres a main gate on the entrance axis, wide enough for a step-free approach', () => {
        expect(POLICE_COMPOUND_WALL.gateHalfWidth * 2).toBeGreaterThanOrEqual(1.8);
        expect(POLICE_COMPOUND_WALL.height).toBeCloseTo(2.1, 5);
    });

    it('gives every interior door a clear width of at least 900 mm', () => {
        for (const w of POLICE_WALLS) {
            for (const g of w.gaps) {
                expect(g.to - g.from, `${w.id} door`).toBeGreaterThanOrEqual(0.9);
            }
        }
    });

    it('keeps the corridor at least 6 ft (1.83 m) wide', () => {
        const spineWest = POLICE_WALLS.find((w) => w.id === 'spine-west')!;
        const spineEast = POLICE_WALLS.find((w) => w.id === 'spine-east')!;
        const corridor = spineEast.at - spineWest.at;
        expect(corridor).toBeGreaterThanOrEqual(1.83);
    });

    it('gives every restricted room a stated reason for the lock-out', () => {
        const restricted = POLICE_PLAQUES.filter((p) => /RESTRICTED|STAFF|OFFICERS ONLY/.test(p.reason));
        expect(restricted.length).toBeGreaterThanOrEqual(3);
        for (const p of POLICE_PLAQUES) {
            expect(p.reason.length, p.text).toBeGreaterThan(8);
        }
    });
});
