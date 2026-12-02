import type { CityPlace } from '../../config/cityPlaces';
import { getBuildingGuideProfile } from '../../config/buildingGuide2060';
import { audioEngine } from '../../audio/AudioEngine';
import { useGameStore } from '../../store/useGameStore';
import type { InteriorStation } from '../PersonalHQInterior';
import { getFireStairStations } from '../facilityStairs';
import type { FoodPlan } from './foodServicePlan';

export interface FoodStationOptions {
    place: CityPlace;
    plan: FoodPlan;
    exitStation: InteriorStation;
    floor: number;
    topFloor: number;
    rideLift: (floor: number) => void;
    takeStairs: (floor: number) => void;
}

export function buildFoodServiceStations(opts: FoodStationOptions): InteriorStation[] {
    const { place, plan, exitStation, floor, topFloor, rideLift, takeStairs } = opts;
    const openMenu = () => {
        audioEngine.playUiConfirm();
        useGameStore.getState().setSelectedPlaceId(place.id);
    };
    const stations: InteriorStation[] = [];
    if (floor === 1) {
        stations.push(exitStation, ...plan.ground.stations.map((s) => ({
            id: `${place.id}-${s.id}`,
            position: [s.x, 0, s.z] as [number, number, number],
            key: 'E',
            label: s.label,
            sublabel: `${place.name} · ${s.sublabel}`,
            interactRadius: s.radius,
            onActivate: openMenu,
        })));
    }
    if (topFloor >= 2) {
        const next = floor >= topFloor ? 1 : floor + 1;
        stations.push({
            id: `${place.id}-lift`,
            position: [plan.lift.x, 0, plan.lift.z - 2],
            key: 'E',
            label: floor >= topFloor ? 'LIFT · RETURN TO 1F' : `LIFT · ASCEND TO FLOOR ${floor + 1} (${topFloor}F)`,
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
