import { describe, expect, it } from 'vitest';
import { getAllBuildingGuideProfiles } from '../config/buildingGuide2060';
import { DREAM_HOUSE_MAX_FLOOR } from '../config/buildingFloors';
import { validateBuildingProfile } from '../interiors/buildingValidator';
const profiles = () => getAllBuildingGuideProfiles();
const multiFloor = () => profiles().filter((p) => p.floors.length > 1);
describe('floor coverage across the city', () => {
    it('gives every declared floor at least one room', () => {
        for (const p of profiles()) {
            for (const f of p.floors) {
                expect(p.rooms.some((r) => r.floor === f), `${p.name} floor ${f} has no rooms`).toBe(true);
            }
        }
    });
    it('gives every upper floor a stair core, so it can reach the ground', () => {
        for (const p of multiFloor()) {
            for (const f of p.floors.filter((x) => x > 1)) {
                const floorRoomIds = new Set(p.rooms.filter((r) => r.floor === f).map((r) => r.id));
                const hasStair = p.objects.some((o) => o.kind === 'stairwell' && floorRoomIds.has(o.roomId));
                expect(hasStair, `${p.name} floor ${f} has no stair core`).toBe(true);
            }
        }
    });
    it('gives every lift button a label', () => {
        for (const p of profiles()) {
            for (const f of p.floors) {
                expect(p.floorLabels[f], `${p.name} floor ${f} label`).toBeTruthy();
            }
        }
    });
    it('keeps the Developer Dream House lift serving all 144 floors, each with rooms', () => {
        const hq = profiles().find((p) => p.placeId === 'personal-hq');
        expect(hq).toBeDefined();
        expect(hq!.floors).toHaveLength(DREAM_HOUSE_MAX_FLOOR);
        const floorsWithRooms = new Set(hq!.rooms.map((r) => r.floor));
        expect(floorsWithRooms.size).toBe(DREAM_HOUSE_MAX_FLOOR);
    });
});
describe('validator catches the faults the report describes', () => {
    it('flags an upper floor that has no rooms', () => {
        const base = structuredClone(multiFloor().find((p) => p.floors.length > 2)!);
        const target = base.floors[1];
        base.rooms = base.rooms.filter((r) => r.floor !== target);
        const violations = validateBuildingProfile(base);
        expect(violations.some((v) => v.rule === 'Ground exit' && v.message.includes(`Floor ${target} has no rooms`))).toBe(true);
    });
    it('flags a lift list that disagrees with the real floor count', () => {
        const base = structuredClone(multiFloor()[0]);
        base.floors = base.floors.slice(0, -1);
        const violations = validateBuildingProfile(base);
        expect(violations.some((v) => v.rule === 'Lift range')).toBe(true);
    });
    it('does not treat rooms on different floors as overlapping', () => {
        const base = structuredClone(multiFloor()[0]);
        const f1 = base.rooms.find((r) => r.floor === 1)!;
        const twin = structuredClone(f1);
        twin.id = `${f1.id}-twin-upper`;
        twin.floor = 2;
        base.rooms.push(twin);
        base.floors = [...new Set([...base.floors, 2])];
        const overlaps = validateBuildingProfile(base).filter((v) => v.rule === 'Rooms' && v.message.includes('overlap'));
        expect(overlaps).toHaveLength(0);
    });
});
