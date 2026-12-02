import { describe, expect, it, vi } from 'vitest';
import { getFireStairStations } from '../interiors/facilityStairs';

const base = { idPrefix: 'fac-test', takeStairs: vi.fn() };

describe('fire stair stations', () => {
    it('offers no stair stations when the building models no stair', () => {
        expect(getFireStairStations({ ...base, hasFireStair: false, floor: 2, topFloor: 4 })).toEqual([]);
    });

    it('offers no stair stations in a single-storey building', () => {
        expect(getFireStairStations({ ...base, hasFireStair: true, floor: 1, topFloor: 1 })).toEqual([]);
    });

    it('offers only UP on the ground floor', () => {
        const s = getFireStairStations({ ...base, hasFireStair: true, floor: 1, topFloor: 4 });
        expect(s.map((x) => x.label)).toEqual(['FIRE STAIR · UP TO 2F']);
    });

    it('offers UP and DOWN on a middle floor, with the labels naming the real floors', () => {
        const s = getFireStairStations({ ...base, hasFireStair: true, floor: 2, topFloor: 4 });
        expect(s.map((x) => x.label)).toEqual(['FIRE STAIR · UP TO 3F', 'FIRE STAIR · DOWN TO 1F']);
    });

    it('offers only DOWN on the top floor', () => {
        const s = getFireStairStations({ ...base, hasFireStair: true, floor: 4, topFloor: 4 });
        expect(s.map((x) => x.label)).toEqual(['FIRE STAIR · DOWN TO 3F']);
    });

    it('never labels a stair as an exit', () => {
        for (let f = 1; f <= 4; f++) {
            for (const st of getFireStairStations({ ...base, hasFireStair: true, floor: f, topFloor: 4 })) {
                expect(st.label).not.toMatch(/EXIT/i);
            }
        }
    });

    it('calls the floor change with the exact destination floor', () => {
        const takeStairs = vi.fn();
        const [up, down] = getFireStairStations({ ...base, takeStairs, hasFireStair: true, floor: 2, topFloor: 4 });
        up.onActivate?.();
        down.onActivate?.();
        expect(takeStairs.mock.calls).toEqual([[3], [1]]);
    });

    it('gives each station a unique id', () => {
        const s = getFireStairStations({ ...base, hasFireStair: true, floor: 2, topFloor: 4 });
        expect(new Set(s.map((x) => x.id)).size).toBe(s.length);
    });
});

import { describe as describe2, expect as expect2, it as it2 } from 'vitest';
import { getBuildingFloorDirectory } from '../config/buildingFloors';
import { getPlayableFloorDirectory } from '../interiors/facilityStairs';
import { getCityPlaceById } from '../config/cityPlaces';

describe2('playable floors', () => {
    it2('plays the Central Police Station on all four floors it lists, with a lift and stairs', () => {
        const place = getCityPlaceById('police-station--360--480')!;
        const dir = getPlayableFloorDirectory(place);
        expect2(dir.floors).toEqual([1, 2, 3, 4]);
        expect2(dir.hasLift).toBe(true);
        expect2(dir.hasStairs).toBe(true);
    });

    it2('leaves other buildings exactly as their floor directory defines them', () => {
        const place = getCityPlaceById('city-grocery')!;
        expect2(getPlayableFloorDirectory(place)).toEqual(getBuildingFloorDirectory(place));
    });
});
