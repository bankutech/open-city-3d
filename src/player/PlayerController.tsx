import type { ActivePrompt } from '../store/useGameStore';
import { EXPRESS, EXPRESS_PLATFORMS, expressStateAt, carCentreAt, PLATFORM_TOP_Y } from '../freecity/expressRuntime';
import { frameAt } from '../freecity/expressService';
import { journeyCamera, journeyStatus, nextStation, useTrainJourney } from '../freecity/trainJourney';
import { boardingOpportunity, exitPointOn } from '../freecity/expressBoarding';
import type { PlatformPlacement } from '../freecity/expressGeometry';
import { ladderPhase, nearestRungIndex, stepTowerClimb, towerClimbPose } from '../vehicles/towerClimb';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { ALL_CITY_PLACES, distanceToFacilityEntrance, getCityPlaceById, pickCityPlaceByRay, placeToRouteTarget, } from '../config/cityPlaces';
import { canEnterPlaceInterior, getPlaceActions, isRestrictedSite } from '../config/placeActions';
import { getVenueRuntimeStatus } from '../config/citySchedule';
import { shopForSubType } from '../economy/shopStock';
import { getDistrictAt, getStreetLabelAt, getSurfaceHeight } from '../config/cityLayout';
import { getCityBlueprint } from '../world/cityData';
import { findNearestSeat, getOutdoorSeats, type SeatSpot } from '../utils/seating';
import { computeCityRoute } from '../navigation/pathfinder';
import { clampCameraSpringArm, pushOutOfCircle, queryNearbyColliders, resolveWorldMovement, } from '../physics/cityCollision';
import { isCityAudioMutedForVideo, useGameStore, type VehicleRuntimeState } from '../store/useGameStore';
import { useGroceryStore } from '../store/useGroceryStore';
import { useServicesStore } from '../store/useServicesStore';
import { HARBOR_HELIPAD_POS, SKYWATCH_CLIMB_Z, SKYWATCH_DECK_Y, SKYWATCH_GATE_Z, SKYWATCH_TOWER_POS, clampTowerDeckPos, liveActiveVehicle, liveBoatPose, liveFerrisWheel, liveHelicopterPose, livePedestrians, livePlayer, liveTrafficPoses, } from '../vehicles/liveMotion';
import { audioEngine, computeStereoPan } from '../audio/AudioEngine';
import { setSpeakCueListener } from '../social/conversationDirector';
import { personaFor, RESIDENT_INDEX } from '../social/persona';
import { closeNpcInteraction, replyToNpcInteraction, startNpcInteraction } from '../social/npcSession';
import { getBuildingGuideProfile } from '../config/buildingGuide2060';
import { liveSwimState, SLIDE_ENTRY_POS, SWIM_COVE_BOUNDS, TUBE_RACK_POS, clampOceanSwimPos, findNearestSwimTube, isInOceanSwimZone, sampleWaterSlidePose, } from '../world/beachWaterLogic';
import { clampDelta } from '../utils/frameDelta';
import { PlayerAvatar } from './PlayerAvatar';
const PLAYER_RADIUS = 0.55;
const PARKED_CAR_RADIUS = 2.0;
const PEDESTRIAN_RADIUS = 0.3;
const OBSTACLE_MAX_Y_DELTA = 2.5;
const tmpVec = new THREE.Vector3();
const tmpLook = new THREE.Vector3();
const aerialForward = new THREE.Vector3();
const aerialRight = new THREE.Vector3();
const vehicleLook = new THREE.Vector3();
const INTRO_HANDOFF_SECONDS = 2.6;
function separateFromDynamicObstacles(x: number, z: number, y: number, vehicles: Record<string, VehicleRuntimeState>): [
    number,
    number
] {
    let px = x;
    let pz = z;
    for (const id in vehicles) {
        const v = vehicles[id];
        if (v.occupied || Math.abs(v.position[1] - y) > OBSTACLE_MAX_Y_DELTA)
            continue;
        [px, pz] = pushOutOfCircle(px, pz, PLAYER_RADIUS, v.position[0], v.position[2], PARKED_CAR_RADIUS);
    }
    for (let i = 0; i < liveTrafficPoses.length; i++) {
        const tr = liveTrafficPoses[i];
        if (!tr.active || Math.abs(tr.y - y) > OBSTACLE_MAX_Y_DELTA)
            continue;
        [px, pz] = pushOutOfCircle(px, pz, PLAYER_RADIUS, tr.x, tr.z, tr.radius);
    }
    for (let i = 0; i < livePedestrians.count; i++) {
        if (livePedestrians.hidden[i] === 1)
            continue;
        [px, pz] = pushOutOfCircle(px, pz, PLAYER_RADIUS, livePedestrians.x[i], livePedestrians.z[i], PEDESTRIAN_RADIUS);
    }
    return [px, pz];
}
function normalizeAngleDiff(target: number, current: number) {
    let diff = target - current;
    while (diff > Math.PI)
        diff -= Math.PI * 2;
    while (diff < -Math.PI)
        diff += Math.PI * 2;
    return diff;
}
function activateFacilityPrompt(placeId: string) {
    const place = getCityPlaceById(placeId);
    const activeVehId = useGameStore.getState().activeVehicleId;
    if (place?.subType === 'car-wash' && activeVehId) {
        audioEngine.playUiConfirm();
        useGameStore.getState().setSelectedPlaceId(null);
        const started = useServicesStore.getState().beginCarWashSession(place.id, activeVehId, 12);
        useGameStore.getState().setRewardToast(
            started
                ? 'HYDROJET CAR WASH STARTED ($12) · FOAM, BRUSHES & RINSE'
                : (useServicesStore.getState().lastError ?? 'CAR WASH BAY BUSY'),
        );
        return;
    }
    if (place) {
        const actions = getPlaceActions(place);
        const shopType = shopForSubType(place.subType);
        if (shopType && !actions.includes('services') && !actions.includes('bank-services')) {
            audioEngine.playUiConfirm();
            useGameStore.getState().setSelectedPlaceId(null);
            useGroceryStore.getState().openShop(shopType, place.name);
            return;
        }
    }
    audioEngine.playUiConfirm();
    useGameStore.getState().setSelectedPlaceId(placeId);
}
export function PlayerController() {
    const { camera, gl } = useThree();
    const introPlaying = useGameStore((s) => s.introPlaying);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const activeVehicleId = useGameStore((s) => s.activeVehicleId);
    const cameraPerspective = useGameStore((s) => s.cameraPerspective);
    const posRef = useRef(new THREE.Vector3(0, 0.2, 56));
    const velRef = useRef(new THREE.Vector3());
    const yawRef = useRef(Math.PI);
    const speedRef = useRef(0);
    const groundedRef = useRef(true);
    const camYawRef = useRef(0);
    const camPitchRef = useRef(0.06);
    const camZoomRef = useRef(7.2);
    const camSmoothPos = useRef(new THREE.Vector3(0, 2.5, 63.2));
    const camLookSmooth = useRef(new THREE.Vector3(0, 1.5, 56));
    const aerialTarget = useRef(new THREE.Vector3(0, 12, 56));
    const prevPerspectiveRef = useRef(cameraPerspective);
    const prevVehicleIdRef = useRef<string | null>(activeVehicleId);
    const prevHelicopterRef = useRef(false);
    const keysRef = useRef<Set<string>>(new Set());
    const draggingRef = useRef(false);
    const lastPointerRef = useRef({ x: 0, y: 0 });
    const clickStartRef = useRef({ x: 0, y: 0, down: false });
    const raycasterRef = useRef(new THREE.Raycaster());
    const ndcRef = useRef(new THREE.Vector2());
    const gpsTimerRef = useRef(0);
    const storeSyncRef = useRef(0);
    const promptScanTimerRef = useRef(0.2);
    const lastPromptFoundRef = useRef<ReturnType<ReturnType<typeof useGameStore.getState>['setActivePrompt']> | null>(null);
    const lastActionTriggerRef = useRef(0);
    const lastVehicleTriggerRef = useRef(0);
    const introWasPlayingRef = useRef(introPlaying);
    const introHandoffRef = useRef(0);
    const isCrouching = useGameStore((s) => s.isCrouching);
    const seatedSeatRef = useRef<SeatSpot | null>(null);
    const [seatedPose, setSeatedPose] = useState<{
        seated: boolean;
        seatHeight: number;
    }>({
        seated: false,
        seatHeight: 0.5,
    });
    const outdoorSeats = useMemo(() => getOutdoorSeats(getCityBlueprint().props), []);
    const expressRideRef = useRef<{ platform: PlatformPlacement } | null>(null);
    const expressPromptActiveRef = useRef(false);
    const expressClockRef = useRef(0);
    const expressUiTick = useRef(0);
    const expressLastView = useRef('');
    const boardExpress = (targetId: string) => {
        const [, idxText, side] = targetId.split('-');
        const platform = EXPRESS_PLATFORMS.find((p) => p.stationIndex === Number(idxText) && p.side === side);
        if (!platform)
            return;
        const st = expressStateAt(expressClockRef.current);
        if (!boardingOpportunity(EXPRESS_PLATFORMS, st, posRef.current.x, posRef.current.z))
            return;
        expressRideRef.current = { platform };
        useTrainJourney.getState().board(platform.stationIndex, nextStation(EXPRESS.schedule, expressClockRef.current, platform.stationIndex), platform.side);
        expressLastView.current = '';
        setSeatedPose({ seated: true, seatHeight: 0.48 });
        useGameStore.getState().setSeatedLabel('Express window seat');
        expressPromptActiveRef.current = false;
        useGameStore.getState().setActivePrompt(null);
        audioEngine.playDoorTransition();
    };
    const tryAlightExpress = () => {
        const ride = expressRideRef.current;
        if (!ride)
            return;
        const st = expressStateAt(expressClockRef.current);
        if (!st.doorsOpen || st.atStation === null)
            return;
        const platform = EXPRESS_PLATFORMS.find((p) => p.stationIndex === st.atStation && p.side === ride.platform.side);
        if (!platform)
            return;
        const exit = exitPointOn(platform);
        expressRideRef.current = null;
        useTrainJourney.getState().leave();
        setSeatedPose({ seated: false, seatHeight: 0.5 });
        useGameStore.getState().setSeatedLabel(null);
        posRef.current.set(exit.x, PLATFORM_TOP_Y, exit.z);
        velRef.current.set(0, 0, 0);
        speedRef.current = 0;
        groundedRef.current = true;
        audioEngine.playDoorTransition();
    };
    const sitOnSpot = (spot: SeatSpot) => {
        seatedSeatRef.current = spot;
        setSeatedPose({ seated: true, seatHeight: spot.seatHeight });
        posRef.current.set(spot.x, spot.y, spot.z);
        velRef.current.set(0, 0, 0);
        speedRef.current = 0;
        groundedRef.current = true;
        yawRef.current = spot.yaw;
        useGameStore.getState().setCrouching(false);
        useGameStore.getState().setSeatedLabel(spot.label);
    };
    const standUpFromSeat = () => {
        const spot = seatedSeatRef.current;
        if (!spot)
            return;
        seatedSeatRef.current = null;
        setSeatedPose({ seated: false, seatHeight: 0.5 });
        const [sx, sz] = resolveWorldMovement(spot.standX, spot.standZ, PLAYER_RADIUS, spot.y);
        posRef.current.set(sx, getSurfaceHeight(sx, sz, spot.y), sz);
        velRef.current.set(0, 0, 0);
        speedRef.current = 0;
        useGameStore.getState().setSeatedLabel(null);
    };
    const exitHelicopterSafely = () => {
        audioEngine.playDoorTransition();
        const hx = liveHelicopterPose.x;
        const hy = liveHelicopterPose.y;
        const hz = liveHelicopterPose.z;
        if (Math.hypot(hx, hz) < 28 && hy >= 22) {
            useGameStore.getState().landHelicopterAtDreamHouse();
            return;
        }
        useGameStore.getState().setHelicopterActive(false);
        if (Math.hypot(hx - HARBOR_HELIPAD_POS[0], hz - HARBOR_HELIPAD_POS[2]) < 26) {
            liveHelicopterPose.x = HARBOR_HELIPAD_POS[0];
            liveHelicopterPose.y = 0.56;
            liveHelicopterPose.z = HARBOR_HELIPAD_POS[2];
            liveHelicopterPose.origin = 'bayview';
            posRef.current.set(HARBOR_HELIPAD_POS[0], 0.25, HARBOR_HELIPAD_POS[2] + 9.5);
            livePlayer.position.copy(posRef.current);
            return;
        }
        const [sx, sz] = resolveWorldMovement(hx, hz, PLAYER_RADIUS, 0.2);
        const sy = getSurfaceHeight(sx, sz, 0.2);
        liveHelicopterPose.x = sx;
        liveHelicopterPose.z = sz;
        liveHelicopterPose.y = sy + 0.4;
        liveHelicopterPose.origin = 'bayview';
        const [pxOut, pzOut] = resolveWorldMovement(sx + 3.4, sz + 3.4, PLAYER_RADIUS, sy);
        posRef.current.set(pxOut, getSurfaceHeight(pxOut, pzOut, sy), pzOut);
        livePlayer.position.copy(posRef.current);
    };
    const handleTowerAction = (targetId: string) => {
        audioEngine.playUiConfirm();
        if (targetId === 'tower-ladder-up') {
            posRef.current.set(SKYWATCH_TOWER_POS[0], 0.72, SKYWATCH_CLIMB_Z);
            velRef.current.set(0, 0, 0);
            yawRef.current = 0;
            camYawRef.current = Math.PI;
            camPitchRef.current = 0.24;
            towerClimbPose.lastRung = -1;
            useGameStore.getState().setTowerClimb('climbing', 1);
        }
        else if (targetId === 'tower-ladder-down') {
            posRef.current.set(SKYWATCH_TOWER_POS[0], SKYWATCH_DECK_Y - 0.85, SKYWATCH_CLIMB_Z);
            velRef.current.set(0, 0, 0);
            yawRef.current = 0;
            camYawRef.current = Math.PI;
            camPitchRef.current = 0.14;
            towerClimbPose.lastRung = -1;
            useGameStore.getState().setTowerClimb('climbing', Math.round(SKYWATCH_DECK_Y - 0.85));
        }
        else if (targetId === 'tower-photo') {
            useGameStore.getState().togglePhotoMode();
        }
    };
    useEffect(() => {
        setSpeakCueListener((_speakerIndex, sx, sz, isResident) => {
            const store = useGameStore.getState();
            if (store.introPlaying || store.activeInteriorId)
                return;
            const pan = computeStereoPan(sx - posRef.current.x, sz - posRef.current.z, camYawRef.current);
            audioEngine.playConversationBlip(pan, isResident);
        });
        return () => setSpeakCueListener(null);
    }, []);
    useEffect(() => {
        return useGameStore.subscribe((state) => {
            if (state.teleportTarget) {
                const [tx, ty, tz] = state.teleportTarget.pos;
                posRef.current.set(tx, ty, tz);
                velRef.current.set(0, 0, 0);
                aerialTarget.current.set(tx, Math.max(8, ty + 6), tz);
                if (state.teleportTarget.playerYaw !== undefined) {
                    yawRef.current = state.teleportTarget.playerYaw;
                }
                if (state.teleportTarget.cameraYaw !== undefined) {
                    camYawRef.current = state.teleportTarget.cameraYaw;
                }
                camSmoothPos.current.set(tx + Math.sin(camYawRef.current) * camZoomRef.current, ty + 3.0, tz + Math.cos(camYawRef.current) * camZoomRef.current);
                camera.position.copy(camSmoothPos.current);
                camLookSmooth.current.set(tx, ty + 1.4, tz);
                camera.lookAt(camLookSmooth.current);
                keysRef.current.clear();
                seatedSeatRef.current = null;
                setSeatedPose({ seated: false, seatHeight: 0.5 });
                state.clearTeleport();
            }
        });
    }, [camera]);
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement)?.tagName;
            if (e.key !== 'Escape' && (tag === 'INPUT' || tag === 'TEXTAREA'))
                return;
            const store = useGameStore.getState();
            if (e.key === 'Escape') {
                if (store.websiteOverlay) {
                    store.openWebsiteOverlay(null);
                    return;
                }
                if (store.activeExhibit) {
                    store.setActiveExhibit(null);
                    return;
                }
                if (store.isMapOpen) {
                    store.setMapOpen(false);
                    return;
                }
                if (store.selectedPlaceId) {
                    store.setSelectedPlaceId(null);
                    return;
                }
                if (store.activeNpcDialogue) {
                    audioEngine.playUiConfirm();
                    closeNpcInteraction(true);
                    return;
                }
                if (store.activeInteriorId) {
                    store.exitBuilding();
                    return;
                }
                if (store.ridingFerris) {
                    audioEngine.playUiConfirm();
                    store.setRidingFerris(false);
                    posRef.current.set(14, 0.45, 536);
                    livePlayer.position.copy(posRef.current);
                    return;
                }
                if (store.helicopterActive) {
                    exitHelicopterSafely();
                    return;
                }
                if (store.boatingActive) {
                    audioEngine.playDoorTransition();
                    store.setBoatingActive(false);
                    const nearPier = Math.hypot(liveBoatPose.x - 180, liveBoatPose.z - 655) < 42;
                    const dx = nearPier ? 180 : Math.max(-420, Math.min(420, liveBoatPose.x));
                    const dz = nearPier ? 648 : 520;
                    const dy = nearPier ? 0.72 : 0.42;
                    posRef.current.set(dx, dy, dz);
                    livePlayer.position.copy(posRef.current);
                    return;
                }
                if (!store.introPlaying) {
                    store.setPaused(!store.isPaused);
                }
                return;
            }
            if (!store.introPlaying && !store.isPaused && !store.websiteOverlay && !store.activeExhibit && !store.activeInteriorId && e.code === 'KeyP') {
                audioEngine.playUiConfirm();
                store.togglePhotoMode();
                return;
            }
            if (!store.introPlaying && !store.isPaused && !store.websiteOverlay && !store.activeExhibit && e.code === 'KeyM') {
                store.setMapOpen(!store.isMapOpen);
                return;
            }
            const groceryState = useGroceryStore.getState();
            if (store.introPlaying || store.isPaused || store.isMapOpen || store.websiteOverlay || store.activeInteriorId || store.transitionLabel || groceryState.panelOpen || groceryState.infoFor)
                return;
            if (store.activeNpcDialogue &&
                (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4' || e.code === 'Digit5')) {
                e.preventDefault();
                if (e.code === 'Digit1')
                    replyToNpcInteraction('area');
                else if (e.code === 'Digit2')
                    replyToNpcInteraction('smalltalk');
                else if (e.code === 'Digit3')
                    replyToNpcInteraction('curiosity');
                else if (e.code === 'Digit4')
                    replyToNpcInteraction('needs');
                else
                    replyToNpcInteraction('bye');
                return;
            }
            const code = e.code;
            keysRef.current.add(code);
            audioEngine.resume();
            if (code === 'KeyV' && expressRideRef.current) {
                const j = useTrainJourney.getState();
                j.setView(j.view === 'cinematic' ? 'window' : 'cinematic');
                return;
            }
            if (code === 'KeyV') {
                const next = store.cameraPerspective === 'first-person' ? 'third-person' : 'first-person';
                store.setCameraPerspective(next);
            }
            if (code === 'KeyR') {
                audioEngine.playUiConfirm();
                if (store.muted) {
                    store.updateSettings({ muted: false, trackMusicLevel: 'off' });
                    if (store.musicStation === 'off')
                        store.setMusicStation('skyline-lofi');
                }
                else if (store.trackMusicLevel !== 'off') {
                    store.updateSettings({ trackMusicLevel: 'off' });
                    if (store.musicStation === 'off')
                        store.setMusicStation('skyline-lofi');
                    else
                        store.cycleMusicStation();
                }
                else {
                    store.cycleMusicStation();
                }
            }
            if (code === 'KeyT') {
                audioEngine.playUiConfirm();
                const phases = [
                    { label: '06:15 GOLDEN SUNRISE', hour: 6.25 },
                    { label: '12:30 CLEAR DAYLIGHT', hour: 12.5 },
                    { label: '18:05 CRIMSON SUNSET', hour: 18.05 },
                    { label: '23:15 STARLIT NIGHT', hour: 23.25 },
                ];
                const currH = ((store.timeOfDay % 24) + 24) % 24;
                const nextIdx = currH < 6.0
                    ? 0
                    : currH < 12.0
                        ? 1
                        : currH < 17.5
                            ? 2
                            : currH < 22.8
                                ? 3
                                : 0;
                const next = phases[nextIdx];
                store.setTimeOfDay(next.hour);
                store.setRewardToast(`24H SKY: ${next.label}`);
            }
            if (code === 'KeyC' && !store.activeVehicleId && !store.ridingFerris && !store.boatingActive) {
                audioEngine.playUiConfirm();
                if (seatedSeatRef.current) {
                    standUpFromSeat();
                    store.setCrouching(true);
                }
                else {
                    store.toggleCrouch();
                }
            }
            if (code === 'KeyE' && !store.activeInteriorId && !store.boatingActive && !store.helicopterActive) {
                if (expressRideRef.current) {
                    tryAlightExpress();
                    return;
                }
                if (store.activePrompt?.actionType === 'board-express') {
                    boardExpress(store.activePrompt.targetId);
                    return;
                }
            }
            if (code === 'KeyE' && store.activeVehicleId && !store.activeInteriorId && !store.boatingActive && !store.helicopterActive) {
                const prompt = store.activePrompt;
                if (prompt?.actionType === 'inspect-place') {
                    activateFacilityPrompt(prompt.targetId);
                    return;
                }
            }
            if (code === 'KeyE' && !store.activeInteriorId && !store.activeVehicleId && !store.boatingActive && !store.helicopterActive) {
                if (seatedSeatRef.current) {
                    audioEngine.playUiConfirm();
                    standUpFromSeat();
                    return;
                }
                if (store.ridingFerris) {
                    audioEngine.playUiConfirm();
                    store.setRidingFerris(false);
                    posRef.current.set(14, 0.45, 536);
                    livePlayer.position.copy(posRef.current);
                    return;
                }
                const prompt = store.activePrompt;
                if (prompt?.actionType === 'enter-building') {
                    audioEngine.playDoorTransition();
                    store.enterBuilding(prompt.targetId);
                }
                else if (prompt?.actionType === 'inspect-place') {
                    activateFacilityPrompt(prompt.targetId);
                }
                else if (prompt?.actionType === 'stash-bags') {
                    const count = useGroceryStore.getState().stashBagsInVehicle();
                    if (count > 0) {
                        audioEngine.playUiConfirm();
                        store.setRewardToast(`LOADED ${count} GROCERY BAG(S) INTO VEHICLE TRUNK`);
                    }
                }
                else if (prompt?.actionType === 'sit-seat') {
                    const spot = outdoorSeats.find((s) => s.id === prompt.targetId);
                    if (spot) {
                        audioEngine.playUiConfirm();
                        sitOnSpot(spot);
                    }
                }
                else if (prompt?.actionType === 'ride-attraction' && prompt.targetId === 'ferris-wheel') {
                    audioEngine.playUiConfirm();
                    store.setRidingFerris(true);
                }
                else if (prompt?.actionType === 'ride-attraction' && prompt.targetId === 'beach-water-slide') {
                    liveSwimState.slideIdx = (liveSwimState.slideIdx + 1) % 2;
                    liveSwimState.slideProgress = 0;
                    audioEngine.playUiConfirm();
                    store.setSlidingWaterSlide(true);
                }
                else if (prompt?.actionType === 'ride-attraction' && prompt.targetId === 'grab-swim-tube') {
                    const tube = liveSwimState.tubes['tube-coral'];
                    tube.x = -62;
                    tube.z = 561;
                    tube.yaw = Math.PI;
                    posRef.current.set(tube.x, SWIM_COVE_BOUNDS.waterSurfaceY - 0.14, tube.z);
                    livePlayer.position.copy(posRef.current);
                    audioEngine.playWaterSplash(false);
                    store.setSwimTubeId('tube-coral');
                }
                else if (prompt?.actionType === 'ride-attraction' && prompt.targetId.startsWith('swim-tube:')) {
                    const tId = prompt.targetId.slice('swim-tube:'.length);
                    const tube = liveSwimState.tubes[tId];
                    if (tube) {
                        posRef.current.set(tube.x, SWIM_COVE_BOUNDS.waterSurfaceY - 0.14, tube.z);
                        livePlayer.position.copy(posRef.current);
                    }
                    audioEngine.playWaterSplash(false);
                    store.setSwimTubeId(tId);
                }
                else if (prompt?.actionType === 'ride-attraction' && prompt.targetId === 'exit-swim-tube') {
                    audioEngine.playWaterSplash(false);
                    store.setSwimTubeId(null);
                }
                else if (prompt?.actionType === 'ride-attraction' && prompt.targetId === 'helicopter-pad') {
                    audioEngine.playDoorTransition();
                    store.setHelicopterActive(true);
                }
                else if (prompt?.actionType === 'climb-tower') {
                    handleTowerAction(prompt.targetId);
                }
                else if (prompt?.actionType === 'talk-npc') {
                    const npcIdx = Number(prompt.targetId);
                    if (Number.isInteger(npcIdx) && npcIdx >= 0 && npcIdx < livePedestrians.count) {
                        startNpcInteraction(npcIdx);
                    }
                }
            }
            if (code === 'KeyB' && !store.activeInteriorId && !store.ridingFerris && !store.isPaused && !store.isMapOpen) {
                store.toggleSurfing();
            }
            if (code === 'KeyF' && !store.activeInteriorId && !store.ridingFerris) {
                if (store.helicopterActive) {
                    exitHelicopterSafely();
                    return;
                }
                if (store.boatingActive) {
                    audioEngine.playDoorTransition();
                    store.setBoatingActive(false);
                    const nearPier = Math.hypot(liveBoatPose.x - 180, liveBoatPose.z - 655) < 42;
                    const dx = nearPier ? 180 : Math.max(-420, Math.min(420, liveBoatPose.x));
                    const dz = nearPier ? 648 : 520;
                    const dy = nearPier ? 0.72 : 0.42;
                    posRef.current.set(dx, dy, dz);
                    livePlayer.position.copy(posRef.current);
                }
                else if (store.activeVehicleId) {
                    audioEngine.playDoorTransition();
                    store.exitVehicle();
                }
                else if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'harbor-boat') {
                    audioEngine.playDoorTransition();
                    store.setBoatingActive(true);
                }
                else if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'helicopter-pad') {
                    audioEngine.playDoorTransition();
                    store.setHelicopterActive(true);
                }
                else if (store.activePrompt?.actionType === 'enter-vehicle') {
                    audioEngine.playDoorTransition();
                    useGroceryStore.getState().stashBagsInVehicle();
                    store.enterVehicle(store.activePrompt.targetId);
                }
                else {
                    const [px, , pz] = store.playerPos;
                    let bestId: string | null = null;
                    let bestD = 6.5;
                    for (const v of Object.values(store.vehicles)) {
                        const d = Math.hypot(v.position[0] - px, v.position[2] - pz);
                        if (d < bestD) {
                            bestD = d;
                            bestId = v.id;
                        }
                    }
                    if (bestId) {
                        audioEngine.playDoorTransition();
                        useGroceryStore.getState().stashBagsInVehicle();
                        store.enterVehicle(bestId);
                    }
                }
            }
        };
        const onKeyUp = (e: KeyboardEvent) => {
            keysRef.current.delete(e.code);
        };
        const dom = gl.domElement;
        const onPointerDown = (e: PointerEvent) => {
            audioEngine.resume();
            draggingRef.current = true;
            lastPointerRef.current = { x: e.clientX, y: e.clientY };
            clickStartRef.current = { x: e.clientX, y: e.clientY, down: e.button === 0 };
        };
        const onPointerMove = (e: PointerEvent) => {
            const store = useGameStore.getState();
            const groceryState = useGroceryStore.getState();
            if (store.introPlaying || store.isPaused || store.isMapOpen || store.websiteOverlay || store.activeInteriorId || store.transitionLabel || groceryState.panelOpen || groceryState.infoFor)
                return;
            const sens = 0.0038 * store.cameraSensitivity;
            if (document.pointerLockElement === dom) {
                camYawRef.current -= e.movementX * sens;
                camPitchRef.current = Math.max(-0.68, Math.min(1.18, camPitchRef.current + e.movementY * sens));
            }
            else if (draggingRef.current) {
                const dx = e.clientX - lastPointerRef.current.x;
                const dy = e.clientY - lastPointerRef.current.y;
                lastPointerRef.current = { x: e.clientX, y: e.clientY };
                camYawRef.current -= dx * sens * 1.15;
                camPitchRef.current = Math.max(-0.68, Math.min(1.18, camPitchRef.current + dy * sens * 1.15));
            }
        };
        const onPointerUp = (e: PointerEvent) => {
            draggingRef.current = false;
            const { x: startX, y: startY, down: wasDown } = clickStartRef.current;
            clickStartRef.current.down = false;
            if (!wasDown || e.target !== dom)
                return;
            if (Math.hypot(e.clientX - startX, e.clientY - startY) >= 5)
                return;
            const store = useGameStore.getState();
            const groceryState = useGroceryStore.getState();
            if (store.introPlaying ||
                store.isPaused ||
                store.isMapOpen ||
                store.websiteOverlay ||
                store.activeInteriorId ||
                store.transitionLabel ||
                groceryState.panelOpen ||
                groceryState.infoFor) {
                return;
            }
            const rect = dom.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0)
                return;
            ndcRef.current.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
            camera.updateMatrixWorld();
            raycasterRef.current.setFromCamera(ndcRef.current, camera);
            const ray = raycasterRef.current.ray;
            const hit = pickCityPlaceByRay(ray.origin.x, ray.origin.y, ray.origin.z, ray.direction.x, ray.direction.y, ray.direction.z);
            if (hit) {
                audioEngine.playUiConfirm();
                store.setSelectedPlaceId(hit.id);
            }
            else if (store.selectedPlaceId) {
                store.setSelectedPlaceId(null);
            }
        };
        const onWheel = (e: WheelEvent) => {
            const store = useGameStore.getState();
            const groceryState = useGroceryStore.getState();
            if (store.introPlaying || store.isPaused || store.isMapOpen || store.websiteOverlay || store.activeInteriorId || store.transitionLabel || groceryState.panelOpen || groceryState.infoFor)
                return;
            e.preventDefault();
            const maxZoom = store.cameraPerspective === 'aerial' || store.cameraPerspective === 'cinematic' ? 480 : 14;
            const minZoom = store.cameraPerspective === 'aerial' || store.cameraPerspective === 'cinematic' ? 30 : 2.4;
            camZoomRef.current = Math.max(minZoom, Math.min(maxZoom, camZoomRef.current * (1 + Math.sign(e.deltaY) * 0.09)));
        };
        const onBlur = () => {
            keysRef.current.clear();
            draggingRef.current = false;
        };
        const onVisibility = () => {
            if (document.hidden) {
                keysRef.current.clear();
                draggingRef.current = false;
            }
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', onBlur);
        document.addEventListener('visibilitychange', onVisibility);
        dom.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        dom.addEventListener('wheel', onWheel, { passive: false });
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            window.removeEventListener('blur', onBlur);
            document.removeEventListener('visibilitychange', onVisibility);
            dom.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            dom.removeEventListener('wheel', onWheel);
        };
    }, [gl, camera]);
    useFrame((state, rawDelta) => {
        const dt = clampDelta(rawDelta);
        const store = useGameStore.getState();
        const activeV = store.activeVehicleId ? store.vehicles[store.activeVehicleId] : null;
        const liveSpeed = store.activeVehicleId && liveActiveVehicle.activeId === store.activeVehicleId
            ? liveActiveVehicle.speed
            : activeV
                ? activeV.speed
                : 0;
        const interiorGuide = store.activeInteriorId ? getBuildingGuideProfile(store.activeInteriorId) : null;
        let nearTrafficCount = 0;
        if (!store.activeInteriorId) {
            const px = posRef.current.x;
            const pz = posRef.current.z;
            for (let ti = 0; ti < liveTrafficPoses.length; ti++) {
                const tp = liveTrafficPoses[ti];
                if (!tp.active)
                    continue;
                if (Math.hypot(tp.x - px, tp.z - pz) < 48)
                    nearTrafficCount++;
            }
        }
        audioEngine.updateFrame({
            muted: store.muted || isCityAudioMutedForVideo(store),
            masterVolume: store.masterVolume,
            musicVolume: store.musicVolume,
            musicStation: store.musicStation,
            ambienceVolume: store.ambienceVolume,
            sfxVolume: store.sfxVolume,
            playerZ: store.introPlaying ? state.camera.position.z : posRef.current.z,
            playerYaw: store.introPlaying ? state.camera.rotation.y : camYawRef.current,
            inInterior: Boolean(store.activeInteriorId),
            activeInteriorId: store.activeInteriorId,
            acousticLevel: interiorGuide?.acousticLevel,
            nearTrafficCount,
            weather: store.weather,
            driving: Boolean(activeV),
            vehicleSpeed: liveSpeed,
            timeSec: state.clock.elapsedTime,
        });
        if (store.introPlaying) {
            introWasPlayingRef.current = true;
        }
        else if (introWasPlayingRef.current) {
            introWasPlayingRef.current = false;
            const farAway = camera.position.distanceTo(posRef.current) > 45;
            introHandoffRef.current = farAway ? 0.35 : INTRO_HANDOFF_SECONDS;
            if (farAway) {
                camSmoothPos.current.set(posRef.current.x, posRef.current.y + 4.2, posRef.current.z + 11.5);
                camLookSmooth.current.set(posRef.current.x, posRef.current.y + 1.8, posRef.current.z);
                camera.position.copy(camSmoothPos.current);
                camera.lookAt(camLookSmooth.current);
            }
            else {
                camSmoothPos.current.copy(camera.position);
                camera.getWorldDirection(tmpVec);
                camLookSmooth.current.copy(camera.position).addScaledVector(tmpVec, 12);
            }
        }
        introHandoffRef.current = Math.max(0, introHandoffRef.current - dt);
        if (store.introPlaying || store.activeInteriorId || store.transitionLabel) {
            if (seatedSeatRef.current) {
                seatedSeatRef.current = null;
                setSeatedPose({ seated: false, seatHeight: 0.5 });
            }
            if (store.activeInteriorId && camera instanceof THREE.PerspectiveCamera && camera.near !== 0.25) {
                camera.near = 0.25;
                camera.updateProjectionMatrix();
            }
            keysRef.current.clear();
            return;
        }
        if (camera instanceof THREE.PerspectiveCamera) {
            const targetNear = store.cameraPerspective === 'aerial' || store.cameraPerspective === 'cinematic' ? 2.0 : 0.25;
            if (camera.near !== targetNear) {
                camera.near = targetNear;
                camera.updateProjectionMatrix();
            }
        }
        if (prevPerspectiveRef.current !== store.cameraPerspective) {
            prevPerspectiveRef.current = store.cameraPerspective;
            if (store.cameraPerspective === 'aerial' || store.cameraPerspective === 'cinematic') {
                aerialTarget.current.set(posRef.current.x, Math.max(8, posRef.current.y + 6), posRef.current.z);
                camPitchRef.current = 0.25;
            }
            else {
                camZoomRef.current = Math.min(12, Math.max(4.5, camZoomRef.current));
            }
        }
        if (prevVehicleIdRef.current !== store.activeVehicleId) {
            prevVehicleIdRef.current = store.activeVehicleId;
            if (store.activeVehicleId && activeV) {
                camYawRef.current = activeV.yaw + Math.PI;
                camPitchRef.current = 0.08;
                camLookSmooth.current.set(activeV.position[0], activeV.position[1] + 1.4, activeV.position[2]);
            }
        }
        if (prevHelicopterRef.current !== store.helicopterActive) {
            prevHelicopterRef.current = store.helicopterActive;
            if (store.helicopterActive) {
                camYawRef.current = liveHelicopterPose.yaw + Math.PI;
                camPitchRef.current = 0.16;
                camSmoothPos.current.set(liveHelicopterPose.x + Math.sin(camYawRef.current) * 15, liveHelicopterPose.y + 5.2, liveHelicopterPose.z + Math.cos(camYawRef.current) * 15);
                camera.position.copy(camSmoothPos.current);
            }
        }
        if (store.pendingActionTrigger !== lastActionTriggerRef.current) {
            lastActionTriggerRef.current = store.pendingActionTrigger;
            if (expressRideRef.current) {
                tryAlightExpress();
                return;
            }
            if (store.activePrompt?.actionType === 'board-express') {
                boardExpress(store.activePrompt.targetId);
                return;
            }
            if (seatedSeatRef.current) {
                audioEngine.playUiConfirm();
                standUpFromSeat();
                return;
            }
            if (store.ridingFerris) {
                audioEngine.playUiConfirm();
                store.setRidingFerris(false);
                posRef.current.set(14, 0.45, 536);
                livePlayer.position.copy(posRef.current);
                return;
            }
            if (store.activePrompt?.actionType === 'enter-building') {
                audioEngine.playDoorTransition();
                store.enterBuilding(store.activePrompt.targetId);
                return;
            }
            if (store.activePrompt?.actionType === 'inspect-place') {
                activateFacilityPrompt(store.activePrompt.targetId);
                return;
            }
            if (store.activePrompt?.actionType === 'stash-bags') {
                const count = useGroceryStore.getState().stashBagsInVehicle();
                if (count > 0) {
                    audioEngine.playUiConfirm();
                    store.setRewardToast(`LOADED ${count} GROCERY BAG(S) INTO VEHICLE TRUNK`);
                }
                return;
            }
            if (store.activePrompt?.actionType === 'sit-seat') {
                const spot = outdoorSeats.find((s) => s.id === store.activePrompt?.targetId);
                if (spot) {
                    audioEngine.playUiConfirm();
                    sitOnSpot(spot);
                }
                return;
            }
            if (store.slidingWaterSlide) {
                audioEngine.playWaterSplash(true);
                store.setSlidingWaterSlide(false);
                return;
            }
            if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'ferris-wheel') {
                audioEngine.playUiConfirm();
                store.setRidingFerris(true);
                return;
            }
            if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'beach-water-slide') {
                liveSwimState.slideIdx = (liveSwimState.slideIdx + 1) % 2;
                liveSwimState.slideProgress = 0;
                audioEngine.playUiConfirm();
                store.setSlidingWaterSlide(true);
                return;
            }
            if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'grab-swim-tube') {
                const tube = liveSwimState.tubes['tube-coral'];
                tube.x = -62;
                tube.z = 561;
                tube.yaw = Math.PI;
                posRef.current.set(tube.x, SWIM_COVE_BOUNDS.waterSurfaceY - 0.14, tube.z);
                livePlayer.position.copy(posRef.current);
                audioEngine.playWaterSplash(false);
                store.setSwimTubeId('tube-coral');
                return;
            }
            if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId.startsWith('swim-tube:')) {
                const tId = store.activePrompt.targetId.slice('swim-tube:'.length);
                const tube = liveSwimState.tubes[tId];
                if (tube) {
                    posRef.current.set(tube.x, SWIM_COVE_BOUNDS.waterSurfaceY - 0.14, tube.z);
                    livePlayer.position.copy(posRef.current);
                }
                audioEngine.playWaterSplash(false);
                store.setSwimTubeId(tId);
                return;
            }
            if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'exit-swim-tube') {
                audioEngine.playWaterSplash(false);
                store.setSwimTubeId(null);
                return;
            }
            if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'harbor-boat') {
                audioEngine.playDoorTransition();
                store.setBoatingActive(true);
                return;
            }
            if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'helicopter-pad') {
                audioEngine.playDoorTransition();
                store.setHelicopterActive(true);
                return;
            }
            if (store.activePrompt?.actionType === 'climb-tower') {
                handleTowerAction(store.activePrompt.targetId);
                return;
            }
            if (store.activePrompt?.actionType === 'talk-npc') {
                const npcIdx = Number(store.activePrompt.targetId);
                if (Number.isInteger(npcIdx) && npcIdx >= 0 && npcIdx < livePedestrians.count) {
                    startNpcInteraction(npcIdx);
                }
                return;
            }
        }
        if (store.pendingVehicleToggle !== lastVehicleTriggerRef.current) {
            lastVehicleTriggerRef.current = store.pendingVehicleToggle;
            if (store.helicopterActive) {
                exitHelicopterSafely();
                return;
            }
            if (store.boatingActive) {
                audioEngine.playDoorTransition();
                store.setBoatingActive(false);
                const nearPier = Math.hypot(liveBoatPose.x - 180, liveBoatPose.z - 655) < 42;
                posRef.current.set(nearPier ? 180 : Math.max(-420, Math.min(420, liveBoatPose.x)), nearPier ? 0.72 : 0.42, nearPier ? 648 : 520);
                livePlayer.position.copy(posRef.current);
            }
            else if (store.activeVehicleId) {
                audioEngine.playDoorTransition();
                store.exitVehicle();
            }
            else if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'harbor-boat') {
                audioEngine.playDoorTransition();
                store.setBoatingActive(true);
            }
            else if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'helicopter-pad') {
                audioEngine.playDoorTransition();
                store.setHelicopterActive(true);
            }
            else if (store.activePrompt?.actionType === 'enter-vehicle') {
                audioEngine.playDoorTransition();
                useGroceryStore.getState().stashBagsInVehicle();
                store.enterVehicle(store.activePrompt.targetId);
            }
        }
        const keys = keysRef.current;
        if (store.helicopterActive) {
            posRef.current.set(liveHelicopterPose.x, liveHelicopterPose.y + 1.2, liveHelicopterPose.z);
            yawRef.current = liveHelicopterPose.yaw;
            livePlayer.position.copy(posRef.current);
            if (!draggingRef.current && document.pointerLockElement !== gl.domElement) {
                const diff = normalizeAngleDiff(liveHelicopterPose.yaw + Math.PI, camYawRef.current);
                camYawRef.current += diff * (1 - Math.exp(-3.4 * dt));
            }
            const dist = 16.5;
            const camX = liveHelicopterPose.x + Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
            const camY = Math.max(1.8, liveHelicopterPose.y + 2.8 + Math.sin(camPitchRef.current) * dist);
            const camZ = liveHelicopterPose.z + Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
            camSmoothPos.current.lerp(tmpVec.set(camX, camY, camZ), 1 - Math.exp(-10 * dt));
            camera.position.copy(camSmoothPos.current);
            camera.lookAt(liveHelicopterPose.x + Math.sin(liveHelicopterPose.yaw) * 4.5, liveHelicopterPose.y + 1.4, liveHelicopterPose.z + Math.cos(liveHelicopterPose.yaw) * 4.5);
            if (store.activePrompt?.targetId !== 'helicopter-exit') {
                store.setActivePrompt({
                    key: 'F',
                    label: 'LAND AIR-1 HELICOPTER',
                    sublabel: 'WASD Fly · Space Climb · C Descend · F Land',
                    actionType: 'enter-vehicle',
                    targetId: 'helicopter-exit',
                });
            }
            return;
        }
        if (store.towerClimbMode === 'climbing') {
            let climbInput = store.touchClimb;
            if (keys.has('KeyW') || keys.has('ArrowUp') || keys.has('Space'))
                climbInput += 1;
            if (keys.has('KeyS') || keys.has('ArrowDown') || keys.has('KeyC'))
                climbInput -= 1;
            if (store.touchMove[1] < -0.18)
                climbInput += 1;
            if (store.touchMove[1] > 0.18)
                climbInput -= 1;
            const fast = keys.has('ShiftLeft') || keys.has('ShiftRight') || store.touchSprint;
            if (towerClimbPose.lastRung < 0)
                towerClimbPose.lastRung = nearestRungIndex(posRef.current.y);
            const step = stepTowerClimb(posRef.current.y, climbInput, fast, dt);
            const nextY = step.y;
            if (step.reachedTop) {
                posRef.current.set(SKYWATCH_TOWER_POS[0], SKYWATCH_DECK_Y, SKYWATCH_GATE_Z);
                velRef.current.set(0, 0, 0);
                yawRef.current = 0;
                groundedRef.current = true;
                speedRef.current = 0;
                livePlayer.position.copy(posRef.current);
                towerClimbPose.lastRung = -1;
                store.setTowerClimb('deck', SKYWATCH_DECK_Y);
                store.setRewardToast('SKYWATCH DECK · 140M CITY & SKY VIEW');
                return;
            }
            if (step.reachedBase) {
                posRef.current.set(SKYWATCH_TOWER_POS[0], SKYWATCH_TOWER_POS[1], SKYWATCH_TOWER_POS[2] - 11.4);
                velRef.current.set(0, 0, 0);
                groundedRef.current = true;
                speedRef.current = 0;
                livePlayer.position.copy(posRef.current);
                towerClimbPose.lastRung = -1;
                store.setTowerClimb('none', 0);
                return;
            }
            posRef.current.set(SKYWATCH_TOWER_POS[0], nextY, SKYWATCH_CLIMB_Z);
            yawRef.current = 0;
            velRef.current.set(0, step.velocity, 0);
            groundedRef.current = true;
            speedRef.current = Math.abs(step.velocity) * 0.72;
            livePlayer.position.copy(posRef.current);
            towerClimbPose.phase = ladderPhase(nextY);
            towerClimbPose.moving = step.moving;
            towerClimbPose.sprint = fast;
            const rungNow = nearestRungIndex(nextY);
            if (step.moving && rungNow !== towerClimbPose.lastRung) {
                towerClimbPose.lastRung = rungNow;
                audioEngine.playFootstep(fast, true);
            }
            const roundedAlt = Math.max(0, Math.round(nextY));
            if (roundedAlt !== store.towerAltitude) {
                store.setTowerClimb('climbing', roundedAlt);
            }
            const dist = Math.max(6.2, Math.min(14, camZoomRef.current + 1.5));
            const camX = SKYWATCH_TOWER_POS[0] + Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
            const camY = Math.max(1.4, nextY + 1.45 + Math.sin(camPitchRef.current) * dist);
            const camZ = SKYWATCH_CLIMB_Z + Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
            camSmoothPos.current.lerp(tmpVec.set(camX, camY, camZ), 1 - Math.exp(-12 * dt));
            camera.position.copy(camSmoothPos.current);
            camera.lookAt(SKYWATCH_TOWER_POS[0], nextY + 1.65, SKYWATCH_CLIMB_Z);
            if (store.activePrompt)
                store.setActivePrompt(null);
            return;
        }
        if (store.ridingFerris) {
            const ang = liveFerrisWheel.angle;
            const gx = 14 + Math.cos(ang) * 16.5;
            const gy = 20.85 + Math.sin(ang) * 16.5;
            const gz = 552;
            posRef.current.set(gx, gy, gz);
            livePlayer.position.copy(posRef.current);
            camera.position.set(gx, gy + 0.4, gz);
            camera.lookAt(gx - Math.sin(camYawRef.current) * 32, gy - Math.sin(camPitchRef.current) * 18 - 1.5, gz - Math.cos(camYawRef.current) * 32);
            if (store.activePrompt?.targetId !== 'ferris-exit') {
                store.setActivePrompt({
                    key: 'E',
                    label: 'EXIT FERRIS GONDOLA',
                    sublabel: 'Drag mouse to enjoy 360° skyline view',
                    actionType: 'ride-attraction',
                    targetId: 'ferris-exit',
                });
            }
            return;
        }
        if (store.slidingWaterSlide) {
            liveSwimState.slideProgress = Math.min(1, liveSwimState.slideProgress + dt * 0.42);
            const pose = sampleWaterSlidePose(liveSwimState.slideIdx, liveSwimState.slideProgress);
            posRef.current.set(pose.x, pose.y, pose.z);
            yawRef.current = pose.yaw;
            speedRef.current = 12;
            groundedRef.current = true;
            livePlayer.position.copy(posRef.current);
            const behindX = pose.x - Math.sin(pose.yaw) * 6.2;
            const behindZ = pose.z - Math.cos(pose.yaw) * 6.2;
            camSmoothPos.current.lerp(tmpVec.set(behindX, pose.y + 2.7, behindZ), 1 - Math.exp(-8 * dt));
            camera.position.copy(camSmoothPos.current);
            camera.lookAt(pose.x + Math.sin(pose.yaw) * 4, pose.y - 0.3, pose.z + Math.cos(pose.yaw) * 4);
            if (liveSwimState.slideProgress >= 1) {
                audioEngine.playWaterSplash(true);
                store.setSlidingWaterSlide(false);
                store.setSwimmingActive(true);
                posRef.current.set(pose.x, SWIM_COVE_BOUNDS.waterSurfaceY - 0.56, pose.z);
                livePlayer.position.copy(posRef.current);
            }
            else if (store.activePrompt?.targetId !== 'beach-water-slide-exit') {
                store.setActivePrompt({
                    key: 'E',
                    label: 'SPLASHING DOWN AQUA SLIDE!',
                    sublabel: 'Hold on — splashing straight into the swimming sea',
                    actionType: 'ride-attraction',
                    targetId: 'beach-water-slide-exit',
                });
            }
            return;
        }
        if (store.boatingActive) {
            posRef.current.set(liveBoatPose.x, 1.4, liveBoatPose.z);
            yawRef.current = liveBoatPose.yaw;
            livePlayer.position.copy(posRef.current);
            if (!draggingRef.current && document.pointerLockElement !== gl.domElement) {
                const diff = normalizeAngleDiff(liveBoatPose.yaw + Math.PI, camYawRef.current);
                camYawRef.current += diff * (1 - Math.exp(-3.4 * dt));
            }
            const dist = 12.5;
            const camX = liveBoatPose.x + Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
            const camY = Math.max(2.6, 3.2 + Math.sin(camPitchRef.current) * dist);
            const camZ = liveBoatPose.z + Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
            camSmoothPos.current.lerp(tmpVec.set(camX, camY, camZ), 1 - Math.exp(-10 * dt));
            camera.position.copy(camSmoothPos.current);
            camera.lookAt(liveBoatPose.x + Math.sin(liveBoatPose.yaw) * 4, 1.6, liveBoatPose.z + Math.cos(liveBoatPose.yaw) * 4);
            if (store.activePrompt?.targetId !== 'boat-exit') {
                store.setActivePrompt({
                    key: 'F',
                    label: 'DOCK / EXIT HARBOR SPEEDBOAT',
                    sublabel: 'WASD Steer · Shift Turbo · F Return to Pier',
                    actionType: 'enter-vehicle',
                    targetId: 'boat-exit',
                });
            }
            return;
        }
        if (store.activeVehicleId && activeV) {
            const hasLive = liveActiveVehicle.activeId === store.activeVehicleId;
            const vx = hasLive ? liveActiveVehicle.position.x : activeV.position[0];
            const vy = hasLive ? liveActiveVehicle.position.y : activeV.position[1];
            const vz = hasLive ? liveActiveVehicle.position.z : activeV.position[2];
            const vyaw = hasLive ? liveActiveVehicle.yaw : activeV.yaw;
            const vspeed = hasLive ? liveActiveVehicle.speed : activeV.speed;
            posRef.current.set(vx, vy, vz);
            yawRef.current = vyaw;
            speedRef.current = Math.abs(vspeed);
            livePlayer.position.copy(posRef.current);
            livePlayer.velocity.set(Math.sin(vyaw) * vspeed, 0, Math.cos(vyaw) * vspeed);
            livePlayer.inVehicle = true;
            if (!draggingRef.current && document.pointerLockElement !== gl.domElement) {
                const diff = normalizeAngleDiff(vyaw + Math.PI, camYawRef.current);
                camYawRef.current += diff * (1 - Math.exp(-3.6 * dt));
            }
            const targetFov = store.reducedCameraMotion ? 60 : 60 + Math.min(9.5, Math.abs(vspeed) * 0.22);
            if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - targetFov) > 0.05) {
                camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-6 * dt));
                camera.updateProjectionMatrix();
            }
            const lookAhead = store.reducedCameraMotion ? 0.5 : Math.min(2.2, Math.abs(vspeed) * 0.055);
            vehicleLook.set(vx + Math.sin(vyaw) * lookAhead, vy + 1.45, vz + Math.cos(vyaw) * lookAhead);
            camLookSmooth.current.lerp(vehicleLook, 1 - Math.exp(-18 * dt));
            const dist = Math.max(5.8, Math.min(12.5, camZoomRef.current + 2.0));
            const desiredX = camLookSmooth.current.x + Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
            const desiredY = camLookSmooth.current.y + Math.sin(camPitchRef.current) * dist + 0.95;
            const desiredZ = camLookSmooth.current.z + Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
            const [cx, cy, cz] = clampCameraSpringArm(vx, vy + 1.5, vz, desiredX, desiredY, desiredZ);
            camSmoothPos.current.lerp(tmpVec.set(cx, cy, cz), 1 - Math.exp(-16 * dt));
            camera.position.copy(camSmoothPos.current);
            camera.lookAt(camLookSmooth.current);
        }
        else {
            if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - 60) > 0.05) {
                camera.fov += (60 - camera.fov) * (1 - Math.exp(-8 * dt));
                camera.updateProjectionMatrix();
            }
            let moveX = 0;
            let moveZ = 0;
            const groceryBlocked = useGroceryStore.getState().panelOpen || Boolean(useGroceryStore.getState().infoFor);
            if (!store.isPaused && !store.isMapOpen && !store.websiteOverlay && !groceryBlocked) {
                if (keys.has('KeyW') || keys.has('ArrowUp'))
                    moveZ -= 1;
                if (keys.has('KeyS') || keys.has('ArrowDown'))
                    moveZ += 1;
                if (keys.has('KeyA') || keys.has('ArrowLeft'))
                    moveX -= 1;
                if (keys.has('KeyD') || keys.has('ArrowRight'))
                    moveX += 1;
                if (Math.abs(store.touchMove[0]) > 0.08 || Math.abs(store.touchMove[1]) > 0.08) {
                    moveX += store.touchMove[0];
                    moveZ += store.touchMove[1];
                }
            }
            const isAerial = store.cameraPerspective === 'aerial' || store.cameraPerspective === 'cinematic';
            if (isAerial) {
                if (store.cameraPerspective === 'cinematic') {
                    camYawRef.current += dt * 0.14;
                }
                const panSpeed = 68;
                aerialForward.set(-Math.sin(camYawRef.current), 0, -Math.cos(camYawRef.current));
                aerialRight.set(Math.cos(camYawRef.current), 0, -Math.sin(camYawRef.current));
                aerialTarget.current.addScaledVector(aerialForward, -moveZ * panSpeed * dt);
                aerialTarget.current.addScaledVector(aerialRight, moveX * panSpeed * dt);
                aerialTarget.current.x = Math.max(-550, Math.min(550, aerialTarget.current.x));
                aerialTarget.current.z = Math.max(-550, Math.min(780, aerialTarget.current.z));
                const isCinematic = store.cameraPerspective === 'cinematic';
                const r = isCinematic ? 150 : Math.max(85, camZoomRef.current * 24);
                const phi = isCinematic ? Math.max(0.42, Math.min(0.85, camPitchRef.current + 0.32)) : Math.max(0.18, Math.min(0.65, camPitchRef.current * 0.6 + 0.18));
                const camX = aerialTarget.current.x + Math.sin(camYawRef.current) * Math.sin(phi) * r;
                let camY = aerialTarget.current.y + Math.cos(phi) * r;
                const camZ = aerialTarget.current.z + Math.cos(camYawRef.current) * Math.sin(phi) * r;
                const nearbyTowers = queryNearbyColliders(aerialTarget.current.x, aerialTarget.current.z, r + 42);
                let skylinePeak = 0;
                for (const b of nearbyTowers) {
                    if (b.blocksCamera === false)
                        continue;
                    skylinePeak = Math.max(skylinePeak, b.maxY);
                }
                camY = Math.max(camY, skylinePeak > 0 ? skylinePeak + 34 : 95, isCinematic ? 160 : 185);
                const [safeX, safeY, safeZ] = clampCameraSpringArm(aerialTarget.current.x, camY, aerialTarget.current.z, camX, camY, camZ);
                camSmoothPos.current.lerp(tmpVec.set(safeX, Math.max(camY, safeY), safeZ), 1 - Math.exp(-10 * dt));
                camera.position.copy(camSmoothPos.current);
                camera.lookAt(aerialTarget.current.x, Math.max(4, aerialTarget.current.y), aerialTarget.current.z);
            }
            else {
                const forwardX = -Math.sin(camYawRef.current);
                const forwardZ = -Math.cos(camYawRef.current);
                const rightX = Math.cos(camYawRef.current);
                const rightZ = -Math.sin(camYawRef.current);
                let dirX = rightX * moveX - forwardX * moveZ;
                let dirZ = rightZ * moveX - forwardZ * moveZ;
                const dirLen = Math.hypot(dirX, dirZ);
                if (dirLen > 0.01) {
                    dirX /= dirLen;
                    dirZ /= dirLen;
                }
                const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight') || store.touchSprint;
                const movingInput = Math.hypot(moveX, moveZ);
                if (expressRideRef.current) {
                    const rideState = expressStateAt(state.clock.elapsedTime);
                    const car = carCentreAt(rideState.s);
                    const side = useTrainJourney.getState().seat === 'right' ? 1 : -1;
                    posRef.current.set(car.x - car.headingX * 3.7 - car.headingZ * side * .68, car.y, car.z - car.headingZ * 3.7 + car.headingX * side * .68);
                    livePlayer.position.copy(posRef.current);
                    livePlayer.velocity.set(0,0,0);
                    velRef.current.set(0, 0, 0);
                    speedRef.current = 0;
                    groundedRef.current = true;
                    yawRef.current = car.yaw;
                }
                if (seatedSeatRef.current) {
                    if (movingInput > 0.25 || keys.has('Space') || store.touchJump) {
                        standUpFromSeat();
                    }
                    else {
                        const seat = seatedSeatRef.current;
                        posRef.current.set(seat.x, seat.y, seat.z);
                        velRef.current.set(0, 0, 0);
                        speedRef.current = 0;
                        groundedRef.current = true;
                        if (store.cameraPerspective === 'first-person') {
                            yawRef.current = camYawRef.current + Math.PI;
                        }
                        else {
                            yawRef.current = seat.yaw;
                        }
                    }
                }
                if (!seatedSeatRef.current && !expressRideRef.current) {
                    if (sprinting && dirLen > 0.01 && store.isCrouching) {
                        store.setCrouching(false);
                    }
                    const crouchingNow = useGameStore.getState().isCrouching;
                    const ridingTube = Boolean(store.swimTubeId);
                    const swimmingNow = store.swimmingActive;
                    const surfingNow = swimmingNow && store.surfingActive;
                    const targetSpeed = dirLen > 0.01
                        ? ridingTube
                            ? sprinting
                                ? 9.6
                                : 6.4
                            : swimmingNow
                                ? surfingNow
                                    ? (sprinting ? 8.4 : 5.6)
                                    : sprinting
                                        ? 5.6
                                        : 3.6
                                : sprinting
                                    ? 9.4
                                    : crouchingNow
                                        ? 2.6
                                        : 4.5
                        : 0;
                    const targetVx = dirX * targetSpeed;
                    const targetVz = dirZ * targetSpeed;
                    const accel = dirLen > 0.01 ? 11.0 : 14.0;
                    velRef.current.x += (targetVx - velRef.current.x) * Math.min(1, dt * accel);
                    velRef.current.z += (targetVz - velRef.current.z) * Math.min(1, dt * accel);
                    if ((keys.has('Space') || store.touchJump) && groundedRef.current && !store.isPaused && !store.isMapOpen) {
                        if (store.touchJump) {
                            store.setTouchJump(false);
                        }
                        if (swimmingNow || ridingTube) {
                            velRef.current.y = 3.2;
                            audioEngine.playWaterSplash(false);
                        }
                        else {
                            velRef.current.y = 6.6;
                        }
                        groundedRef.current = false;
                    }
                    velRef.current.y -= (swimmingNow || ridingTube ? 9.5 : 18.5) * dt;
                    const nextX = posRef.current.x + velRef.current.x * dt;
                    const nextZ = posRef.current.z + velRef.current.z * dt;
                    let resolvedX = nextX;
                    let resolvedZ = nextZ;
                    let nextY = posRef.current.y + velRef.current.y * dt;
                    if (store.towerClimbMode === 'deck') {
                        [resolvedX, resolvedZ] = clampTowerDeckPos(nextX, nextZ);
                        if (nextY <= SKYWATCH_DECK_Y) {
                            nextY = SKYWATCH_DECK_Y;
                            velRef.current.y = 0;
                            groundedRef.current = true;
                        }
                        else {
                            groundedRef.current = false;
                        }
                    }
                    else {
                        const [wallX, wallZ] = resolveWorldMovement(nextX, nextZ, PLAYER_RADIUS, posRef.current.y, true);
                        const [sepX, sepZ] = separateFromDynamicObstacles(wallX, wallZ, posRef.current.y, store.vehicles);
                        [resolvedX, resolvedZ] =
                            sepX === wallX && sepZ === wallZ
                                ? [wallX, wallZ]
                                : resolveWorldMovement(sepX, sepZ, PLAYER_RADIUS, posRef.current.y, true);
                        const inSeaZone = isInOceanSwimZone(resolvedX, resolvedZ, posRef.current.y);
                        if (store.swimTubeId) {
                            [resolvedX, resolvedZ] = clampOceanSwimPos(resolvedX, resolvedZ);
                            const waveBob = Math.sin(state.clock.elapsedTime * 2.2) * 0.045;
                            const floatY = SWIM_COVE_BOUNDS.waterSurfaceY - 0.14 + waveBob;
                            if (nextY <= floatY) {
                                nextY = floatY;
                                velRef.current.y = 0;
                                groundedRef.current = true;
                            }
                        }
                        else if (inSeaZone) {
                            if (!store.swimmingActive) {
                                store.setSwimmingActive(true);
                                audioEngine.playWaterSplash(false);
                            }
                            [resolvedX, resolvedZ] = clampOceanSwimPos(resolvedX, resolvedZ);
                            const swimY = store.surfingActive
                                ? SWIM_COVE_BOUNDS.waterSurfaceY + Math.sin(state.clock.elapsedTime * 1.6) * 0.05
                                : SWIM_COVE_BOUNDS.waterSurfaceY - 0.56 + Math.sin(state.clock.elapsedTime * 2.5) * 0.035;
                            if (nextY <= swimY) {
                                nextY = swimY;
                                velRef.current.y = 0;
                                groundedRef.current = true;
                            }
                        }
                        else {
                            if (store.swimmingActive) {
                                store.setSwimmingActive(false);
                            }
                            const groundY = getSurfaceHeight(resolvedX, resolvedZ, posRef.current.y);
                            if (nextY <= groundY) {
                                nextY = groundY;
                                velRef.current.y = 0;
                                groundedRef.current = true;
                            }
                            else if (nextY > groundY + 0.25) {
                                groundedRef.current = false;
                            }
                        }
                    }
                    if (Number.isFinite(resolvedX) && Number.isFinite(nextY) && Number.isFinite(resolvedZ)) {
                        posRef.current.set(resolvedX, nextY, resolvedZ);
                    }
                    livePlayer.position.copy(posRef.current);
                    livePlayer.velocity.copy(velRef.current);
                    livePlayer.grounded = groundedRef.current;
                    livePlayer.inVehicle = false;
                    const horizSpeed = Math.hypot(velRef.current.x, velRef.current.z);
                    speedRef.current = horizSpeed;
                    if (store.swimTubeId && liveSwimState.tubes[store.swimTubeId]) {
                        liveSwimState.tubes[store.swimTubeId].x = resolvedX;
                        liveSwimState.tubes[store.swimTubeId].z = resolvedZ;
                        liveSwimState.tubes[store.swimTubeId].yaw = yawRef.current;
                        liveSwimState.tubes[store.swimTubeId].speed = horizSpeed;
                    }
                    if (store.cameraPerspective === 'first-person') {
                        yawRef.current = camYawRef.current + Math.PI;
                    }
                    else if (horizSpeed > 0.45) {
                        const moveYaw = Math.atan2(velRef.current.x, velRef.current.z);
                        yawRef.current += normalizeAngleDiff(moveYaw, yawRef.current) * Math.min(1, dt * 11);
                    }
                    if (horizSpeed > 0.8 && groundedRef.current && !store.swimmingActive && !store.swimTubeId) {
                        audioEngine.playFootstep(sprinting, false);
                    }
                }
                if (expressRideRef.current) {
                    const j = useTrainJourney.getState();
                    const st = expressStateAt(state.clock.elapsedTime);
                    const f = frameAt(EXPRESS.track.pts, st.s);
                    const shot = journeyCamera(f, state.clock.elapsedTime, st.stopped, j.view, j.seat, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
                    const mode = j.view + j.seat;
                    const snap = expressLastView.current !== mode || j.view === 'window';
                    expressLastView.current = mode;
                    tmpVec.set(...shot.position); tmpLook.set(...shot.look);
                    if (snap) { camSmoothPos.current.copy(tmpVec); camLookSmooth.current.copy(tmpLook); }
                    else { const alpha = 1 - Math.exp(-6 * dt); camSmoothPos.current.lerp(tmpVec, alpha); camLookSmooth.current.lerp(tmpLook, alpha); }
                    camera.position.copy(camSmoothPos.current); camera.lookAt(camLookSmooth.current);
                } else if (store.cameraPerspective === 'first-person') {
                    const eyeOffset = seatedSeatRef.current ? 1.28 : store.isCrouching ? 1.22 : 1.66;
                    camera.position.set(posRef.current.x, posRef.current.y + eyeOffset, posRef.current.z);
                    const lookDist = 10;
                    camera.lookAt(posRef.current.x - Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * lookDist, posRef.current.y + eyeOffset - Math.sin(camPitchRef.current) * lookDist, posRef.current.z - Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * lookDist);
                }
                else {
                    const shoulderY = posRef.current.y + (seatedSeatRef.current || store.isCrouching ? 1.12 : 1.48);
                    const dist = Math.max(2.6, Math.min(12, camZoomRef.current));
                    const rawCamX = posRef.current.x + Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
                    const rawCamY = shoulderY + Math.sin(camPitchRef.current) * dist + 0.35;
                    const rawCamZ = posRef.current.z + Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
                    const [cx, cy, cz] = store.towerClimbMode === 'deck'
                        ? [rawCamX, Math.max(SKYWATCH_DECK_Y + 0.85, rawCamY), rawCamZ]
                        : clampCameraSpringArm(posRef.current.x, shoulderY, posRef.current.z, rawCamX, rawCamY, rawCamZ);
                    const handoff = introHandoffRef.current > 0;
                    camSmoothPos.current.lerp(tmpVec.set(cx, cy, cz), handoff ? Math.min(1, dt * 2.2) : 1 - Math.exp(-20 * dt));
                    camera.position.copy(camSmoothPos.current);
                    tmpLook.set(posRef.current.x, shoulderY + 0.85, posRef.current.z);
                    if (handoff) {
                        camLookSmooth.current.lerp(tmpLook, 1 - Math.exp(-2.2 * dt));
                        camera.lookAt(camLookSmooth.current);
                    }
                    else {
                        camera.lookAt(tmpLook);
                    }
                }
            }
        }
        if (!store.activeVehicleId) {
            promptScanTimerRef.current += dt;
            if (promptScanTimerRef.current >= 0.1 || store.activeNpcDialogue !== null) {
                promptScanTimerRef.current = 0;
                let promptFound = null;
                let bestDist = Infinity;
                const px = posRef.current.x;
                const pz = posRef.current.z;
                if (seatedSeatRef.current) {
                    promptFound = {
                        key: 'E',
                        label: 'STAND UP',
                        sublabel: `${seatedSeatRef.current.label} · Press E or WASD`,
                        actionType: 'stand-up' as const,
                        targetId: seatedSeatRef.current.id,
                    };
                }
                else if (store.towerClimbMode === 'deck') {
                    const dGate = Math.hypot(px - SKYWATCH_TOWER_POS[0], pz - SKYWATCH_GATE_Z);
                    const dSpireCenter = Math.hypot(px - SKYWATCH_TOWER_POS[0], pz - SKYWATCH_TOWER_POS[2]);
                    if (dGate < 3.8) {
                        promptFound = {
                            key: 'E',
                            label: 'CLIMB DOWN LADDER',
                            sublabel: 'Descend 140m to Bayview Waterfront Plaza',
                            actionType: 'climb-tower' as const,
                            targetId: 'tower-ladder-down',
                        };
                    }
                    else if (dSpireCenter < 3.6) {
                        promptFound = {
                            key: 'E',
                            label: '360° SKYLINE PHOTO VIEW',
                            sublabel: 'Toggle clean HUD postcard view (or press P)',
                            actionType: 'climb-tower' as const,
                            targetId: 'tower-photo',
                        };
                    }
                }
                else {
                    for (const dest of BUILDING_DESTINATIONS) {
                        const ex = dest.position[0] + dest.entranceOffset[0];
                        const ez = dest.position[2] + dest.entranceOffset[1];
                        const d = Math.hypot(px - ex, pz - ez);
                        if (d < 7.8 && d < bestDist) {
                            bestDist = d;
                            promptFound = {
                                key: 'E',
                                label: `ENTER ${dest.signText}`,
                                sublabel: dest.category,
                                actionType: 'enter-building' as const,
                                targetId: dest.id,
                            };
                        }
                    }
                    for (const place of ALL_CITY_PLACES) {
                        if (place.source === 'landmark')
                            continue;
                        const d = distanceToFacilityEntrance(px, pz, place);
                        const maxDist = place.source === 'civic' ? 5.2 : 4.8;
                        if (d < maxDist && d < bestDist) {
                            bestDist = d;
                            const runtimeStatus = getVenueRuntimeStatus(place, store.timeOfDay);
                            const statusTag = runtimeStatus.state === 'outage'
                                ? ' [MAINTENANCE]'
                                : runtimeStatus.state === 'closed'
                                    ? ' [CLOSED]'
                                    : '';
                            const statusNote = runtimeStatus.state !== 'open' ? ` · ${runtimeStatus.reason}` : '';
                            if (canEnterPlaceInterior(place)) {
                                promptFound = {
                                    key: 'E',
                                    label: `ENTER ${place.name.toUpperCase()}${statusTag}`,
                                    sublabel: `${place.subTypeLabel} · ${place.categoryLabel}${statusNote}`,
                                    actionType: 'enter-building' as const,
                                    targetId: place.id,
                                };
                            }
                            else if (isRestrictedSite(place)) {
                                promptFound = {
                                    key: 'E',
                                    label: `STAFF GATE · ${place.name.toUpperCase()}${statusTag}`,
                                    sublabel: `Restricted municipal site · staff & contractors only${statusNote}`,
                                    actionType: 'inspect-place' as const,
                                    targetId: place.id,
                                };
                            }
                            else {
                                const actions = getPlaceActions(place);
                                const shopType = shopForSubType(place.subType);
                                const actionLabel = shopType && !actions.includes('services') && !actions.includes('bank-services')
                                    ? `${shopType === 'restaurant' || shopType === 'cafe' || shopType === 'bakery' || shopType === 'juice' ? 'ORDER' : 'SHOP'} · ${place.name.toUpperCase()}${statusTag}`
                                    : actions.includes('bank-services')
                                        ? `ATM & BANK · ${place.name.toUpperCase()}${statusTag}`
                                        : actions.includes('services')
                                            ? `SERVICES · ${place.name.toUpperCase()}${statusTag}`
                                            : actions.includes('recreation')
                                                ? `ACTIVITY · ${place.name.toUpperCase()}${statusTag}`
                                                : `INSPECT ${place.name.toUpperCase()}${statusTag}`;
                                promptFound = {
                                    key: 'E',
                                    label: actionLabel,
                                    sublabel: `${place.subTypeLabel} · ${place.categoryLabel}${statusNote}`,
                                    actionType: 'inspect-place' as const,
                                    targetId: place.id,
                                };
                            }
                        }
                    }
                    const carryBagsNow = useGroceryStore.getState().playerCarryBags;
                    for (const id in store.vehicles) {
                        const v = store.vehicles[id];
                        const d = Math.hypot(px - v.position[0], pz - v.position[2]);
                        if (d < 4.8 && carryBagsNow > 0 && d < bestDist) {
                            bestDist = d;
                            promptFound = {
                                key: 'E',
                                label: `LOAD ${carryBagsNow} GROCERY BAG(S) INTO TRUNK`,
                                sublabel: `${v.name.toUpperCase()} · Press E to stash bags · Press F to drive`,
                                actionType: 'stash-bags' as const,
                                targetId: v.id,
                            };
                        }
                        else if (d < 6.6 && d < bestDist) {
                            bestDist = d;
                            promptFound = {
                                key: 'F',
                                label: `DRIVE ${v.name.toUpperCase()}`,
                                sublabel: `${v.vehicleClass.toUpperCase()} · Press F to enter`,
                                actionType: 'enter-vehicle' as const,
                                targetId: v.id,
                            };
                        }
                    }
                    const dFerris = Math.hypot(px - 14, pz - 536);
                    if (dFerris < 5.2 && dFerris < bestDist) {
                        bestDist = dFerris;
                        promptFound = {
                            key: 'E',
                            label: 'RIDE BAYVIEW FERRIS WHEEL',
                            sublabel: 'Scenic oceanfront skyline observation cabin',
                            actionType: 'ride-attraction' as const,
                            targetId: 'ferris-wheel',
                        };
                    }
                    const dSlide = Math.hypot(px - SLIDE_ENTRY_POS[0], pz - SLIDE_ENTRY_POS[1]);
                    if (dSlide < 6.8 && dSlide < bestDist) {
                        bestDist = dSlide;
                        promptFound = {
                            key: 'E',
                            label: 'RIDE BAYVIEW WATER SLIDE',
                            sublabel: 'Splash straight down the beach slide into the sea!',
                            actionType: 'ride-attraction' as const,
                            targetId: 'beach-water-slide',
                        };
                    }
                    const dTubeStand = Math.hypot(px - TUBE_RACK_POS[0], pz - TUBE_RACK_POS[1]);
                    if (dTubeStand < 5.5 && dTubeStand < bestDist && !store.swimTubeId) {
                        bestDist = dTubeStand;
                        promptFound = {
                            key: 'E',
                            label: 'GRAB SWIM TUBE & ENTER SEA',
                            sublabel: 'Float across Bayview Ocean with inflatable tubes',
                            actionType: 'ride-attraction' as const,
                            targetId: 'grab-swim-tube',
                        };
                    }
                    if (store.swimTubeId) {
                        bestDist = 0;
                        promptFound = {
                            key: 'E',
                            label: 'HOP OFF SWIM TUBE (SWIM FREE)',
                            sublabel: 'WASD Paddle · Shift Kick Fast · Space Splash · E Dismount',
                            actionType: 'ride-attraction' as const,
                            targetId: 'exit-swim-tube',
                        };
                    }
                    else {
                        const nearTube = findNearestSwimTube(px, pz, 4.4);
                        if (nearTube) {
                            bestDist = 0.5;
                            promptFound = {
                                key: 'E',
                                label: `RIDE ${nearTube.label.toUpperCase()}`,
                                sublabel: 'Floating Ocean Swim Tube · Press E to float & paddle',
                                actionType: 'ride-attraction' as const,
                                targetId: `swim-tube:${nearTube.id}`,
                            };
                        }
                    }
                    const dBoat = Math.min(Math.hypot(px - liveBoatPose.x, pz - liveBoatPose.z), Math.hypot(px - 180, pz - 650));
                    if (dBoat < 9.5 && dBoat < bestDist) {
                        bestDist = dBoat;
                        promptFound = {
                            key: 'F',
                            label: 'BOARD BAYVIEW CRUISER',
                            sublabel: 'Oceanfront Harbor Speedboat · WASD + Shift Turbo',
                            actionType: 'ride-attraction' as const,
                            targetId: 'harbor-boat',
                        };
                    }
                    const dHeli = Math.abs(liveHelicopterPose.y - posRef.current.y) < 12
                        ? Math.hypot(px - liveHelicopterPose.x, pz - liveHelicopterPose.z)
                        : Math.hypot(px - HARBOR_HELIPAD_POS[0], pz - HARBOR_HELIPAD_POS[2]);
                    if (dHeli < 10.5 && dHeli < bestDist) {
                        bestDist = dHeli;
                        promptFound = {
                            key: 'F',
                            label: 'FLY AIR-1 HELICOPTER',
                            sublabel: 'Bayview Heliport · WASD Fly · Space Climb · C Descend',
                            actionType: 'ride-attraction' as const,
                            targetId: 'helicopter-pad',
                        };
                    }
                    if (posRef.current.y < 3.5) {
                        const dLadder = Math.hypot(px - SKYWATCH_TOWER_POS[0], pz - SKYWATCH_CLIMB_Z);
                        const dTowerBase = Math.hypot(px - SKYWATCH_TOWER_POS[0], pz - SKYWATCH_TOWER_POS[2]);
                        const towerDist = Math.min(dLadder, Math.max(0, dTowerBase - 6.0));
                        if ((dLadder < 5.5 || dTowerBase < 10.6) && towerDist < bestDist) {
                            bestDist = towerDist;
                            promptFound = {
                                key: 'E',
                                label: 'CLIMB SKYWATCH TOWER',
                                sublabel: '140m Ladder · 360° City & Sky Overlook',
                                actionType: 'climb-tower' as const,
                                targetId: 'tower-ladder-up',
                            };
                        }
                    }
                    const nearSeat = findNearestSeat(px, pz, outdoorSeats, 2.2);
                    if (nearSeat) {
                        const dSeat = Math.hypot(px - nearSeat.x, pz - nearSeat.z);
                        if (dSeat < bestDist || dSeat < 1.95) {
                            bestDist = dSeat;
                            promptFound = {
                                key: 'E',
                                label: `SIT · ${nearSeat.label}`,
                                sublabel: 'Press E to sit · C to crouch',
                                actionType: 'sit-seat' as const,
                                targetId: nearSeat.id,
                            };
                        }
                    }
                    if (store.activeNpcDialogue) {
                        const idx = store.activeNpcDialogue.npcIndex;
                        const nx = livePedestrians.x[idx];
                        const nz = livePedestrians.z[idx];
                        const outOfRange = idx < 0 ||
                            idx >= livePedestrians.count ||
                            !Number.isFinite(nx) ||
                            !Number.isFinite(nz) ||
                            livePedestrians.knockTimer[idx] > 0 ||
                            Math.hypot(px - nx, pz - nz) > 5.5;
                        if (outOfRange) {
                            closeNpcInteraction(false);
                        }
                        else {
                            promptFound = null;
                        }
                    }
                    else {
                        let bestNpc = -1;
                        let bestNpcDist = 4.2;
                        for (let i = 0; i < livePedestrians.count; i++) {
                            if (livePedestrians.knockTimer[i] > 0 || livePedestrians.hidden[i] === 1)
                                continue;
                            const d = Math.hypot(px - livePedestrians.x[i], pz - livePedestrians.z[i]);
                            if (d < bestNpcDist) {
                                bestNpcDist = d;
                                bestNpc = i;
                            }
                        }
                        if (bestNpc >= 0 &&
                            (!promptFound ||
                                bestNpcDist < bestDist ||
                                (promptFound.actionType === 'enter-building' && bestDist > 3.2))) {
                            const persona = personaFor(bestNpc);
                            promptFound = {
                                key: 'E',
                                label: `TALK · ${persona.name.toUpperCase()}`,
                                sublabel: bestNpc === RESIDENT_INDEX
                                    ? 'PLAZA BARISTA · Press E to interact'
                                    : `${persona.role.toUpperCase()} · Press E to interact`,
                                actionType: 'talk-npc' as const,
                                targetId: String(bestNpc),
                            };
                        }
                    }
                }
                void lastPromptFoundRef;
                if (!expressPromptActiveRef.current && (promptFound?.targetId !== store.activePrompt?.targetId ||
                    promptFound?.actionType !== store.activePrompt?.actionType)) {
                    store.setActivePrompt(promptFound);
                }
            }
        }
        else {
            promptScanTimerRef.current += dt;
            if (promptScanTimerRef.current >= 0.1) {
                promptScanTimerRef.current = 0;
                const veh = store.vehicles[store.activeVehicleId];
                let vehPrompt = null;
                if (veh) {
                    const vx = veh.position[0];
                    const vz = veh.position[2];
                    let bestDist = Infinity;
                    for (const place of ALL_CITY_PLACES) {
                        if (place.source === 'landmark')
                            continue;
                        const st = place.subType;
                        const isDriveUpService = st === 'petrol-pump' ||
                            st === 'ev-charging' ||
                            st === 'car-wash' ||
                            st === 'car-service' ||
                            st === 'garage' ||
                            st === 'fast-food';
                        if (!isDriveUpService)
                            continue;
                        const dCenter = Math.hypot(vx - place.position[0], vz - place.position[2]);
                        const dEnt = distanceToFacilityEntrance(vx, vz, place);
                        const reach = Math.max(place.size[0], place.size[2]) * 0.56 + 4.5;
                        const d = Math.min(dCenter, dEnt);
                        if (dCenter < reach || dEnt < 7.5) {
                            if (d < bestDist) {
                                bestDist = d;
                                const actionVerb = st === 'car-wash'
                                    ? 'DRIVE-THRU CAR WASH'
                                    : st === 'ev-charging'
                                        ? 'FAST EV CHARGE'
                                        : st === 'car-service' || st === 'garage'
                                            ? 'AUTO REPAIR BAY'
                                            : st === 'fast-food'
                                                ? 'DRIVE-THRU ORDER'
                                                : 'REFUEL VEHICLE';
                                vehPrompt = {
                                    key: 'E',
                                    label: `${actionVerb} · ${place.name.toUpperCase()}`,
                                    sublabel: `Press E in vehicle · Or F to exit & enter ${place.subType === 'petrol-pump' ? 'Mini-Mart' : 'Building'}`,
                                    actionType: 'inspect-place' as const,
                                    targetId: place.id,
                                };
                            }
                        }
                    }
                }
                if (vehPrompt?.targetId !== store.activePrompt?.targetId ||
                    vehPrompt?.actionType !== store.activePrompt?.actionType) {
                    store.setActivePrompt(vehPrompt);
                }
            }
        }
        expressClockRef.current = state.clock.elapsedTime;
        if (import.meta.env.DEV) (window as unknown as { __trainQaClock?: number }).__trainQaClock = state.clock.elapsedTime;
        {
            const trainNow = expressStateAt(state.clock.elapsedTime);
            let expressPrompt: ActivePrompt | null = null;
            if (expressRideRef.current) {
                const ride = expressRideRef.current;
                expressUiTick.current += dt;
                if (expressUiTick.current > .2) { expressUiTick.current = 0; const j = useTrainJourney.getState(); j.update(journeyStatus(EXPRESS.schedule, trainNow, state.clock.elapsedTime, j.destination)); }
                if (trainNow.doorsOpen && trainNow.atStation !== null) {
                    const stop = EXPRESS_PLATFORMS.find((p) => p.stationIndex === trainNow.atStation && p.side === ride.platform.side);
                    expressPrompt = { key: 'E', label: 'Exit Train', sublabel: `Express · ${stop?.name ?? ''} · V camera`, actionType: 'exit-express', targetId: `express-${trainNow.atStation}-${ride.platform.side}` };
                }
            }
            else if (!store.activeInteriorId && !store.activeVehicleId && !seatedSeatRef.current) {
                const opp = boardingOpportunity(EXPRESS_PLATFORMS, trainNow, posRef.current.x, posRef.current.z);
                if (opp) {
                    expressPrompt = { key: 'E', label: 'Board Train', sublabel: `Express · ${opp.platform.name}`, actionType: 'board-express', targetId: `express-${opp.stationIndex}-${opp.platform.side}` };
                }
            }
            expressPromptActiveRef.current = expressPrompt !== null;
            if (expressPrompt) {
                if (store.activePrompt?.targetId !== expressPrompt.targetId || store.activePrompt?.actionType !== expressPrompt.actionType) {
                    store.setActivePrompt(expressPrompt);
                }
            }
            else if (store.activePrompt?.actionType === 'board-express' || store.activePrompt?.actionType === 'exit-express') {
                store.setActivePrompt(null);
            }
        }
        storeSyncRef.current += dt;
        if (storeSyncRef.current > 0.1) {
            storeSyncRef.current = 0;
            const district = getDistrictAt(posRef.current.x, posRef.current.z);
            const street = getStreetLabelAt(posRef.current.x, posRef.current.z);
            store.setPlayerPose([posRef.current.x, posRef.current.y, posRef.current.z], yawRef.current, speedRef.current, groundedRef.current, district, street);
            store.setCameraAngles(camYawRef.current, camPitchRef.current, camZoomRef.current);
        }
        gpsTimerRef.current += dt;
        if (gpsTimerRef.current > 0.45 && store.gpsDestinationId) {
            gpsTimerRef.current = 0;
            const targetPlace = getCityPlaceById(store.gpsDestinationId);
            if (targetPlace) {
                const route = computeCityRoute(posRef.current.x, posRef.current.z, placeToRouteTarget(targetPlace), Boolean(store.activeVehicleId));
                if (route.distanceMeters <= 12) {
                    store.setGpsDestination(null);
                }
                else {
                    store.setGpsRoute(route.points, route.distanceMeters, route.etaSeconds);
                }
            }
        }
    });
    const ridingFerris = useGameStore((s) => s.ridingFerris);
    const boatingActive = useGameStore((s) => s.boatingActive);
    const helicopterActive = useGameStore((s) => s.helicopterActive);
    const showAvatar = !introPlaying &&
        !activeInteriorId &&
        !activeVehicleId &&
        !ridingFerris &&
        !boatingActive &&
        !helicopterActive &&
        cameraPerspective !== 'first-person';
    return (<PlayerAvatar visible={showAvatar} speedRef={speedRef} groundedRef={groundedRef} yawRef={yawRef} posRef={posRef} crouching={isCrouching} seated={seatedPose.seated} seatHeight={seatedPose.seatHeight}/>);
}

