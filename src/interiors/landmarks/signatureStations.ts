import { audioEngine } from '../../audio/AudioEngine';
import { useGameStore } from '../../store/useGameStore';
import type { InteriorStation } from '../PersonalHQInterior';
import { LANDMARK_FLOOR_INFO, LANDMARK_PROGRAMS, roomDoorPoint, roomsOnFloor, type LandmarkFloor, } from './landmarkPrograms';
const FLOORS: LandmarkFloor[] = [1, 2, 3, 4];
function liftButton(destId: string, target: LandmarkFloor, position: [
    number,
    number,
    number
]): InteriorStation {
    const info = LANDMARK_FLOOR_INFO[target];
    return {
        id: `${destId}-lift-${target}`,
        position,
        key: 'E',
        label: `LIFT · L${target} ${info.short}`,
        sublabel: `${info.name} · press E to ride`,
        interactRadius: 1.6,
        onActivate: () => {
            audioEngine.playElevatorChime();
            useGameStore.getState().rideLandmarkFloor(target, 'elevator');
        },
    };
}
export function getSignatureLandmarkStations(destId: string, floor: LandmarkFloor = 1): InteriorStation[] {
    const program = LANDMARK_PROGRAMS[destId];
    if (!program)
        return [];
    const stations: InteriorStation[] = [];
    const otherFloors = FLOORS.filter((f) => f !== floor);
    const liftXs = [-2.6, 0, 2.6];
    otherFloors.forEach((target, i) => {
        stations.push(liftButton(destId, target, [liftXs[i] ?? 0, 0, -11.4]));
    });
    const stairTarget: LandmarkFloor = floor === 4 ? 3 : ((floor + 1) as LandmarkFloor);
    const stairFallback: LandmarkFloor = floor === 1 ? 2 : ((floor - 1) as LandmarkFloor);
    stations.push({
        id: `${destId}-stairs-up`,
        position: [-11.6, 0, 4.6],
        key: 'E',
        label: `STAIRS · L${stairTarget} ${LANDMARK_FLOOR_INFO[stairTarget].short}`,
        sublabel: 'Emergency stairwell · press E to climb',
        interactRadius: 2.0,
        onActivate: () => {
            audioEngine.playUiConfirm();
            useGameStore.getState().rideLandmarkFloor(stairTarget, 'stairs');
        },
    });
    if (floor !== 1 || stairFallback !== stairTarget) {
        stations.push({
            id: `${destId}-stairs-down`,
            position: [-11.6, 0, 9.0],
            key: 'E',
            label: `STAIRS · L${stairFallback} ${LANDMARK_FLOOR_INFO[stairFallback].short}`,
            sublabel: 'Emergency stairwell · press E to descend',
            interactRadius: 2.0,
            onActivate: () => {
                audioEngine.playUiConfirm();
                useGameStore.getState().rideLandmarkFloor(stairFallback, 'stairs');
            },
        });
    }
    stations.push({
        id: `${destId}-directory`,
        position: [-8.6, 0, -11.4],
        key: 'E',
        label: `READ FLOOR ${floor} DIRECTORY`,
        sublabel: `${LANDMARK_FLOOR_INFO[floor].name} · press E`,
        interactRadius: 2.2,
        onActivate: () => {
            audioEngine.playUiConfirm();
            const listing = FLOORS.map((f) => {
                const names = roomsOnFloor(program, f).map((r) => r.room.name);
                return `L${f} ${LANDMARK_FLOOR_INFO[f].short}: ${names.join(' / ') || 'Lobby, security & directory'}`;
            }).join(' | ');
            useGameStore.getState().setRewardToast(`DIRECTORY · ${listing}`);
        },
    });
    stations.push({
        id: `${destId}-directory-select`,
        position: [8.6, 0, -11.4],
        key: 'E',
        label: 'BUILDING MAP · SELECT FLOOR',
        sublabel: 'Lift access to every public floor · press E',
        interactRadius: 2.2,
        onActivate: () => {
            audioEngine.playUiConfirm();
            useGameStore.getState().setRewardToast(`BUILDING MAP · ${LANDMARK_FLOOR_INFO[floor].name.toUpperCase()} · lift core north · stairs west · main entrance south`);
        },
    });
    for (const { slotIndex, room } of roomsOnFloor(program, floor)) {
        stations.push({
            id: `${destId}-${room.id}`,
            position: roomDoorPoint(slotIndex),
            key: 'E',
            label: room.interaction.label.toUpperCase(),
            sublabel: `${room.name} · ${room.roles[0]} · L${floor}`,
            interactRadius: 2.5,
            onActivate: () => {
                audioEngine.playUiConfirm();
                useGameStore.getState().setRewardToast(room.interaction.result);
            },
        });
    }
    return stations;
}
