import type { CityPlace } from '../config/cityPlaces';
import { getBuildingFloorDirectory, type BuildingFloorDirectory } from '../config/buildingFloors';
import type { InteriorStation } from './PersonalHQInterior';

export const FIRE_STAIR_STATION_POSITIONS = {
    up: [12.3, 0, 8.4] as [number, number, number],
    down: [12.3, 0, 9.6] as [number, number, number],
} as const;

export interface FireStairOptions {
    hasFireStair: boolean;
    floor: number;
    topFloor: number;
    takeStairs: (targetFloor: number) => void;
    idPrefix: string;
}

export function getFireStairStations(opts: FireStairOptions): InteriorStation[] {
    if (!opts.hasFireStair || opts.topFloor < 2)
        return [];
    const stations: InteriorStation[] = [];
    if (opts.floor < opts.topFloor) {
        stations.push({
            id: `${opts.idPrefix}-stair-up`,
            position: FIRE_STAIR_STATION_POSITIONS.up,
            key: 'E',
            label: `FIRE STAIR · UP TO ${opts.floor + 1}F`,
            sublabel: `Floor ${opts.floor} of ${opts.topFloor} · Press E to climb`,
            interactRadius: 1.6,
            onActivate: () => opts.takeStairs(opts.floor + 1),
        });
    }
    if (opts.floor > 1) {
        const below = opts.floor - 1;
        stations.push({
            id: `${opts.idPrefix}-stair-down`,
            position: FIRE_STAIR_STATION_POSITIONS.down,
            key: 'E',
            label: `FIRE STAIR · DOWN TO ${below}F`,
            sublabel: below === 1
                ? `Floor ${opts.floor} of ${opts.topFloor} · Ground floor below`
                : `Floor ${opts.floor} of ${opts.topFloor} · Press E to descend`,
            interactRadius: 1.6,
            onActivate: () => opts.takeStairs(below),
        });
    }
    return stations;
}

export function getPlayableFloorDirectory(place: Pick<CityPlace, 'id' | 'name' | 'subType' | 'size' | 'source'>): BuildingFloorDirectory {
    return getBuildingFloorDirectory(place);
}
