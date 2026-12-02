import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { getBuildingFloorDirectory, storeysForHeight, STOREY_HEIGHT_M } from '../config/buildingFloors';
import { createElevator, doorsOpen, panelButtons, requestFloor, tickElevator, travelSeconds, DOOR_TIME_S } from '../interiors/elevatorController';

describe('interior floor counts follow the exterior height', () => {
    it('gives a 10-storey and a 20-storey building that many floors', () => {
        expect(storeysForHeight(10 * STOREY_HEIGHT_M, 'residential-tower')).toBe(10);
        expect(storeysForHeight(20 * STOREY_HEIGHT_M, 'corporate-office')).toBe(20);
    });

    it('never caps a tall ordinary building at six floors', () => {
        const tall = ALL_CITY_PLACES.filter((p) => p.size[1] >= 25 && p.source !== 'landmark');
        for (const p of tall.slice(0, 30)) {
            const dir = getBuildingFloorDirectory(p);
            if (dir.floors.length === 1 && dir.floors[0] === 1) continue;
            expect(dir.floors.length, p.id).toBeGreaterThanOrEqual(Math.min(40, Math.round(p.size[1] / STOREY_HEIGHT_M)) - 2);
        }
    });

    it('keeps floor numbers contiguous from 1', () => {
        for (const p of ALL_CITY_PLACES.slice(0, 80)) {
            const dir = getBuildingFloorDirectory(p);
            dir.floors.forEach((f, i) => expect(f).toBe(i + 1));
        }
    });
});

describe('elevator controller', () => {
    it('lists every floor of a 20-floor building, with ground marked G', () => {
        const btns = panelButtons(20);
        expect(btns).toHaveLength(20);
        expect(btns[0].label).toBe('G');
        expect(btns[19].label).toBe('20');
    });

    it('rejects floors that do not exist', () => {
        const e = createElevator(10, 1);
        expect(requestFloor(e, 11)).toBe(e);
        expect(requestFloor(e, 0)).toBe(e);
        expect(requestFloor(e, 2.5)).toBe(e);
    });

    it('closes doors, travels, then opens at the selected floor', () => {
        let e = requestFloor(createElevator(20, 1), 7);
        expect(e.phase).toBe('closing');
        expect(doorsOpen(e)).toBe(false);
        e = tickElevator(e, DOOR_TIME_S + 0.01);
        expect(e.phase).toBe('moving');
        expect(doorsOpen(e)).toBe(false);
        e = tickElevator(e, travelSeconds(1, 7) + 0.01);
        expect(e.phase).toBe('opening');
        expect(e.floor).toBe(7);
        e = tickElevator(e, DOOR_TIME_S + 0.01);
        expect(e.phase).toBe('idle');
        expect(doorsOpen(e)).toBe(true);
    });

    it('ignores new requests while the car is moving', () => {
        const moving = tickElevator(requestFloor(createElevator(20, 1), 15), DOOR_TIME_S + 0.01);
        expect(requestFloor(moving, 3)).toBe(moving);
    });

    it('travels further floors for longer', () => {
        expect(travelSeconds(1, 20)).toBeGreaterThan(travelSeconds(1, 3));
    });
});
