import type { CityPlace } from '../../config/cityPlaces';
import { getBuildingGuideProfile } from '../../config/buildingGuide2060';
import { audioEngine } from '../../audio/AudioEngine';
import { useGameStore } from '../../store/useGameStore';
import type { InteriorStation } from '../PersonalHQInterior';
import { getFireStairStations } from '../facilityStairs';
import { POLICE_STATION_POINTS } from './policeStationLayout';
import { POLICE_UPPER_LIFT } from './policeUpperFloors';

export interface PoliceStationStationOptions {
    place: CityPlace;
    exitStation: InteriorStation;
    floor: number;
    topFloor: number;
    rideLift: (floor: number) => void;
    takeStairs: (floor: number) => void;
}

export function buildPoliceStationStations(opts: PoliceStationStationOptions): InteriorStation[] {
    const { place, exitStation, floor, topFloor, rideLift, takeStairs } = opts;
    const toWorld = (p: readonly [number, number]): [number, number, number] => [p[0], 0, p[1]];
    const openServices = () => {
        audioEngine.playUiConfirm();
        useGameStore.getState().setSelectedPlaceId(place.id);
    };
    const stations: InteriorStation[] = [];
    if (floor === 1) {
        stations.push(
            exitStation,
            {
                id: `${place.id}-front-desk`,
                position: toWorld(POLICE_STATION_POINTS.frontDesk),
                key: 'E',
                label: 'FRONT DESK · REPORT A CRIME',
                sublabel: `${place.name} · Press E to report or ask for help`,
                interactRadius: 3,
                onActivate: openServices,
            },
            {
                id: `${place.id}-complaints-kiosk`,
                position: toWorld(POLICE_STATION_POINTS.kiosk),
                key: 'E',
                label: 'COMPLAINTS & LOST PROPERTY',
                sublabel: 'Kiosk · Press E to use',
                interactRadius: 2.6,
                onActivate: openServices,
            },
            {
                id: `${place.id}-records-counter`,
                position: toWorld(POLICE_STATION_POINTS.recordsCounter),
                key: 'E',
                label: 'RECORDS COUNTER',
                sublabel: 'Press E to request a records check',
                interactRadius: 2.6,
                onActivate: openServices,
            },
        );
    }
    if (topFloor >= 2) {
        const next = floor >= topFloor ? 1 : floor + 1;
        stations.push({
            id: `${place.id}-lift`,
            position: [POLICE_UPPER_LIFT.doorX, 0, POLICE_UPPER_LIFT.stationZ],
            key: 'E',
            label: floor >= topFloor ? 'LIFT · RETURN TO 1F GROUND EXIT' : `LIFT · ASCEND TO FLOOR ${floor + 1} (${topFloor}F)`,
            sublabel: `Floor ${floor} of ${topFloor} · Press E to ride`,
            interactRadius: 2.8,
            onActivate: () => {
                audioEngine.playElevatorChime();
                rideLift(next);
            },
        });
    }
    stations.push(...getFireStairStations({
        hasFireStair: getBuildingGuideProfile(place.id)?.hasProtectedStairs ?? false,
        floor,
        topFloor,
        takeStairs,
        idPrefix: place.id,
    }));
    return stations;
}
