import type { CityPlace } from '../../config/cityPlaces';
import { getBuildingGuideProfile } from '../../config/buildingGuide2060';
import { audioEngine } from '../../audio/AudioEngine';
import { useGameStore } from '../../store/useGameStore';
import type { InteriorStation } from '../PersonalHQInterior';
import { getFireStairStations } from '../facilityStairs';
import { FIRE_GROUND_PROBES } from './fireStationLayout';

export interface FireStationStationOptions {
    place: CityPlace;
    exitStation: InteriorStation;
    floor: number;
    topFloor: number;
    rideLift: (floor: number) => void;
    takeStairs: (floor: number) => void;
}

export function buildFireStationStations(opts: FireStationStationOptions): InteriorStation[] {
    const { place, exitStation, floor, topFloor, rideLift, takeStairs } = opts;
    const openServices = () => {
        audioEngine.playUiConfirm();
        useGameStore.getState().setSelectedPlaceId(place.id);
    };
    const stations: InteriorStation[] = [];
    if (floor === 1) {
        stations.push(
            exitStation,
            {
                id: `${place.id}-enquiries`,
                position: [FIRE_GROUND_PROBES.frontDesk[0], 0, FIRE_GROUND_PROBES.frontDesk[1]],
                key: 'E',
                label: 'ENQUIRIES · FIRE SAFETY ADVICE',
                sublabel: `${place.name} · Press E to ask for help or advice`,
                interactRadius: 3,
                onActivate: openServices,
            },
        );
    }
    if (topFloor >= 2) {
        const next = floor >= topFloor ? 1 : floor + 1;
        stations.push({
            id: `${place.id}-lift`,
            position: [FIRE_GROUND_PROBES.liftStation[0], 0, FIRE_GROUND_PROBES.liftStation[1]],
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
