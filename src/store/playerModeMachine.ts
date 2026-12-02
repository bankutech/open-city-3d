export type PlayerLocomotionMode =
    | 'interior'
    | 'helicopter'
    | 'driving'
    | 'ferris'
    | 'boating'
    | 'surfing'
    | 'swimming'
    | 'waterslide'
    | 'climbing'
    | 'workout'
    | 'seated'
    | 'on-foot';

export interface ModeControlHint {
    keys: string;
    label: string;
}

export interface PlayerModeInputs {
    activeInteriorId: string | null;
    helicopterActive: boolean;
    activeVehicleId: string | null;
    ridingFerris: boolean;
    boatingActive: boolean;
    swimmingActive: boolean;
    surfingActive: boolean;
    slidingWaterSlide: boolean;
    towerClimbMode: 'none' | 'climbing' | 'deck';
    activeWorkout: unknown | null;
    seatedLabel: string | null;
}

export function derivePlayerMode(state: PlayerModeInputs): PlayerLocomotionMode {
    if (state.activeInteriorId) return 'interior';
    if (state.helicopterActive) return 'helicopter';
    if (state.activeVehicleId) return 'driving';
    if (state.ridingFerris) return 'ferris';
    if (state.boatingActive) return 'boating';
    if (state.swimmingActive && state.surfingActive) return 'surfing';
    if (state.swimmingActive) return 'swimming';
    if (state.slidingWaterSlide) return 'waterslide';
    if (state.towerClimbMode !== 'none') return 'climbing';
    if (state.activeWorkout) return 'workout';
    if (state.seatedLabel) return 'seated';
    return 'on-foot';
}

export const MODE_BADGE_LABELS: Record<PlayerLocomotionMode, string> = {
    'interior': 'Inside Building',
    'helicopter': 'Flying Helicopter',
    'driving': 'Driving Vehicle',
    'ferris': 'Ferris Wheel Ride',
    'boating': 'Harbor Boating',
    'surfing': 'Surfing',
    'swimming': 'Swimming',
    'waterslide': 'Water Slide',
    'climbing': 'Tower Climb',
    'workout': 'Gym Workout',
    'seated': 'Seated',
    'on-foot': 'On Foot',
};

export const MODE_CONTROL_HINTS: Record<PlayerLocomotionMode, readonly ModeControlHint[]> = {
    'on-foot': [
        { keys: 'WASD', label: 'Move' },
        { keys: 'Shift', label: 'Run' },
        { keys: 'Space', label: 'Jump' },
        { keys: 'C', label: 'Crouch' },
        { keys: 'E', label: 'Interact' },
        { keys: 'F', label: 'Drive Nearby' },
    ],
    'driving': [
        { keys: 'WASD', label: 'Steer & Throttle' },
        { keys: 'Space', label: 'Brake' },
        { keys: 'Shift', label: 'Turbo' },
        { keys: 'L', label: 'Lights' },
        { keys: 'H', label: 'Horn' },
        { keys: 'F', label: 'Exit Vehicle' },
    ],
    'helicopter': [
        { keys: 'WASD', label: 'Fly' },
        { keys: 'Q / E', label: 'Ascend / Descend' },
        { keys: 'Shift', label: 'Boost' },
        { keys: 'X / Esc', label: 'Land & Exit' },
    ],
    'boating': [
        { keys: 'WASD', label: 'Pilot Boat' },
        { keys: 'Shift', label: 'Full Throttle' },
        { keys: 'E / F', label: 'Leave Boat' },
    ],
    'swimming': [
        { keys: 'WASD', label: 'Swim' },
        { keys: 'Shift', label: 'Sprint Swim' },
        { keys: 'R', label: 'Ride Surfboard' },
    ],
    'surfing': [
        { keys: 'WASD', label: 'Carve Waves' },
        { keys: 'Shift', label: 'Catch Wave' },
        { keys: 'R', label: 'Dismount Board' },
    ],
    'climbing': [
        { keys: 'W / S', label: 'Climb Ladder' },
        { keys: 'E', label: 'Exit Tower' },
    ],
    'ferris': [
        { keys: 'Drag', label: 'Look Around' },
        { keys: 'E', label: 'Exit Cabin' },
    ],
    'waterslide': [
        { keys: 'Drag', label: 'Look Around' },
        { keys: 'E', label: 'Exit Slide' },
    ],
    'workout': [
        { keys: 'E', label: 'Finish Rep' },
        { keys: 'Esc', label: 'Step Off' },
    ],
    'seated': [
        { keys: 'Drag', label: 'Look Around' },
        { keys: 'E', label: 'Stand Up' },
    ],
    'interior': [
        { keys: 'WASD', label: 'Walk' },
        { keys: 'E', label: 'Use / Inspect' },
        { keys: 'G', label: 'Store Menu' },
        { keys: 'Esc / E', label: 'Exit Building' },
    ],
};

export function clearedLocomotionFlags() {
    return {
        ridingFerris: false,
        boatingActive: false,
        swimmingActive: false,
        surfingActive: false,
        swimTubeId: null,
        slidingWaterSlide: false,
        helicopterActive: false,
        towerClimbMode: 'none' as const,
        touchClimb: 0,
        isCrouching: false,
        seatedLabel: null,
        activeWorkout: null,
    };
}
