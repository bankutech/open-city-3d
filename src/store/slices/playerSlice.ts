import { GYM_WORKOUT_TEXT } from '../../economy/gymWorkouts';
import { DREAM_HOUSE_HELIPAD_POS, HARBOR_HELIPAD_POS, liveHelicopterPose } from '../../vehicles/liveMotion';
import { clearedLocomotionFlags } from '../playerModeMachine';
import type { GameSliceCreator, GameState } from './types';

export function createPlayerSlice(): GameSliceCreator<
    Pick<
        GameState,
        | 'playerPos'
        | 'playerYaw'
        | 'playerSpeed'
        | 'playerGrounded'
        | 'cameraPerspective'
        | 'cameraYaw'
        | 'cameraPitch'
        | 'cameraZoom'
        | 'currentDistrict'
        | 'currentStreet'
        | 'ridingFerris'
        | 'boatingActive'
        | 'swimmingActive'
        | 'surfingActive'
        | 'swimTubeId'
        | 'slidingWaterSlide'
        | 'helicopterActive'
        | 'helicopterAltitude'
        | 'helicopterSpeedKmh'
        | 'towerClimbMode'
        | 'towerAltitude'
        | 'photoMode'
        | 'isCrouching'
        | 'seatedLabel'
        | 'activeWorkout'
        | 'workoutSetsCompleted'
        | 'touchMove'
        | 'touchSprint'
        | 'touchBrake'
        | 'touchJump'
        | 'touchClimb'
        | 'pendingJumpTrigger'
        | 'pendingActionTrigger'
        | 'pendingVehicleToggle'
        | 'setCameraPerspective'
        | 'setPlayerPose'
        | 'setCameraAngles'
        | 'resetCamera'
        | 'setRidingFerris'
        | 'setBoatingActive'
        | 'setSwimmingActive'
        | 'setSurfingActive'
        | 'toggleSurfing'
        | 'setSwimTubeId'
        | 'setSlidingWaterSlide'
        | 'startWorkout'
        | 'stopWorkout'
        | 'completeWorkoutSet'
        | 'setHelicopterActive'
        | 'setHelicopterTelemetry'
        | 'launchHelicopterFromDreamHouse'
        | 'landHelicopterAtDreamHouse'
        | 'setTowerClimb'
        | 'setPhotoMode'
        | 'togglePhotoMode'
        | 'setTouchMove'
        | 'setTouchSprint'
        | 'setTouchBrake'
        | 'setTouchJump'
        | 'setTouchClimb'
        | 'triggerJump'
        | 'setCrouching'
        | 'toggleCrouch'
        | 'setSeatedLabel'
        | 'triggerAction'
        | 'triggerVehicleToggle'
    >
> {
    return (set, get) => ({
        playerPos: [0, 0.2, 56],
        playerYaw: Math.PI,
        playerSpeed: 0,
        playerGrounded: true,
        cameraPerspective: 'third-person',
        cameraYaw: 0,
        cameraPitch: 0.06,
        cameraZoom: 7.2,
        currentDistrict: 'downtown',
        currentStreet: 'Plaza Grand Blvd & Meridian Ave',
        ridingFerris: false,
        boatingActive: false,
        swimmingActive: false,
        surfingActive: false,
        swimTubeId: null,
        slidingWaterSlide: false,
        helicopterActive: false,
        helicopterAltitude: 0,
        helicopterSpeedKmh: 0,
        towerClimbMode: 'none',
        towerAltitude: 0,
        photoMode: false,
        isCrouching: false,
        seatedLabel: null,
        activeWorkout: null,
        workoutSetsCompleted: 0,
        touchMove: [0, 0],
        touchSprint: false,
        touchBrake: false,
        touchJump: false,
        touchClimb: 0,
        pendingJumpTrigger: 0,
        pendingActionTrigger: 0,
        pendingVehicleToggle: 0,
        setCameraPerspective: (cameraPerspective) => set({ cameraPerspective }),
        setPlayerPose: (playerPos, playerYaw, playerSpeed, playerGrounded, currentDistrict, currentStreet) =>
            set({ playerPos, playerYaw, playerSpeed, playerGrounded, currentDistrict, currentStreet }),
        setCameraAngles: (cameraYaw, cameraPitch, cameraZoom) =>
            set((s) => ({
                cameraYaw,
                cameraPitch,
                cameraZoom: cameraZoom !== undefined ? cameraZoom : s.cameraZoom,
            })),
        resetCamera: () =>
            set((s) => ({
                cameraPerspective: 'third-person',
                cameraYaw: s.playerYaw + Math.PI,
                cameraPitch: 0.08,
                cameraZoom: 7.2,
                photoMode: false,
            })),
        setRidingFerris: (ridingFerris) =>
            set({
                ...(ridingFerris ? clearedLocomotionFlags() : {}),
                ridingFerris,
                activePrompt: null,
                activeNpcDialogue: null,
            }),
        setBoatingActive: (boatingActive) =>
            set({
                ...(boatingActive ? clearedLocomotionFlags() : {}),
                boatingActive,
                activePrompt: null,
                activeNpcDialogue: null,
            }),
        setSwimmingActive: (swimmingActive) =>
            set((s) =>
                s.swimmingActive === swimmingActive && (swimmingActive || !s.surfingActive)
                    ? s
                    : { swimmingActive, surfingActive: swimmingActive ? s.surfingActive : false },
            ),
        setSurfingActive: (surfingActive) =>
            set((s) => (s.surfingActive === surfingActive ? s : { surfingActive })),
        toggleSurfing: () =>
            set((s) => {
                if (s.surfingActive) return { surfingActive: false };
                if (s.swimmingActive && !s.swimTubeId && !s.slidingWaterSlide) {
                    return { surfingActive: true };
                }
                return s;
            }),
        setSwimTubeId: (swimTubeId) =>
            set({
                swimTubeId,
                swimmingActive: swimTubeId ? true : get().swimmingActive,
                slidingWaterSlide: false,
                activePrompt: null,
                isCrouching: false,
                seatedLabel: null,
            }),
        setSlidingWaterSlide: (slidingWaterSlide) =>
            set({
                slidingWaterSlide,
                swimTubeId: null,
                activePrompt: null,
                isCrouching: false,
                seatedLabel: null,
            }),
        startWorkout: (kind, stationId, exitPos) =>
            set({
                activeWorkout: { kind, stationId, exitPos, startedAt: Date.now() },
                isCrouching: false,
                seatedLabel: null,
            }),
        stopWorkout: () => set((s) => (s.activeWorkout ? { activeWorkout: null } : s)),
        completeWorkoutSet: () =>
            set((s) => {
                const next = s.workoutSetsCompleted + 1;
                const kind = s.activeWorkout?.kind;
                const label = kind ? GYM_WORKOUT_TEXT[kind].setLabel : 'DUMBBELL CURL SET';
                return {
                    workoutSetsCompleted: next,
                    rewardToast: `${label} #${next} COMPLETE · FITNESS UP!`,
                };
            }),
        setHelicopterActive: (helicopterActive) =>
            set({
                ...(helicopterActive ? clearedLocomotionFlags() : {}),
                helicopterActive,
                activePrompt: null,
                activeNpcDialogue: null,
            }),
        setHelicopterTelemetry: (helicopterAltitude, helicopterSpeedKmh) =>
            set({ helicopterAltitude, helicopterSpeedKmh }),
        setTowerClimb: (towerClimbMode, towerAltitude) =>
            set((s) => ({
                towerClimbMode,
                towerAltitude: towerAltitude ?? s.towerAltitude,
                activePrompt: null,
                isCrouching: false,
                seatedLabel: null,
            })),
        launchHelicopterFromDreamHouse: () => {
            liveHelicopterPose.x = DREAM_HOUSE_HELIPAD_POS[0];
            liveHelicopterPose.y = DREAM_HOUSE_HELIPAD_POS[1] + 0.6;
            liveHelicopterPose.z = DREAM_HOUSE_HELIPAD_POS[2];
            liveHelicopterPose.yaw = Math.PI;
            liveHelicopterPose.pitch = 0;
            liveHelicopterPose.roll = 0;
            liveHelicopterPose.speed = 0;
            liveHelicopterPose.origin = 'dreamhouse';
            set({
                activeInteriorId: null,
                activeExhibit: null,
                interiorWaypoint: null,
                websiteOverlay: null,
                transitionLabel: null,
                activePrompt: null,
                activeNpcDialogue: null,
                activeVehicleId: null,
                ...clearedLocomotionFlags(),
                helicopterActive: true,
                helicopterAltitude: Math.round(liveHelicopterPose.y),
                helicopterSpeedKmh: 0,
            });
        },
        landHelicopterAtDreamHouse: () => {
            liveHelicopterPose.x = HARBOR_HELIPAD_POS[0];
            liveHelicopterPose.y = 0.56;
            liveHelicopterPose.z = HARBOR_HELIPAD_POS[2];
            liveHelicopterPose.yaw = -Math.PI * 0.78;
            liveHelicopterPose.pitch = 0;
            liveHelicopterPose.roll = 0;
            liveHelicopterPose.speed = 0;
            liveHelicopterPose.origin = 'bayview';
            set({
                activeInteriorId: 'personal-hq',
                personalHqFloor: 30,
                ...clearedLocomotionFlags(),
                helicopterSpeedKmh: 0,
                activePrompt: null,
                interiorWaypoint: { pos: [0, 0, 5.2], yaw: Math.PI },
            });
        },
        setPhotoMode: (photoMode) => set({ photoMode }),
        togglePhotoMode: () => set((s) => ({ photoMode: !s.photoMode })),
        setTouchMove: (x, y) => set({ touchMove: [x, y] }),
        setTouchSprint: (touchSprint) => set({ touchSprint }),
        setTouchBrake: (touchBrake) => set({ touchBrake }),
        setTouchJump: (touchJump) => set({ touchJump }),
        setTouchClimb: (touchClimb) => set({ touchClimb }),
        triggerJump: () => set((s) => ({ pendingJumpTrigger: s.pendingJumpTrigger + 1 })),
        setCrouching: (isCrouching) => set({ isCrouching }),
        toggleCrouch: () => set((s) => ({ isCrouching: !s.isCrouching })),
        setSeatedLabel: (seatedLabel) => set({ seatedLabel }),
        triggerAction: () => set((s) => ({ pendingActionTrigger: s.pendingActionTrigger + 1 })),
        triggerVehicleToggle: () => set((s) => ({ pendingVehicleToggle: s.pendingVehicleToggle + 1 })),
    });
}
