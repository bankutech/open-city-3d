import { describe, expect, it } from 'vitest';
import { LANDMARK_FLOOR_SLOTS, LANDMARK_FLOOR_SPAWNS, LANDMARK_PROGRAMS, POD_BACK_X, POD_HALF_Z, POD_INNER_X, ROOM_SLOTS, podWallSpan, roomDoorPoint, roomsOnFloor, type LandmarkFloor, } from '../interiors/landmarks/landmarkPrograms';
import { getSignatureLandmarkStations } from '../interiors/landmarks/signatureStations';
const ROOM_HALF = 14;
describe('signature landmark room-pod geometry', () => {
    it('keeps both walls of every pod on the pod side of the central spine', () => {
        for (const slot of ROOM_SLOTS) {
            const { innerX, backX, span } = podWallSpan(slot.side);
            const side = slot.side === 'left' ? -1 : 1;
            expect(Math.sign(innerX)).toBe(side);
            expect(Math.sign(backX)).toBe(side);
            expect(Math.abs(backX)).toBeGreaterThan(Math.abs(innerX));
            expect(Math.abs(innerX)).toBe(POD_INNER_X);
            expect(Math.abs(backX)).toBe(POD_BACK_X);
            expect(span).toBe(POD_BACK_X - POD_INNER_X);
            expect(POD_INNER_X * 2).toBeGreaterThanOrEqual(8);
        }
    });
    it('keeps every pod inside the 28 m shell without neighbouring pods overlapping', () => {
        for (const slot of ROOM_SLOTS) {
            expect(POD_BACK_X).toBeLessThan(ROOM_HALF);
            expect(Math.abs(slot.z) + POD_HALF_Z).toBeLessThan(ROOM_HALF);
        }
        const bySide = ROOM_SLOTS.reduce<Record<string, number[]>>((acc, slot) => {
            (acc[slot.side] ??= []).push(slot.z);
            return acc;
        }, {});
        for (const zs of Object.values(bySide)) {
            zs.sort((a, b) => a - b);
            for (let i = 1; i < zs.length; i++) {
                expect(zs[i] - zs[i - 1]).toBeGreaterThanOrEqual(POD_HALF_Z * 2);
            }
        }
    });
    it('places every room doorway point inside the corridor, not inside a pod wall', () => {
        for (let i = 0; i < ROOM_SLOTS.length; i++) {
            const [x, , z] = roomDoorPoint(i);
            expect(Math.abs(x)).toBeLessThan(POD_INNER_X);
            expect(z).toBe(ROOM_SLOTS[i].z);
        }
    });
    it('splits each landmark over four floors and assigns every room exactly once', () => {
        const floors: LandmarkFloor[] = [1, 2, 3, 4];
        const used = floors.flatMap((f) => LANDMARK_FLOOR_SLOTS[f]);
        expect(used).toHaveLength(ROOM_SLOTS.length);
        expect(new Set(used).size).toBe(ROOM_SLOTS.length);
        for (const program of Object.values(LANDMARK_PROGRAMS)) {
            const assigned = floors.flatMap((f) => roomsOnFloor(program, f).map((r) => r.room.id));
            expect(assigned).toHaveLength(6);
            expect(new Set(assigned).size).toBe(6);
            expect(roomsOnFloor(program, 1)).toHaveLength(0);
        }
    });
    it('spawns the player inside each floor and gives it a working lift core, stairs and directory', () => {
        const floors: LandmarkFloor[] = [1, 2, 3, 4];
        const program = LANDMARK_PROGRAMS['gaming-center'];
        expect(program).toBeTruthy();
        for (const floor of floors) {
            const spawn = LANDMARK_FLOOR_SPAWNS[floor];
            expect(Math.abs(spawn.pos[0])).toBeLessThan(4);
            expect(spawn.pos[2]).toBeGreaterThan(-2);
            expect(spawn.pos[2]).toBeLessThan(13);
            const stations = getSignatureLandmarkStations('gaming-center', floor);
            const lifts = stations.filter((s) => s.id.includes('-lift-'));
            expect(lifts).toHaveLength(3);
            expect(stations.some((s) => s.id.endsWith('-stairs-up'))).toBe(true);
            expect(stations.some((s) => s.id.endsWith('-directory'))).toBe(true);
            for (const { room } of roomsOnFloor(program!, floor)) {
                expect(stations.some((s) => s.id.endsWith(`-${room.id}`))).toBe(true);
            }
            for (const station of stations) {
                expect(Math.abs(station.position[0])).toBeLessThanOrEqual(13.5);
                expect(Math.abs(station.position[2])).toBeLessThanOrEqual(13.5);
            }
        }
    });
    it('gives each landmark a full six-room programme and complete directory', () => {
        const programs = Object.values(LANDMARK_PROGRAMS);
        expect(programs.length).toBeGreaterThanOrEqual(8);
        for (const program of programs) {
            expect(program.rooms.length).toBe(ROOM_SLOTS.length);
            const names = new Set(program.rooms.map((room) => room.name));
            expect(names.size).toBe(program.rooms.length);
        }
    });
});
