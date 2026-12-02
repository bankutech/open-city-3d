import { describe, expect, it } from 'vitest';
import { SUBTYPE_META } from '../config/cityCatalog';
import { getFacilityThemeSeats } from '../interiors/facilityInteriorTheme';
import { SPA_PLAYER_RADIUS, SPA_ROOMS, SPA_SHELL_HALF, spaAllBlockers, spaDoorways, } from '../interiors/spaLayout';
const STEP = 0.1;
const N = Math.round((SPA_SHELL_HALF * 2) / STEP) + 1;
const toIndex = (v: number) => Math.round((v + SPA_SHELL_HALF) / STEP);
const toWorld = (i: number) => -SPA_SHELL_HALF + i * STEP;
function buildGrid() {
    const blockers = spaAllBlockers();
    const blocked = new Uint8Array(N * N);
    for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
            const x = toWorld(i);
            const z = toWorld(j);
            let hit = false;
            for (const b of blockers) {
                if (Math.abs(x - b.x) < b.hw + SPA_PLAYER_RADIUS && Math.abs(z - b.z) < b.hd + SPA_PLAYER_RADIUS) {
                    hit = true;
                    break;
                }
            }
            blocked[i * N + j] = hit ? 1 : 0;
        }
    }
    return blocked;
}
function floodFrom(blocked: Uint8Array, x: number, z: number): Uint8Array {
    const seen = new Uint8Array(N * N);
    const si = toIndex(x);
    const sj = toIndex(z);
    if (blocked[si * N + sj])
        return seen;
    const queue: number[] = [si * N + sj];
    seen[si * N + sj] = 1;
    while (queue.length) {
        const cur = queue.pop()!;
        const i = Math.floor(cur / N);
        const j = cur % N;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const ni = i + di;
            const nj = j + dj;
            if (ni < 0 || nj < 0 || ni >= N || nj >= N)
                continue;
            const k = ni * N + nj;
            if (seen[k] || blocked[k])
                continue;
            seen[k] = 1;
            queue.push(k);
        }
    }
    return seen;
}
function isReached(seen: Uint8Array, x: number, z: number) {
    return seen[toIndex(x) * N + toIndex(z)] === 1;
}
describe('Serenity SPA: walkable navigation', () => {
    const blocked = buildGrid();
    const reception = SPA_ROOMS.find((r) => r.kind === 'reception')!;
    const seen = floodFrom(blocked, reception.walkX, reception.walkZ);
    it('starts from a clear reception point', () => {
        expect(blocked[toIndex(reception.walkX) * N + toIndex(reception.walkZ)]).toBe(0);
    });
    it('lets the player reach every room', () => {
        for (const room of SPA_ROOMS) {
            expect(isReached(seen, room.walkX, room.walkZ), `${room.id} is unreachable`).toBe(true);
        }
    });
    it('keeps every doorway clear on both sides', () => {
        for (const door of spaDoorways()) {
            const offset = 0.75;
            const sides = door.axis === 'x' ? [[door.x, door.z - offset], [door.x, door.z + offset]] : [[door.x - offset, door.z], [door.x + offset, door.z]];
            for (const [x, z] of sides) {
                const blockedHere = blocked[toIndex(x) * N + toIndex(z)] === 1;
                expect(blockedHere, `${door.id} side (${x.toFixed(2)}, ${z.toFixed(2)}) is blocked`).toBe(false);
            }
        }
    });
    it('lets the player walk to a stand point for every seat', () => {
        const seats = getFacilityThemeSeats('spa', 'fac-coastview-spa');
        expect(seats.length).toBeGreaterThan(0);
        for (const seat of seats) {
            expect(isReached(seen, seat.standX, seat.standZ), `${seat.id} stand point is unreachable`).toBe(true);
        }
    });
    it('gives every doorway at least one side reachable from reception', () => {
        for (const door of spaDoorways()) {
            const offset = 0.75;
            const sides = door.axis === 'x' ? [[door.x, door.z - offset], [door.x, door.z + offset]] : [[door.x - offset, door.z], [door.x + offset, door.z]];
            const anyReached = sides.some(([x, z]) => isReached(seen, x, z));
            expect(anyReached, `${door.id} is sealed off`).toBe(true);
        }
    });
});
describe('Serenity SPA: exterior isolation', () => {
    it('gives the SPA its own exterior architecture', () => {
        expect(SUBTYPE_META.spa.archKind).toBe('spa-pavilion');
    });
    it('leaves the shared clinic exterior on the eight buildings that use it', () => {
        const clinicUsers = Object.entries(SUBTYPE_META)
            .filter(([, meta]) => meta.archKind === 'clinic-pavilion')
            .map(([id]) => id);
        expect(clinicUsers).toHaveLength(8);
        expect(clinicUsers).not.toContain('spa');
    });
});
