import { GYM_EQUIPMENT, GYM_WORKOUT_TEXT, equipmentFacing, equipmentStationId } from '../economy/gymWorkouts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { getCityPlaceById } from '../config/cityPlaces';
import { canEnterPlaceInterior, getPlaceActions } from '../config/placeActions';
import { getShopProducts, shopForSubType, type ProductAisle } from '../economy/shopStock';
import { useGameStore, type HologramMode, type InteriorOverlayPayload } from '../store/useGameStore';
import { useGroceryStore } from '../store/useGroceryStore';
import { useServicesStore } from '../store/useServicesStore';
import { getGrocerySim, getMuseumExhibits, getMuseumSim, joinPlayerGroceryQueue, resolveMuseumTheme } from '../cityLife/worldSimulation';
import { audioEngine } from '../audio/AudioEngine';
import { clampDelta } from '../utils/frameDelta';
import { findNearestSeat, getBuildingSeats, type SeatSpot } from '../utils/seating';
import { PlayerAvatar } from '../player/PlayerAvatar';
import { SignBoard } from '../world/SignBoard';
import { InteriorSpeechBubbles } from '../social/SpeechBubbles';
import { clearIndoorSpeech } from '../social/indoorSpeech';
import { PersonalHQInterior, type InteriorStation } from './PersonalHQInterior';
import { SpecializedInteriors } from './SpecializedInteriors';
import { SIGNATURE_LANDMARK_IDS, type LandmarkFloor } from './landmarks/landmarkPrograms';
import { SignatureLandmarkInterior } from './landmarks/SignatureLandmarkInterior';
import { getSignatureLandmarkStations } from './landmarks/signatureStations';
import { SocialHubInterior } from './socialhub/SocialHubInterior';
import { getSocialHubStations } from './socialhub/socialHubStations';
import type { SocialHubFloor } from './socialhub/socialHubConfig';
import { FacilityInteriorScene } from './FacilityInteriors';
import { MeridianInterior } from './MeridianInterior';
import { buildMeridianStations } from '../rental/meridianStations';
import { useMeridianRental } from '../rental/useMeridianRental';
import { getFacilityCounterPosition, getFacilityInteriorTheme } from './facilityInteriorTheme';
import { getBuildingGuideProfile } from '../config/buildingGuide2060';
import { getFireStairStations, getPlayableFloorDirectory } from './facilityStairs';
import { TRANSIT_MODE_LABEL, getTransitHub, nextTransitHub } from '../config/transitNetwork';
import { CityBackdrop, resolveInteriorCollision } from './architecture';
import { applySeatedCinemaCamera, resetCinemaCamera } from './cinemaCamera';
import { CINEMA_FOOTPRINT, getCinemaFloorY, } from './cinemaLayout';
import { getCinemaQualityConfig } from './cinemaQuality';
import { buildUniversityColliders, getRoomAtPosition, getUniversityFloorY, resolveUniversityCollision, UNI_BUILDING, UNIVERSITY_FLOORS, type UniversityFloorId, } from './university/universityConfig';
import { RoomLighting } from './furniture';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DREAM_HOUSE_AWARDS, DREAM_HOUSE_CERTIFICATIONS, DREAM_HOUSE_FOOTPRINT, DREAM_HOUSE_PROJECTS, SKILL_TROPHIES, TROPHY_TIERS, } from '../config/dreamHouseData';
import { openWardrobeFor } from '../store/useWardrobeStore';
import { POLICE_STATION_PLACE_ID } from './police/policeStationLayout';
import { buildPoliceStationStations } from './police/policeStationStations';
import { FIRE_STATION_PLACE_ID } from './fire/fireStationLayout';
import { buildFireStationStations } from './fire/fireStationStations';
import { getFoodPlan } from './food/foodServiceConfigs';
import { buildFoodServiceStations } from './food/foodServiceStations';
import { HeroInteriorGltfLayer } from './HeroInteriorGltfLayer';
const PLAYER_RADIUS = 0.38;
const cameraScratch = new THREE.Vector3();
const aislePickCursor = new Map<string, number>();

const GROCERY_AISLE_DEFS: { id: string; x: number; z: number; aisles: ProductAisle[]; title: string }[] = [
    { id: 'aisle-produce', x: -7.0, z: 0.4, aisles: ['produce'], title: 'PRODUCE & FRUIT' },
    { id: 'aisle-dairy', x: -3.4, z: 0.4, aisles: ['dairy', 'staples'], title: 'DAIRY & STAPLES' },
    { id: 'aisle-bakery', x: 3.4, z: 0.4, aisles: ['bakery', 'household'], title: 'BAKERY & HOUSEHOLD' },
    { id: 'aisle-drinks', x: 7.0, z: 0.4, aisles: ['drinks', 'snacks'], title: 'DRINKS & SNACKS' },
];

function buildGroceryStations(placeId: string, placeName: string, extraStations: InteriorStation[]): InteriorStation[] {
    const allProducts = getShopProducts('grocery');
    const aisleStations: InteriorStation[] = GROCERY_AISLE_DEFS.map((def) => ({
        id: `${placeId}-${def.id}`,
        position: [def.x, 0, def.z],
        key: 'E',
        label: `PICK ITEM · ${def.title}`,
        sublabel: 'Press E to take item off shelf into basket/trolley',
        interactRadius: 3.55,
        onActivate: () => {
            audioEngine.playUiConfirm();
            const candidates = allProducts.filter((p) => def.aisles.includes(p.aisle));
            const pool = candidates.length > 0 ? candidates : allProducts;
            const key = `${placeId}:${def.id}`;
            const cur = aislePickCursor.get(key) ?? 0;
            const picked = pool[cur % pool.length];
            aislePickCursor.set(key, cur + 1);
            useGroceryStore.setState({ activeShop: 'grocery', activeShopName: placeName });
            useGroceryStore.getState().addItem(picked.id);
            const st = useGroceryStore.getState();
            useGameStore.getState().setRewardToast(
                st.lastError ?? `PICKED · ${picked.name.toUpperCase()} ($${(picked.priceCents / 100).toFixed(2)}) · ${st.playerCarrier.toUpperCase()}`
            );
        },
    }));

    const checkoutLanes: InteriorStation[] = [-4.2, 4.2].map((lx, laneIdx) => ({
        id: `${placeId}-lane-${laneIdx + 1}`,
        position: [lx, 0, -6.95],
        key: 'E',
        label: `CHECKOUT LANE ${laneIdx + 1}`,
        sublabel: 'Press E to join checkout queue (or open store catalog)',
        interactRadius: 3.35,
        onActivate: () => {
            audioEngine.playUiConfirm();
            const gStore = useGroceryStore.getState();
            useGroceryStore.setState({ activeShop: 'grocery', activeShopName: placeName });
            const basketCount = Object.values(gStore.basket).reduce((n, q) => n + q, 0);
            if (basketCount <= 0) {
                gStore.openShop('grocery', placeName);
                return;
            }
            const slot = joinPlayerGroceryQueue(placeId, laneIdx);
            if (!slot) {
                gStore.openShop('grocery', placeName);
                return;
            }
            useGroceryStore.getState().setPlayerQueueStatus(slot.laneIndex, slot.slotIndex);
            useGameStore.getState().setRewardToast(`LANE ${slot.laneIndex + 1} · POSITION ${slot.slotIndex + 1} IN QUEUE`);
        },
    }));

    return [
        ...extraStations,
        {
            id: `${placeId}-baskets`,
            position: [-9.6, 0, 9.4],
            key: 'E',
            label: 'TAKE BASKET OR TROLLEY',
            sublabel: 'Cycle Hand Basket / Shopping Trolley / Empty Hands',
            interactRadius: 3.4,
            onActivate: () => {
                audioEngine.playUiConfirm();
                const curr = useGroceryStore.getState().playerCarrier;
                const next = curr === 'none' ? 'basket' : curr === 'basket' ? 'trolley' : 'none';
                useGroceryStore.getState().setPlayerCarrier(next);
                useGameStore.getState().setRewardToast(
                    next === 'basket' ? 'CARRYING SHOPPING BASKET' : next === 'trolley' ? 'PUSHING SHOPPING TROLLEY' : 'RETURNED BASKET TO RACK'
                );
            },
        },
        ...aisleStations,
        {
            id: `${placeId}-catalog`,
            position: [0, 0, -5.6],
            key: 'E',
            label: `STORE CATALOG · ${placeName.toUpperCase()}`,
            sublabel: 'Browse full grocery inventory, stock & cart',
            interactRadius: 3.35,
            onActivate: () => {
                audioEngine.playUiConfirm();
                useGroceryStore.getState().openShop('grocery', placeName);
            },
        },
        ...checkoutLanes,
    ];
}

function buildMuseumStations(
    place: NonNullable<ReturnType<typeof getCityPlaceById>>,
    extraStations: InteriorStation[],
): InteriorStation[] {
    const themeId = resolveMuseumTheme(place);
    const exhibits = getMuseumExhibits(themeId);
    return [
        ...extraStations,
        {
            id: `${place.id}-ticket`,
            position: [0, 0, -6.5],
            key: 'E',
            label: `ADMISSION TICKET DESK · ${place.name.toUpperCase()}`,
            sublabel: 'Purchase exhibition admission pass ($15)',
            interactRadius: 2.9,
            onActivate: () => {
                audioEngine.playUiConfirm();
                const ok = useServicesStore.getState().purchaseMuseumTicket(place.id, place.name, 15);
                useGameStore.getState().setRewardToast(
                    ok ? `TICKET ISSUED · WELCOME TO ${place.name.toUpperCase()}` : 'INSUFFICIENT CASH ($15 REQUIRED)',
                );
            },
        },
        {
            id: `${place.id}-tour`,
            position: [3.4, 0, -6.5],
            key: 'E',
            label: 'BOOK CURATOR GUIDED TOUR ($25)',
            sublabel: 'Join the 3D Curator across 4 gallery exhibits',
            interactRadius: 2.9,
            onActivate: () => {
                audioEngine.playUiConfirm();
                const ok = useServicesStore.getState().startGuidedMuseumTour(place.id, place.name, 25);
                if (ok) {
                    const mSim = getMuseumSim(place);
                    mSim.tourStopIndex = 0;
                    mSim.tourDwellTimer = 6.5;
                    useGameStore.getState().setRewardToast('GUIDED TOUR STARTED · FOLLOW THE CURATOR');
                } else {
                    useGameStore.getState().setRewardToast('INSUFFICIENT CASH FOR GUIDED TOUR ($25)');
                }
            },
        },
        ...exhibits.map((ex, idx) => ({
            id: `${place.id}-${ex.id}`,
            position: [ex.plaquePosition[0], 0, ex.plaquePosition[1]] as [number, number, number],
            key: 'E',
            label: `EXHIBIT ${idx + 1} · ${ex.title}`,
            sublabel: `${ex.subtitle} · Press E to read plaque`,
            interactRadius: 2.55,
            onActivate: () => {
                audioEngine.playUiConfirm();
                useServicesStore.getState().inspectMuseumExhibit(place.id, ex.id, ex.title);
                useGameStore.getState().setRewardToast(`${ex.title} · ${ex.detail}`);
            },
        })),
        {
            id: `${place.id}-giftshop`,
            position: [10.2, 0, 5.1],
            key: 'E',
            label: 'MUSEUM GIFT SHOP',
            sublabel: 'Browse souvenirs, postcards & exhibition guides',
            interactRadius: 2.85,
            onActivate: () => {
                audioEngine.playUiConfirm();
                useGroceryStore.getState().openShop('convenience', `${place.name} Gift Shop`);
            },
        },
    ];
}
export function InteriorScene() {
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const personalHqFloor = useGameStore((s) => s.personalHqFloor);
    const facilityFloor = useGameStore((s) => s.facilityFloor);
    const meridianFloor = useMeridianRental((s) => s.floor);
    const universityFloor = useGameStore((s) => s.universityFloor) as UniversityFloorId;
    const socialHubFloor = useGameStore((s) => s.socialHubFloor);
    const landmarkFloor = useGameStore((s) => s.landmarkFloor) as LandmarkFloor;
    const universityOpenDoors = useGameStore((s) => s.universityOpenDoors);
    const hologramMode = useGameStore((s) => s.hologramMode);
    const skillLevelOverrides = useGameStore((s) => s.skillLevelOverrides);
    const cameraPerspective = useGameStore((s) => s.cameraPerspective);
    const quality = useGameStore((s) => s.quality);
    const { camera, gl, scene } = useThree();
    const [uniRoomPos, setUniRoomPos] = useState<[
        number,
        number,
        number
    ]>([0, 0, 11.8]);
    const posRef = useRef(new THREE.Vector3(0, 0, 6.4));
    const yawRef = useRef(Math.PI);
    const speedRef = useRef(0);
    const groundedRef = useRef(true);
    const camYawRef = useRef(0);
    const camPitchRef = useRef(0.1);
    const keysRef = useRef<Set<string>>(new Set());
    const draggingRef = useRef(false);
    const lastPointerRef = useRef({ x: 0, y: 0 });
    const lastActionTriggerRef = useRef(useGameStore.getState().pendingActionTrigger);
    const snapCameraRef = useRef(true);
    const cinemaRevealRef = useRef(0);
    const isCrouching = useGameStore((s) => s.isCrouching);
    const seatedSeatRef = useRef<SeatSpot | null>(null);
    const workoutTimerRef = useRef(0);
    const [seatedPose, setSeatedPose] = useState<{
        seated: boolean;
        seatHeight: number;
    }>({
        seated: false,
        seatHeight: 0.5,
    });
    const stopActiveWorkout = () => {
        const aw = useGameStore.getState().activeWorkout;
        if (!aw)
            return;
        posRef.current.set(aw.exitPos[0], aw.exitPos[1], aw.exitPos[2]);
        speedRef.current = 0;
        workoutTimerRef.current = 0;
        useGameStore.getState().stopWorkout();
    };
    const dest = useMemo(() => BUILDING_DESTINATIONS.find((d) => d.id === activeInteriorId) ?? null, [activeInteriorId]);
    const facilityPlace = useMemo(() => {
        if (dest || !activeInteriorId)
            return null;
        const p = getCityPlaceById(activeInteriorId);
        return p && canEnterPlaceInterior(p) ? p : null;
    }, [dest, activeInteriorId]);
    const universityColliders = useMemo(() => activeInteriorId === 'open-university'
        ? buildUniversityColliders(universityFloor, universityOpenDoors)
        : [], [activeInteriorId, universityFloor, universityOpenDoors]);
    const buildingSeats = useMemo(() => activeInteriorId
        ? getBuildingSeats(activeInteriorId, activeInteriorId === 'open-university' ? universityFloor : personalHqFloor)
        : [], [activeInteriorId, personalHqFloor, universityFloor]);
    const sitOnInteriorSpot = (spot: SeatSpot) => {
        seatedSeatRef.current = spot;
        setSeatedPose({ seated: true, seatHeight: spot.seatHeight });
        posRef.current.set(spot.x, spot.y, spot.z);
        speedRef.current = 0;
        yawRef.current = spot.yaw;
        if (spot.id.startsWith('cinema-')) {
            camYawRef.current = 0;
            camPitchRef.current = 0;
        }
        useGameStore.getState().setCrouching(false);
        useGameStore.getState().setSeatedLabel(spot.label);
    };
    const standUpInterior = () => {
        const spot = seatedSeatRef.current;
        if (!spot)
            return;
        seatedSeatRef.current = null;
        setSeatedPose({ seated: false, seatHeight: 0.5 });
        resetCinemaCamera(camera);
        const [sx, sz] = activeInteriorId === 'open-university'
            ? resolveUniversityCollision(spot.standX, spot.standZ, PLAYER_RADIUS, universityColliders)
            : resolveInteriorCollision(spot.standX, spot.standZ, PLAYER_RADIUS);
        const standY = activeInteriorId === 'grand-cinema'
            ? getCinemaFloorY(sx, sz)
            : activeInteriorId === 'open-university'
                ? getUniversityFloorY(universityFloor, sx, sz)
                : 0;
        posRef.current.set(sx, standY, sz);
        speedRef.current = 0;
        useGameStore.getState().setSeatedLabel(null);
    };
    useEffect(() => {
        if (!activeInteriorId) {
            clearIndoorSpeech();
            seatedSeatRef.current = null;
            setSeatedPose({ seated: false, seatHeight: 0.5 });
            resetCinemaCamera(camera);
            return;
        }
        seatedSeatRef.current = null;
        workoutTimerRef.current = 0;
        setSeatedPose({ seated: false, seatHeight: 0.5 });
        resetCinemaCamera(camera);
        useGameStore.getState().setSeatedLabel(null);
        useGameStore.getState().stopWorkout();
        lastActionTriggerRef.current = useGameStore.getState().pendingActionTrigger;
        keysRef.current.clear();
        snapCameraRef.current = true;
        const isDreamHouse = activeInteriorId === 'personal-hq';
        const isCinema = activeInteriorId === 'grand-cinema';
        const isUni = activeInteriorId === 'open-university';
        const isSocialHub = activeInteriorId === 'social-hub';
        const spawnZ = isDreamHouse
            ? personalHqFloor === 1
                ? 12.2
                : 11.5
            : isCinema
                ? 18.2
                : isUni
                    ? 11.8
                    : isSocialHub
                        ? 10.6
                        : SIGNATURE_LANDMARK_IDS.has(activeInteriorId)
                            ? 10.6
                            : 6.4;
        posRef.current.set(0, 0, spawnZ);
        if (isUni) {
            setUniRoomPos([0, 0, spawnZ]);
            useGameStore.getState().setUniversityRoomLabel('Main Lobby · Ground Floor');
        }
        yawRef.current = Math.PI;
        camYawRef.current = 0;
        camPitchRef.current = isCinema ? -0.04 : 0.08;
        cinemaRevealRef.current = isCinema ? 1.15 : 0;
        camera.position.set(0, isCinema ? 4.2 : 1.9, isCinema ? 21.3 : spawnZ + 3.7);
        camera.lookAt(0, isCinema ? 5.2 : 1.6, isCinema ? -6 : 0);
        scene.background = new THREE.Color(isCinema ? '#07050c' : '#131b2b');
        scene.fog = null;
        const st = useGameStore.getState();
        if (st.activePrompt)
            st.setActivePrompt(null);
        if (st.rewardToast)
            st.setRewardToast(null);
    }, [activeInteriorId, personalHqFloor, camera, scene]);
    const cinemaLightingMode = useGameStore((s) => s.cinemaLightingMode);
    useEffect(() => {
        if (!activeInteriorId)
            return;
        if (activeInteriorId === 'grand-cinema') {
            scene.environmentIntensity =
                cinemaLightingMode === 'movie' ? 0.16 : cinemaLightingMode === 'trailers' ? 0.34 : 0.65;
        }
        else {
            scene.environmentIntensity = 0.7;
        }
    }, [activeInteriorId, cinemaLightingMode, scene]);
    useEffect(() => {
        if (!activeInteriorId)
            return;
        let env: THREE.Texture | null = null;
        try {
            const pmrem = new THREE.PMREMGenerator(gl);
            env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
            scene.environment = env;
            const nightClubLounge = facilityPlace
                ? getFacilityInteriorTheme(facilityPlace) === 'nightclub'
                : false;
            scene.environmentIntensity = nightClubLounge ? 0.28 : activeInteriorId === 'grand-cinema' ? 0.16 : 0.7;
            pmrem.dispose();
        }
        catch {
            scene.environment = null;
        }
        return () => {
            scene.environment = null;
            env?.dispose();
        };
    }, [activeInteriorId, facilityPlace, gl, scene]);
    const stations = useMemo<InteriorStation[]>(() => {
        if (!dest && !facilityPlace)
            return [];
        const isDreamHouse = dest?.id === 'personal-hq';
        const isCinema = dest?.id === 'grand-cinema';
        const exitStation: InteriorStation = {
            id: 'exit-door',
            position: [0, 0, isDreamHouse ? DREAM_HOUSE_FOOTPRINT.halfD - 1.5 : isCinema ? CINEMA_FOOTPRINT.halfD - 1.5 : 12.6],
            key: 'E',
            label: 'EXIT TO FREECITY',
            sublabel: 'Step back outside onto street plaza',
            onActivate: () => {
                audioEngine.playDoorTransition();
                useGameStore.getState().exitBuilding();
            },
        };
        if (!dest && facilityPlace) {
            const foodPlan = getFoodPlan(facilityPlace.id);
            if (foodPlan)
                return buildFoodServiceStations({
                    place: facilityPlace,
                    plan: foodPlan,
                    exitStation,
                    floor: facilityFloor,
                    topFloor: getPlayableFloorDirectory(facilityPlace).floors.length,
                    rideLift: (target) => useGameStore.getState().rideFacilityElevatorTo(target),
                    takeStairs: (target) => useGameStore.getState().takeFacilityStairsTo(target),
                });
            if (facilityPlace.id === FIRE_STATION_PLACE_ID)
                return buildFireStationStations({
                    place: facilityPlace,
                    exitStation,
                    floor: facilityFloor,
                    topFloor: getPlayableFloorDirectory(facilityPlace).floors.length,
                    rideLift: (target) => useGameStore.getState().rideFacilityElevatorTo(target),
                    takeStairs: (target) => useGameStore.getState().takeFacilityStairsTo(target),
                });
            if (facilityPlace.id === POLICE_STATION_PLACE_ID)
                return buildPoliceStationStations({
                    place: facilityPlace,
                    exitStation,
                    floor: facilityFloor,
                    topFloor: getPlayableFloorDirectory(facilityPlace).floors.length,
                    rideLift: (target) => useGameStore.getState().rideFacilityElevatorTo(target),
                    takeStairs: (target) => useGameStore.getState().takeFacilityStairsTo(target),
                });
            if (facilityPlace.id === 'fac-luxury-car-rental') {
                return [exitStation, ...buildMeridianStations(meridianFloor)];
            }
            const transitHub = getTransitHub(facilityPlace.id);
            if (transitHub) {
                const nextHub = nextTransitHub(transitHub.id);
                return [
                    exitStation,
                    {
                        id: `${facilityPlace.id}-ticket-desk`,
                        position: getFacilityCounterPosition(getFacilityInteriorTheme(facilityPlace)),
                        key: 'E',
                        label: `TICKET DESK · ${TRANSIT_MODE_LABEL[transitHub.mode]} TO ${nextHub.name.toUpperCase()}`,
                        sublabel: `${transitHub.name} · Buy a ticket and board`,
                        interactRadius: 3.15,
                        onActivate: () => {
                            audioEngine.playDoorTransition();
                            useGameStore.getState().fastTravelToCoords(nextHub.arrival);
                        },
                    },
                ];
            }
            const theme = getFacilityInteriorTheme(facilityPlace);
            const actions = getPlaceActions(facilityPlace);
            const shopType = shopForSubType(facilityPlace.subType);
            const directShop = Boolean(shopType && !actions.includes('services') && !actions.includes('bank-services'));
            const floorDir = getPlayableFloorDirectory(facilityPlace);
            const label = directShop
                ? `${shopType === 'restaurant' || shopType === 'cafe' || shopType === 'bakery' || shopType === 'juice' ? 'ORDER MENU' : 'CHECKOUT COUNTER'} · ${facilityPlace.name.toUpperCase()}`
                : actions.includes('bank-services')
                    ? `ATM & BANK TELLER · ${facilityPlace.name.toUpperCase()}`
                    : actions.includes('recreation')
                        ? `WORKOUT DESK · ${facilityPlace.name.toUpperCase()}`
                        : actions.includes('services')
                            ? `SERVICE COUNTER · ${facilityPlace.name.toUpperCase()}`
                            : `FRONT DESK · ${facilityPlace.name.toUpperCase()}`;
            const stairStations: InteriorStation[] = getFireStairStations({
                hasFireStair: getBuildingGuideProfile(facilityPlace.id)?.hasProtectedStairs ?? false,
                floor: facilityFloor,
                topFloor: floorDir.floors.length,
                takeStairs: (target) => useGameStore.getState().takeFacilityStairsTo(target),
                idPrefix: facilityPlace.id,
            });
            const liftStations: InteriorStation[] = floorDir.hasLift
                ? [
                    {
                        id: `${facilityPlace.id}-lift`,
                        position: [0, 0, -11.4],
                        key: 'E',
                        label: facilityFloor >= floorDir.floors[floorDir.floors.length - 1]
                            ? `LIFT · RETURN TO 1F GROUND EXIT`
                            : `LIFT · ASCEND TO FLOOR ${facilityFloor + 1} (${floorDir.floors.length}F)`,
                        sublabel: floorDir.floorLabels[facilityFloor] ?? `Floor ${facilityFloor} · Only valid floors 1–${floorDir.floors.length}`,
                        interactRadius: 2.8,
                        onActivate: () => {
                            audioEngine.playElevatorChime();
                            const next = facilityFloor >= floorDir.floors[floorDir.floors.length - 1] ? 1 : facilityFloor + 1;
                            useGameStore.getState().rideFacilityElevatorTo(next);
                        },
                    },
                ]
                : [];
            const baseExtra = [
                ...(facilityFloor === 1 ? [exitStation] : []),
                ...liftStations,
                ...stairStations,
            ];
            if (shopType === 'grocery' && facilityFloor === 1) {
                return buildGroceryStations(facilityPlace.id, facilityPlace.name, baseExtra);
            }
            if ((facilityPlace.subType === 'museum' || facilityPlace.subType === 'art-gallery' || facilityPlace.subType === 'heritage-site') && facilityFloor === 1) {
                return buildMuseumStations(facilityPlace, baseExtra);
            }
            const gymStations: InteriorStation[] = theme === 'gym' && facilityFloor === 1
                ? [
                    ...([-6.0, -2.5, 1.0] as const).map((tz, i) => {
                        const stationId = `${facilityPlace.id}-treadmill-${i}`;
                        return {
                            id: stationId,
                            position: [7.05, 0, tz] as [
                                number,
                                number,
                                number
                            ],
                            key: 'E',
                            label: 'WORKOUT · RUN ON TREADMILL',
                            sublabel: 'Press E for live 3D cardio sprint · WASD or E to stop',
                            interactRadius: 2.1,
                            onActivate: () => {
                                audioEngine.playUiConfirm();
                                posRef.current.set(8.72, 0.27, tz);
                                yawRef.current = Math.PI / 2;
                                speedRef.current = 7.2;
                                workoutTimerRef.current = 0;
                                useGameStore.getState().startWorkout('treadmill', stationId, [7.05, 0, tz]);
                            },
                        };
                    }),
                    ...([-5.2, 0.4] as const).map((sz, i) => {
                        const stationId = `${facilityPlace.id}-squat-${i}`;
                        return {
                            id: stationId,
                            position: [-6.85, 0, sz] as [
                                number,
                                number,
                                number
                            ],
                            key: 'E',
                            label: 'WORKOUT · BARBELL SQUATS & PRESS',
                            sublabel: 'Press E for live 3D barbell squat & overhead press',
                            interactRadius: 2.25,
                            onActivate: () => {
                                audioEngine.playUiConfirm();
                                posRef.current.set(-8.2, 0, sz);
                                yawRef.current = -Math.PI / 2;
                                speedRef.current = 0;
                                workoutTimerRef.current = 0;
                                useGameStore.getState().startWorkout('squat', stationId, [-6.85, 0, sz]);
                            },
                        };
                    }),
                    ...GYM_EQUIPMENT.map((e) => {
                        const stationId = equipmentStationId(facilityPlace.id, e);
                        return {
                            id: stationId,
                            position: e.pos,
                            key: 'E',
                            label: e.label,
                            sublabel: `Press E to start · ${GYM_WORKOUT_TEXT[e.kind].title} · sets count automatically · E or WASD to stop`,
                            interactRadius: 2.2,
                            onActivate: () => {
                                audioEngine.playUiConfirm();
                                posRef.current.set(e.stand[0], e.stand[1], e.stand[2]);
                                yawRef.current = equipmentFacing(e);
                                speedRef.current = 0;
                                workoutTimerRef.current = 0;
                                useGameStore.getState().startWorkout(e.kind, stationId, e.stand);
                            },
                        };
                    }),
                    {
                        id: `${facilityPlace.id}-dumbbells`,
                        position: [-9.0, 0, 4.2],
                        key: 'E',
                        label: 'WORKOUT · DUMBBELL BICEP CURLS',
                        sublabel: 'Press E to lift dumbbells facing the studio mirror',
                        interactRadius: 2.25,
                        onActivate: () => {
                            audioEngine.playUiConfirm();
                            posRef.current.set(-9.0, 0, 4.2);
                            yawRef.current = -Math.PI / 2;
                            speedRef.current = 0;
                            workoutTimerRef.current = 0;
                            useGameStore.getState().startWorkout('weights', `${facilityPlace.id}-dumbbells`, [-7.9, 0, 4.2]);
                        },
                    },
                    {
                        id: `${facilityPlace.id}-boxing`,
                        position: [10.0, 0, -10.4],
                        key: 'E',
                        label: 'WORKOUT · HIT HEAVY BOXING BAG',
                        sublabel: 'Press E for rapid jab & cross boxing combos',
                        interactRadius: 2.35,
                        onActivate: () => {
                            audioEngine.playUiConfirm();
                            posRef.current.set(10.38, 0, -10.4);
                            yawRef.current = Math.PI / 2;
                            speedRef.current = 0;
                            workoutTimerRef.current = 0;
                            useGameStore.getState().startWorkout('boxing', `${facilityPlace.id}-boxing`, [9.5, 0, -10.4]);
                        },
                    },
                ]
                : [];
            return [
                ...(facilityFloor === 1 ? [exitStation] : []),
                ...liftStations,
                ...stairStations,
                ...gymStations,
                {
                    id: `${facilityPlace.id}-counter`,
                    position: getFacilityCounterPosition(theme),
                    key: 'E',
                    label,
                    sublabel: `${facilityPlace.subTypeLabel} · Press E to use`,
                    interactRadius: 3.15,
                    onActivate: () => {
                        audioEngine.playUiConfirm();
                        if (directShop && shopType) {
                            { if (!openWardrobeFor(shopType, facilityPlace.name)) useGroceryStore.getState().openShop(shopType, facilityPlace.name); }
                        }
                        else {
                            useGameStore.getState().setSelectedPlaceId(facilityPlace.id);
                        }
                    },
                },
            ];
        }
        if (!dest)
            return [exitStation];
        if (dest.id === 'social-hub') {
            const hubStations = getSocialHubStations(socialHubFloor as SocialHubFloor);
            const hubExit: InteriorStation = {
                ...exitStation,
                position: [0, 0, 13.1],
                interactRadius: 2.3,
                sublabel: 'Return to the Social Hub Plaza',
            };
            return socialHubFloor === 1 ? [hubExit, ...hubStations] : hubStations;
        }
        if (dest.id === 'city-grocery') {
            return buildGroceryStations('city-grocery', dest.name, [exitStation]);
        }
        if (SIGNATURE_LANDMARK_IDS.has(dest.id)) {
            const stations = getSignatureLandmarkStations(dest.id, landmarkFloor);
            return landmarkFloor === 1 ? [exitStation, ...stations] : stations;
        }
        if (isDreamHouse) {
            if (personalHqFloor === 1) {
                const projectStations: InteriorStation[] = DREAM_HOUSE_PROJECTS.map((proj) => ({
                    id: proj.id,
                    position: proj.position,
                    key: 'E',
                    label: `INSPECT · ${proj.title.toUpperCase()}`,
                    sublabel: `${proj.subtitle} · Press E`,
                    hideFloorRing: true,
                    interactRadius: 2.55,
                    onActivate: () => {
                        audioEngine.playUiConfirm();
                        useGameStore.getState().setActiveExhibit({ kind: 'project', id: proj.id });
                    },
                }));
                const awardStations: InteriorStation[] = DREAM_HOUSE_AWARDS.map((award) => ({
                    id: award.id,
                    position: award.position,
                    key: 'E',
                    label: `INSPECT AWARD · ${award.title.toUpperCase()}`,
                    sublabel: `${award.placement} · Press E`,
                    hideFloorRing: true,
                    interactRadius: 2.5,
                    onActivate: () => {
                        audioEngine.playUiConfirm();
                        useGameStore.getState().setActiveExhibit({ kind: 'award', id: award.id });
                    },
                }));
                const certStations: InteriorStation[] = DREAM_HOUSE_CERTIFICATIONS.map((cert) => ({
                    id: cert.id,
                    position: cert.position,
                    key: 'E',
                    label: `INSPECT CERT · ${cert.issuer.toUpperCase()}`,
                    sublabel: `${cert.title} · Press E`,
                    hideFloorRing: true,
                    interactRadius: 2.5,
                    onActivate: () => {
                        audioEngine.playUiConfirm();
                        useGameStore.getState().setActiveExhibit({ kind: 'cert', id: cert.id });
                    },
                }));
                return [
                    exitStation,
                    {
                        id: 'hq-elevator-25',
                        position: [-2.8, 0, -15.5],
                        key: 'E',
                        label: 'ELEVATOR · LEVEL 2 SKILL LABS',
                        sublabel: 'Programming, Web Dev, AI/ML & Backend Trophy Rooms',
                        onActivate: () => {
                            audioEngine.playElevatorChime();
                            useGameStore.getState().rideElevatorTo(25);
                        },
                    },
                    {
                        id: 'hq-elevator-30',
                        position: [2.8, 0, -15.5],
                        key: 'E',
                        label: 'ELEVATOR · ROOFTOP SKY TERRACE',
                        sublabel: 'Rooftop Garden, Lounge & Observatory',
                        onActivate: () => {
                            audioEngine.playElevatorChime();
                            useGameStore.getState().rideElevatorTo(30);
                        },
                    },
                    {
                        id: 'hq-hologram-lobby',
                        position: [0, 0, -2.5],
                        key: 'E',
                        label: 'SAGNIK 3D HOLOGRAM · PROFILE',
                        sublabel: 'Press [1-4] Mode · [E] Open Developer Dossier',
                        onActivate: () => useGameStore.getState().openWebsiteOverlay({
                            title: 'Sagnik Mitra · Developer Dream House',
                            subtitle: 'SRMIST CSE (AI & ML) · Portfolio Dossier',
                            kind: 'portfolio-section',
                            section: 'about',
                            url: dest.websiteUrl,
                        }),
                    },
                    {
                        id: 'hq-resume-kiosk',
                        position: [0, 0, -9.8],
                        key: 'E',
                        label: 'RESUME, STACK & CERTS TERMINAL',
                        sublabel: 'Download resume PDF & view full stack',
                        onActivate: () => useGameStore.getState().openWebsiteOverlay({
                            title: 'Resume, Skills & Certifications',
                            subtitle: 'Sagnik Mitra · Official Credentials',
                            kind: 'portfolio-section',
                            section: 'resume',
                            url: dest.websiteUrl,
                        }),
                    },
                    ...projectStations,
                    ...awardStations,
                    ...certStations,
                ];
            }
            if (personalHqFloor === 30 || personalHqFloor === 144) {
                return [
                    exitStation,
                    {
                        id: 'hq-elevator-to-25',
                        position: [-4.8, 0, 15.4],
                        key: 'E',
                        label: personalHqFloor === 144 ? 'ELEVATOR · DESCEND FLOOR 143' : 'ELEVATOR · LEVEL 25 SKILL LABS',
                        sublabel: personalHqFloor === 144 ? 'Use HUD Lift Pad for any floor 1–144' : 'Descend to Skill Trophy Museum',
                        onActivate: () => {
                            audioEngine.playElevatorChime();
                            useGameStore.getState().rideElevatorTo(personalHqFloor === 144 ? 143 : 25);
                        },
                    },
                    {
                        id: 'hq-elevator-to-lobby',
                        position: [4.8, 0, 15.4],
                        key: 'E',
                        label: 'ELEVATOR · RETURN TO 1F MAIN FOYER',
                        sublabel: 'Descend to Ground Showcase & Exit (Use HUD for 1–144F)',
                        onActivate: () => {
                            audioEngine.playElevatorChime();
                            useGameStore.getState().rideElevatorTo(1);
                        },
                    },
                    {
                        id: 'hq-skydeck-helipad',
                        position: [0, 0, -3.5],
                        key: 'E',
                        label: 'AIR-1 HELICOPTER · LAUNCH FLIGHT',
                        sublabel: 'Press E to fly over FreeCity · M for Sky Atlas',
                        hideFloorRing: true,
                        interactRadius: 5.5,
                        onActivate: () => {
                            audioEngine.playDoorTransition();
                            useGameStore.getState().launchHelicopterFromDreamHouse();
                        },
                    },
                    {
                        id: 'hq-skydeck-telescope',
                        position: [0, 0, -14.6],
                        key: 'E',
                        label: 'SKYLINE VIEWPOINT · PHOTO MODE',
                        sublabel: 'Toggle clean HUD postcard view (or press P)',
                        onActivate: () => {
                            audioEngine.playUiConfirm();
                            useGameStore.getState().togglePhotoMode();
                        },
                    },
                ];
            }
            if (personalHqFloor !== 25) {
                const upFloor = Math.min(144, personalHqFloor + 1);
                const downFloor = Math.max(1, personalHqFloor - 1);
                return [
                    {
                        id: 'hq-tower-lift-up',
                        position: [-2.8, 0, 15.4],
                        key: 'E',
                        label: `LIFT UP · FLOOR ${upFloor} OF 144`,
                        sublabel: 'All 144 floors accessible via HUD Lift Keypad',
                        onActivate: () => {
                            audioEngine.playElevatorChime();
                            useGameStore.getState().rideElevatorTo(upFloor);
                        },
                    },
                    {
                        id: 'hq-tower-lift-down',
                        position: [2.8, 0, 15.4],
                        key: 'E',
                        label: downFloor === 1 ? 'LIFT · RETURN TO 1F MAIN FOYER' : `LIFT DOWN · FLOOR ${downFloor}`,
                        sublabel: 'Or press 144F in HUD to summit helipad',
                        onActivate: () => {
                            audioEngine.playElevatorChime();
                            useGameStore.getState().rideElevatorTo(downFloor);
                        },
                    },
                    {
                        id: 'hq-tower-stair-1f',
                        position: [-3.8, 0, -15.4],
                        key: 'E',
                        label: 'PROTECTED STAIRWELL · 1F GROUND EXIT',
                        sublabel: 'Stairs reach Ground Showcase & Main Exit',
                        onActivate: () => {
                            audioEngine.playDoorTransition();
                            useGameStore.getState().rideElevatorTo(1);
                        },
                    },
                    {
                        id: 'hq-tower-hologram',
                        position: [0, 0, -5.2],
                        key: 'E',
                        label: `FLOOR ${personalHqFloor} BRIEFING TERMINAL`,
                        sublabel: 'Inspect developer dossier & floor telemetry',
                        onActivate: () => useGameStore.getState().openWebsiteOverlay({
                            title: `Sagnik Mitra · Floor ${personalHqFloor}/144`,
                            subtitle: 'FreeCity Skyscraper Suite',
                            kind: 'portfolio-section',
                            section: 'about',
                            url: dest.websiteUrl,
                        }),
                    },
                ];
            }
            const hologramSection: 'about' | 'resume' | 'projects' | 'education' = hologramMode === 'stack'
                ? 'resume'
                : hologramMode === 'projects'
                    ? 'projects'
                    : hologramMode === 'honors'
                        ? 'education'
                        : 'about';
            const skillStations: InteriorStation[] = SKILL_TROPHIES.map((skill) => {
                const lvl = skillLevelOverrides[skill.id] ?? skill.level;
                const tier = TROPHY_TIERS[lvl];
                return {
                    id: skill.id,
                    position: skill.position,
                    key: 'E',
                    label: `INSPECT · ${skill.name.toUpperCase()} (${tier.shortLabel})`,
                    sublabel: `${skill.category} · Press E to inspect`,
                    hideFloorRing: true,
                    interactRadius: 2.35,
                    onActivate: () => {
                        audioEngine.playUiConfirm();
                        useGameStore.getState().setActiveExhibit({ kind: 'skill', id: skill.id });
                    },
                };
            });
            return [
                {
                    id: 'hq-hologram',
                    position: [0, 0, -5.5],
                    key: 'E',
                    label: 'SAGNIK 3D HOLOGRAM · BIO PROJECTOR',
                    sublabel: 'Press [1-4] for Holo Mode · [E] to open dossier',
                    onActivate: () => useGameStore.getState().openWebsiteOverlay({
                        title: 'Sagnik Mitra · Holographic Dossier',
                        subtitle: 'Level 2 · 3D Volumetric Projector',
                        kind: 'portfolio-section',
                        section: hologramSection,
                        url: dest.websiteUrl,
                    }),
                },
                {
                    id: 'hq-elevator-down',
                    position: [-2.6, 0, 15.8],
                    key: 'E',
                    label: 'ELEVATOR · RETURN TO MAIN FOYER',
                    sublabel: 'Descend to Ground Floor Projects & Honors',
                    onActivate: () => {
                        audioEngine.playElevatorChime();
                        useGameStore.getState().rideElevatorTo(1);
                    },
                },
                {
                    id: 'hq-elevator-skydeck',
                    position: [2.6, 0, 15.8],
                    key: 'E',
                    label: 'RIDE ELEVATOR TO ROOFTOP TERRACE',
                    sublabel: 'Open-Air Rooftop Garden & Observatory',
                    onActivate: () => {
                        audioEngine.playElevatorChime();
                        useGameStore.getState().rideElevatorTo(30);
                    },
                },
                {
                    id: 'hq-about',
                    position: [0, 0, -12.0],
                    key: 'E',
                    label: 'COMMAND DESK · ABOUT & CONTACT',
                    sublabel: 'Bio, resume PDF & direct contact',
                    onActivate: () => useGameStore.getState().openWebsiteOverlay({
                        title: 'Sagnik Mitra · Developer Profile',
                        subtitle: 'Level 2 · Dream House Command Desk',
                        kind: 'portfolio-section',
                        section: 'about',
                        url: dest.websiteUrl,
                    }),
                },
                ...skillStations,
            ];
        }
        if (dest.id === 'youtube-studio') {
            return [
                exitStation,
                {
                    id: 'yt-screen',
                    position: [0, 0, -8.5],
                    key: 'E',
                    label: 'OPEN YOUTUBE CHANNEL & PLAYLISTS',
                    sublabel: 'Watch featured tech breakdowns & subscribe',
                    onActivate: () => useGameStore.getState().openWebsiteOverlay({
                        title: 'FreeCity Studio · YouTube Channel',
                        subtitle: 'Broadcast Screening Wall',
                        kind: 'youtube',
                        url: dest.websiteUrl,
                    }),
                },
                {
                    id: 'yt-booth',
                    position: [-7.5, 0, 1.5],
                    key: 'E',
                    label: 'INSPECT RECORDING BOOTH',
                    sublabel: 'Cinema rig, boom mic & editing bay',
                    onActivate: () => useGameStore.getState().openWebsiteOverlay({
                        title: 'Creator Production Suite',
                        subtitle: '4K Cinema Rig & DaVinci Editing Bay',
                        kind: 'youtube',
                        url: dest.websiteUrl,
                    }),
                },
            ];
        }
        if (dest.id === 'project-lab') {
            return [
                exitStation,
                {
                    id: 'lab-proj-1',
                    position: [-7.5, 0, -5],
                    key: 'E',
                    label: 'INSPECT FREECITY 3D ENGINE',
                    sublabel: 'TypeScript · Three.js · R3F',
                    onActivate: () => useGameStore.getState().openWebsiteOverlay({
                        title: 'FreeCity 3D World Engine',
                        subtitle: 'Project Workstation 01',
                        kind: 'project-lab',
                        projectId: 'open-city-engine',
                        url: dest.websiteUrl,
                    }),
                },
                {
                    id: 'lab-proj-2',
                    position: [7.5, 0, -5],
                    key: 'E',
                    label: 'INSPECT LUMINA PBR PIPELINE',
                    sublabel: 'GLSL · Procedural Weather Shaders',
                    onActivate: () => useGameStore.getState().openWebsiteOverlay({
                        title: 'Lumina PBR & Weather Pipeline',
                        subtitle: 'Project Workstation 02',
                        kind: 'project-lab',
                        projectId: 'lumina-shader-kit',
                        url: dest.websiteUrl,
                    }),
                },
                {
                    id: 'lab-proj-3',
                    position: [0, 0, -9.2],
                    key: 'E',
                    label: 'OPEN ALL GITHUB REPOSITORIES',
                    sublabel: 'Browse full developer catalog',
                    onActivate: () => useGameStore.getState().openWebsiteOverlay({
                        title: 'GitHub Project Lab',
                        subtitle: 'All Open-Source Repositories',
                        kind: 'project-lab',
                        url: dest.websiteUrl,
                    }),
                },
            ];
        }
        if (dest.id === 'grand-cinema') {
            return [
                exitStation,
                {
                    id: 'cinema-concessions',
                    position: [-11.4, 0, 17.6],
                    key: 'E',
                    label: 'CONCESSIONS · POPCORN & SODA',
                    sublabel: 'Grab fresh buttered popcorn & drink before the show',
                    interactRadius: 2.9,
                    onActivate: () => {
                        audioEngine.playUiConfirm();
                        useGameStore.getState().toggleCinemaSnacks();
                    },
                },
                {
                    id: 'cinema-box-office',
                    position: [11.4, 0, 16.4],
                    key: 'E',
                    label: 'BOX OFFICE · SHOWREELS & PROGRAM',
                    sublabel: 'Browse feature film & cinema showreel archive',
                    interactRadius: 2.9,
                    onActivate: () => useGameStore.getState().openWebsiteOverlay({
                        title: dest.name,
                        subtitle: dest.category,
                        kind: 'cinema',
                        url: 'https://youtu.be/Wb8Tq_HD4E8?si=v9-Hn4capwZQc5re',
                    }),
                },
                {
                    id: 'cinema-stage-console',
                    position: [9.6, 0, -15.8],
                    key: 'E',
                    label: 'GRAND CINEMA · WATCH LOOPING MOVIE',
                    sublabel: 'Open IMAX Screening Room & Showreel Controls',
                    interactRadius: 2.9,
                    onActivate: () => useGameStore.getState().openWebsiteOverlay({
                        title: dest.name,
                        subtitle: dest.category,
                        kind: 'cinema',
                        url: 'https://youtu.be/Wb8Tq_HD4E8?si=v9-Hn4capwZQc5re',
                    }),
                },
            ];
        }
        if (dest.id === 'open-university') {
            const floorCfg = UNIVERSITY_FLOORS[universityFloor];
            const nextFloor: UniversityFloorId = universityFloor === 0 ? 1 : universityFloor === 1 ? 2 : 0;
            const prevFloor: UniversityFloorId = universityFloor === 2 ? 1 : 0;
            const doorStations: InteriorStation[] = floorCfg.rooms
                .flatMap((r) => r.doors)
                .filter((d) => d.id !== 'door-lobby-south' && d.id !== 'door-lobby-corridor')
                .map((d) => {
                const isOpen = Boolean(universityOpenDoors[d.id]);
                return {
                    id: `uni-door-${d.id}`,
                    position: [d.x, 0, d.z],
                    key: 'E',
                    label: isOpen ? `CLOSE ${d.plaque ?? 'DOOR'}` : `OPEN ${d.plaque ?? 'DOOR'}`,
                    sublabel: 'Press E or walk through doorway',
                    hideFloorRing: true,
                    interactRadius: 2.35,
                    onActivate: () => {
                        audioEngine.playDoorTransition();
                        useGameStore.getState().toggleUniversityDoor(d.id);
                    },
                };
            });
            const list: InteriorStation[] = [
                ...(universityFloor === 0
                    ? [
                        {
                            ...exitStation,
                            position: [0, 0, 14.0] as [
                                number,
                                number,
                                number
                            ],
                        },
                        {
                            id: 'uni-reception-terminal',
                            position: [-5.2, 0, 6.2] as [
                                number,
                                number,
                                number
                            ],
                            key: 'E',
                            label: 'CAMPUS DIRECTORY & CREDENTIALS',
                            sublabel: 'Open degree records, courses & faculty portal',
                            onActivate: () => useGameStore.getState().openWebsiteOverlay({
                                title: dest.name,
                                subtitle: 'Founders Hall · Official Academic Directory',
                                kind: 'university',
                                url: dest.websiteUrl,
                            }),
                        },
                        {
                            id: 'uni-lecture-lectern',
                            position: [-20.8, 0.42, -10.5] as [
                                number,
                                number,
                                number
                            ],
                            key: 'E',
                            label: 'LECTURE HALL A · ACADEMIC PORTAL',
                            sublabel: 'Inspect degree coursework & syllabus archives',
                            onActivate: () => useGameStore.getState().openWebsiteOverlay({
                                title: 'Lecture Hall A · Course Materials',
                                subtitle: 'CS-304 & Academic Publications',
                                kind: 'university',
                                url: dest.websiteUrl,
                            }),
                        },
                    ]
                    : universityFloor === 1
                        ? [
                            {
                                id: 'uni-library-desk',
                                position: [-16.6, 0, -4.4] as [
                                    number,
                                    number,
                                    number
                                ],
                                key: 'E',
                                label: 'LIBRARY CATALOG · PUBLICATIONS',
                                sublabel: 'Browse digital library & verified certifications',
                                onActivate: () => useGameStore.getState().openWebsiteOverlay({
                                    title: 'Open University Library Catalog',
                                    subtitle: 'Research Papers & Reference Volumes',
                                    kind: 'university',
                                    url: dest.websiteUrl,
                                }),
                            },
                        ]
                        : []),
                {
                    id: 'uni-elevator-up',
                    position: [12.1, 0, 13.0],
                    key: 'E',
                    label: `ELEVATOR · GO TO ${nextFloor === 0 ? 'GROUND FLOOR' : `FLOOR ${nextFloor}`}`,
                    sublabel: 'Press E for campus lift transition',
                    onActivate: () => {
                        audioEngine.playElevatorChime();
                        useGameStore.getState().rideUniversityFloor(nextFloor, 'elevator');
                    },
                },
                {
                    id: 'uni-stairs',
                    position: [16.0, 0, 6.4],
                    key: 'E',
                    label: `STAIRS · ${universityFloor === 0 ? 'GO TO FLOOR 1' : `RETURN TO ${prevFloor === 0 ? 'GROUND' : `FLOOR ${prevFloor}`}`}`,
                    sublabel: 'Take concrete stairwell to adjacent level',
                    onActivate: () => {
                        audioEngine.playDoorTransition();
                        useGameStore.getState().rideUniversityFloor(universityFloor === 0 ? 1 : prevFloor, 'stairs');
                    },
                },
                ...doorStations,
            ];
            return list;
        }
        const kindMap: Record<string, InteriorOverlayPayload['kind']> = {
            'ai-research-center': 'ai-lab',
            'gaming-center': 'gaming',
            'grand-cinema': 'cinema',
            'open-university': 'university',
            'social-hub': 'social',
            soundstage: 'soundstage',
        };
        return [
            exitStation,
            {
                id: `${dest.id}-terminal`,
                position: [0, 0, -7.2],
                key: 'E',
                label: `ACCESS ${dest.signText} TERMINAL`,
                sublabel: `Explore content or launch ${dest.websiteUrl}`,
                onActivate: () => useGameStore.getState().openWebsiteOverlay({
                    title: dest.name,
                    subtitle: dest.category,
                    kind: kindMap[dest.id] ?? 'website',
                    url: dest.websiteUrl,
                }),
            },
        ];
    }, [dest, facilityPlace, personalHqFloor, facilityFloor, meridianFloor, universityFloor, universityOpenDoors, socialHubFloor, landmarkFloor, hologramMode, skillLevelOverrides]);
    useEffect(() => {
        if (!activeInteriorId)
            return;
        const modeKeys: Record<string, HologramMode> = {
            Digit1: 'overview',
            Digit2: 'stack',
            Digit3: 'projects',
            Digit4: 'honors',
        };
        const onDown = (e: KeyboardEvent) => {
            const store = useGameStore.getState();
            const groceryOpen = useGroceryStore.getState().panelOpen;
            if (store.websiteOverlay || store.activeExhibit || store.isPaused || groceryOpen || store.selectedPlaceId)
                return;
            keysRef.current.add(e.code);
            audioEngine.resume();
            if (e.code === 'KeyC') {
                audioEngine.playUiConfirm();
                if (seatedSeatRef.current) {
                    standUpInterior();
                    store.setCrouching(true);
                }
                else {
                    store.toggleCrouch();
                }
            }
            if (e.code === 'KeyE') {
                if (store.activeWorkout) {
                    audioEngine.playUiConfirm();
                    stopActiveWorkout();
                }
                else if (seatedSeatRef.current) {
                    audioEngine.playUiConfirm();
                    standUpInterior();
                }
                else if (store.activePrompt?.actionType === 'sit-seat') {
                    const spot = buildingSeats.find((s) => s.id === store.activePrompt?.targetId);
                    if (spot) {
                        audioEngine.playUiConfirm();
                        sitOnInteriorSpot(spot);
                    }
                }
                else if (store.activePrompt) {
                    const hit = stations.find((s) => s.id === store.activePrompt?.targetId);
                    if (hit)
                        hit.onActivate();
                }
            }
            if (activeInteriorId === 'personal-hq' && personalHqFloor !== 30 && personalHqFloor !== 144) {
                if (modeKeys[e.code]) {
                    audioEngine.playUiConfirm();
                    store.setHologramMode(modeKeys[e.code]);
                }
                else if (e.code === 'KeyH') {
                    audioEngine.playUiConfirm();
                    store.cycleHologramMode();
                }
            }
            if (e.code === 'KeyP') {
                store.togglePhotoMode();
            }
            if (e.code === 'KeyT') {
                audioEngine.playUiConfirm();
                const phases = [
                    { label: '06:15 GOLDEN SUNRISE', hour: 6.25 },
                    { label: '12:30 CLEAR DAYLIGHT', hour: 12.5 },
                    { label: '18:05 CRIMSON SUNSET', hour: 18.05 },
                    { label: '23:15 STARLIT NIGHT', hour: 23.25 },
                ];
                const currH = ((store.timeOfDay % 24) + 24) % 24;
                const nextIdx = currH < 6.0 ? 0 : currH < 12.0 ? 1 : currH < 17.5 ? 2 : currH < 22.8 ? 3 : 0;
                const next = phases[nextIdx];
                store.setTimeOfDay(next.hour);
                store.setRewardToast(`24H SKY: ${next.label}`);
            }
            if (e.code === 'KeyV') {
                store.setCameraPerspective(store.cameraPerspective === 'first-person' ? 'third-person' : 'first-person');
            }
            if (e.code === 'KeyR') {
                audioEngine.playUiConfirm();
                store.cycleMusicStation();
            }
            if (e.code === 'KeyL' && activeInteriorId === 'grand-cinema') {
                audioEngine.playUiConfirm();
                const nextMode = store.cinemaLightingMode === 'movie'
                    ? 'trailers'
                    : store.cinemaLightingMode === 'trailers'
                        ? 'intermission'
                        : 'movie';
                store.setCinemaLightingMode(nextMode);
                store.setRewardToast(nextMode === 'movie'
                    ? 'HOUSE LIGHTS: MOVIE MODE (DIMMED)'
                    : nextMode === 'trailers'
                        ? 'HOUSE LIGHTS: PRE-SHOW TRAILERS'
                        : 'HOUSE LIGHTS: INTERMISSION (ON)');
            }
        };
        const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
        const dom = gl.domElement;
        const onPointerDown = (e: PointerEvent) => {
            audioEngine.resume();
            draggingRef.current = true;
            lastPointerRef.current = { x: e.clientX, y: e.clientY };
        };
        const onPointerMove = (e: PointerEvent) => {
            const store = useGameStore.getState();
            const groceryOpen = useGroceryStore.getState().panelOpen;
            if (store.websiteOverlay || store.activeExhibit || store.isPaused || groceryOpen || store.selectedPlaceId || !draggingRef.current)
                return;
            const dx = e.clientX - lastPointerRef.current.x;
            const dy = e.clientY - lastPointerRef.current.y;
            lastPointerRef.current = { x: e.clientX, y: e.clientY };
            const sens = 0.004 * store.cameraSensitivity;
            camYawRef.current -= dx * sens;
            camPitchRef.current = Math.max(-0.35, Math.min(0.8, camPitchRef.current + dy * sens));
        };
        const onPointerUp = () => {
            draggingRef.current = false;
        };
        const onBlur = () => {
            keysRef.current.clear();
            draggingRef.current = false;
        };
        window.addEventListener('keydown', onDown);
        window.addEventListener('keyup', onUp);
        window.addEventListener('blur', onBlur);
        dom.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        return () => {
            window.removeEventListener('keydown', onDown);
            window.removeEventListener('keyup', onUp);
            window.removeEventListener('blur', onBlur);
            dom.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
        };
    }, [activeInteriorId, gl, stations, buildingSeats, personalHqFloor]);
    useFrame((_, rawDelta) => {
        if (!activeInteriorId)
            return;
        const dt = clampDelta(rawDelta);
        const store = useGameStore.getState();
        if (store.pendingActionTrigger !== lastActionTriggerRef.current) {
            lastActionTriggerRef.current = store.pendingActionTrigger;
            if (store.activeWorkout) {
                audioEngine.playUiConfirm();
                stopActiveWorkout();
            }
            else if (seatedSeatRef.current) {
                audioEngine.playUiConfirm();
                standUpInterior();
            }
            else if (store.activePrompt?.actionType === 'sit-seat') {
                const spot = buildingSeats.find((s) => s.id === store.activePrompt?.targetId);
                if (spot) {
                    audioEngine.playUiConfirm();
                    sitOnInteriorSpot(spot);
                }
            }
            else if (store.activePrompt) {
                const hit = stations.find((s) => s.id === store.activePrompt?.targetId);
                if (hit)
                    hit.onActivate();
            }
        }
        const keys = keysRef.current;
        let mx = 0;
        let mz = 0;
        const groceryOpen = useGroceryStore.getState().panelOpen;
        if (!store.websiteOverlay && !store.activeExhibit && !store.isPaused && !store.elevatorMoving && !groceryOpen && !store.selectedPlaceId) {
            if (keys.has('KeyW') || keys.has('ArrowUp'))
                mz -= 1;
            if (keys.has('KeyS') || keys.has('ArrowDown'))
                mz += 1;
            if (keys.has('KeyA') || keys.has('ArrowLeft'))
                mx -= 1;
            if (keys.has('KeyD') || keys.has('ArrowRight'))
                mx += 1;
            mx += store.touchMove[0];
            mz += store.touchMove[1];
        }
        if (store.interiorWaypoint && !store.elevatorMoving) {
            const wp = store.interiorWaypoint;
            if (seatedSeatRef.current)
                standUpInterior();
            if (wp.seatId) {
                const targetSeat = buildingSeats.find((s) => s.id === wp.seatId);
                if (targetSeat) {
                    sitOnInteriorSpot(targetSeat);
                }
                else {
                    posRef.current.set(wp.pos[0], wp.pos[1], wp.pos[2]);
                    yawRef.current = wp.yaw;
                    camYawRef.current = wp.yaw + Math.PI;
                }
            }
            else {
                posRef.current.set(wp.pos[0], wp.pos[1], wp.pos[2]);
                yawRef.current = wp.yaw;
                camYawRef.current = wp.yaw + Math.PI;
                camPitchRef.current = activeInteriorId === 'grand-cinema' ? -0.06 : 0.08;
            }
            speedRef.current = 0;
            store.clearInteriorWaypoint();
        }
        const fwdX = -Math.sin(camYawRef.current);
        const fwdZ = -Math.cos(camYawRef.current);
        const rightX = Math.cos(camYawRef.current);
        const rightZ = -Math.sin(camYawRef.current);
        let dx = rightX * mx - fwdX * mz;
        let dz = rightZ * mx - fwdZ * mz;
        const len = Math.hypot(dx, dz);
        if (len > 0.01) {
            dx /= len;
            dz /= len;
        }
        const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight') || store.touchSprint;
        if (store.activeWorkout) {
            if (len > 0.25 || keys.has('Space') || store.touchJump) {
                if (store.touchJump) store.setTouchJump(false);
                stopActiveWorkout();
            }
            else {
                speedRef.current = store.activeWorkout.kind === 'treadmill' ? 7.2 : 0;
                workoutTimerRef.current += dt;
                if (workoutTimerRef.current >= 4.0) {
                    workoutTimerRef.current = 0;
                    audioEngine.playUiConfirm();
                    store.completeWorkoutSet();
                }
            }
        }
        else if (seatedSeatRef.current) {
            if (len > 0.25 || keys.has('Space') || store.touchJump) {
                if (store.touchJump) store.setTouchJump(false);
                standUpInterior();
            }
            else {
                const seat = seatedSeatRef.current;
                posRef.current.set(seat.x, seat.y, seat.z);
                speedRef.current = 0;
                yawRef.current = store.cameraPerspective === 'first-person' ? camYawRef.current + Math.PI : seat.yaw;
            }
        }
        const isDreamHouse = activeInteriorId === 'personal-hq';
        const isCinema = activeInteriorId === 'grand-cinema';
        const isUni = activeInteriorId === 'open-university';
        const activeWorkoutNow = useGameStore.getState().activeWorkout;
        if (!seatedSeatRef.current && !activeWorkoutNow) {
            if (sprinting && len > 0.05 && store.isCrouching) {
                store.setCrouching(false);
            }
            const crouchingNow = useGameStore.getState().isCrouching;
            const spd = len > 0.05 ? (sprinting ? 6.5 : crouchingNow ? 2.2 : 3.8) : 0;
            speedRef.current = spd;
            const boundX = isDreamHouse
                ? DREAM_HOUSE_FOOTPRINT.halfW - 1.1
                : isCinema
                    ? CINEMA_FOOTPRINT.halfW - 1.1
                    : isUni
                        ? UNI_BUILDING.halfW - 0.65
                        : 12.8;
            const boundZMin = isDreamHouse
                ? -(DREAM_HOUSE_FOOTPRINT.halfD - 1.1)
                : isCinema
                    ? -17.8
                    : isUni
                        ? -UNI_BUILDING.halfD + 0.65
                        : -12.8;
            const boundZMax = isDreamHouse
                ? DREAM_HOUSE_FOOTPRINT.halfD - 0.8
                : isCinema
                    ? CINEMA_FOOTPRINT.halfD - 0.8
                    : isUni
                        ? UNI_BUILDING.halfD - 0.65
                        : 13.2;
            const wantX = Math.max(-boundX, Math.min(boundX, posRef.current.x + dx * spd * dt));
            const wantZ = Math.max(boundZMin, Math.min(boundZMax, posRef.current.z + dz * spd * dt));
            if (isUni && spd > 0.5) {
                const floorDoors = UNIVERSITY_FLOORS[universityFloor].rooms.flatMap((r) => r.doors);
                for (const door of floorDoors) {
                    if (door.id === 'door-lobby-south' || door.id === 'door-lobby-corridor')
                        continue;
                    if (!universityOpenDoors[door.id] && Math.hypot(wantX - door.x, wantZ - door.z) < 0.95) {
                        audioEngine.playDoorTransition();
                        store.setUniversityDoorOpen(door.id, true);
                    }
                }
            }
            const [nx, nz] = isUni
                ? resolveUniversityCollision(wantX, wantZ, PLAYER_RADIUS, universityColliders)
                : resolveInteriorCollision(wantX, wantZ, PLAYER_RADIUS);
            const targetFloorY = isCinema
                ? getCinemaFloorY(nx, nz)
                : isUni
                    ? getUniversityFloorY(universityFloor, nx, nz)
                    : 0;
            const nextY = isCinema || isUni
                ? posRef.current.y + (targetFloorY - posRef.current.y) * Math.min(1, dt * 16)
                : 0;
            posRef.current.set(nx, nextY, nz);
            if (isUni) {
                const { hudLabel } = getRoomAtPosition(universityFloor, nx, nz);
                if (hudLabel !== store.universityRoomLabel) {
                    store.setUniversityRoomLabel(hudLabel);
                    setUniRoomPos([nx, 0, nz]);
                }
            }
            if (spd > 0.4) {
                audioEngine.playFootstep(spd > 5, true);
                const targetYaw = Math.atan2(dx, dz);
                let diff = targetYaw - yawRef.current;
                while (diff > Math.PI)
                    diff -= Math.PI * 2;
                while (diff < -Math.PI)
                    diff += Math.PI * 2;
                yawRef.current += diff * Math.min(1, dt * 10);
            }
        }
        const activeSeat = seatedSeatRef.current;
        const baseY = posRef.current.y;
        const eyeHeight = baseY + (activeSeat
            ? activeSeat.seatHeight + 0.78
            : useGameStore.getState().isCrouching
                ? 1.22
                : 1.65);
        if (isCinema && activeSeat) {
            applySeatedCinemaCamera({
                camera,
                seat: activeSeat,
                perspective: store.cameraPerspective,
                yawOffset: camYawRef.current,
                pitchOffset: camPitchRef.current,
            });
            snapCameraRef.current = false;
        }
        else if (store.cameraPerspective === 'first-person') {
            resetCinemaCamera(camera);
            camera.position.set(posRef.current.x, eyeHeight, posRef.current.z);
            camera.lookAt(posRef.current.x - Math.sin(camYawRef.current) * 8, eyeHeight - Math.sin(camPitchRef.current) * 6, posRef.current.z - Math.cos(camYawRef.current) * 8);
            snapCameraRef.current = false;
        }
        else {
            resetCinemaCamera(camera);
            const dist = 3.8;
            const maxCy = isCinema ? CINEMA_FOOTPRINT.height - 1.2 : (personalHqFloor === 30 || personalHqFloor === 144) ? 7.5 : 5.2;
            const baseCamY = baseY + (activeSeat || useGameStore.getState().isCrouching ? 1.18 : 1.55);
            const camLimX = isDreamHouse
                ? DREAM_HOUSE_FOOTPRINT.halfW - 1.3
                : isCinema
                    ? CINEMA_FOOTPRINT.halfW - 1.2
                    : 12.6;
            const camLimZ = isDreamHouse
                ? DREAM_HOUSE_FOOTPRINT.halfD - 1.3
                : isCinema
                    ? CINEMA_FOOTPRINT.halfD - 1.2
                    : 12.6;
            const cx = Math.max(-camLimX, Math.min(camLimX, posRef.current.x + Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * dist));
            const cy = Math.max(baseY + 0.85, Math.min(maxCy, baseCamY + Math.sin(camPitchRef.current) * dist));
            const cz = Math.max(-camLimZ, Math.min(camLimZ, posRef.current.z + Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * dist));
            if (snapCameraRef.current) {
                if (!(isCinema && cinemaRevealRef.current > 0)) {
                    camera.position.set(cx, cy, cz);
                }
                snapCameraRef.current = false;
            }
            else {
                if (cinemaRevealRef.current > 0) {
                    cinemaRevealRef.current = Math.max(0, cinemaRevealRef.current - dt);
                }
                const lerpRate = isCinema && cinemaRevealRef.current > 0 && !draggingRef.current && len < 0.05 ? 2.6 : 12;
                camera.position.lerp(cameraScratch.set(cx, cy, cz), Math.min(1, dt * lerpRate));
            }
            const lookY = baseY + (activeSeat ? activeSeat.seatHeight + 0.75 : useGameStore.getState().isCrouching ? 1.25 : 1.7);
            camera.lookAt(posRef.current.x - Math.sin(camYawRef.current) * 1.4, lookY, posRef.current.z - Math.cos(camYawRef.current) * 1.4);
        }
        if (activeWorkoutNow) {
            const kindTitle = GYM_WORKOUT_TEXT[activeWorkoutNow.kind].title;
            if (store.activePrompt?.targetId !== activeWorkoutNow.stationId || store.activePrompt?.label !== `STOP WORKOUT · ${kindTitle}`) {
                store.setActivePrompt({
                    key: 'E',
                    label: `STOP WORKOUT · ${kindTitle}`,
                    sublabel: 'Working out · Sets count automatically every 4s · Press E or WASD to stop',
                    actionType: 'interior-station',
                    targetId: activeWorkoutNow.stationId,
                });
            }
            return;
        }
        if (activeSeat) {
            if (store.activePrompt?.actionType !== 'stand-up' || store.activePrompt?.targetId !== activeSeat.id) {
                store.setActivePrompt({
                    key: 'E',
                    label: 'STAND UP',
                    sublabel: `${activeSeat.label} · Press E or WASD`,
                    actionType: 'stand-up',
                    targetId: activeSeat.id,
                });
            }
            return;
        }
        let nearest: InteriorStation | null = null;
        let bestD = Infinity;
        for (const st of stations) {
            const maxR = st.interactRadius ?? 2.85;
            const d = Math.hypot(posRef.current.x - st.position[0], posRef.current.z - st.position[2]);
            if (d < maxR && d < bestD) {
                bestD = d;
                nearest = st;
            }
        }
        const eligibleSeats = activeInteriorId === 'grand-cinema'
            ? buildingSeats.filter((s) => Math.abs(s.y - posRef.current.y) < 0.55)
            : buildingSeats;
        const nearSeat = findNearestSeat(posRef.current.x, posRef.current.z, eligibleSeats, 2.05);
        const dSeat = nearSeat ? Math.hypot(posRef.current.x - nearSeat.x, posRef.current.z - nearSeat.z) : Infinity;
        const activeGroceryId = facilityPlace && shopForSubType(facilityPlace.subType) === 'grocery'
            ? facilityPlace.id
            : dest?.id === 'city-grocery'
                ? 'city-grocery'
                : null;
        if (activeGroceryId) {
            const gSim = getGrocerySim(activeGroceryId);
            const pq = gSim.queue.findMember('player');
            if (pq) {
                const slotPos = gSim.queue.slotFor(pq.laneIndex, pq.slotIndex);
                const dQueue = Math.hypot(posRef.current.x - slotPos.x, posRef.current.z - slotPos.z);
                if (dQueue > 6.4) {
                    gSim.queue.removeMember('player');
                    gSim.playerStage = 'browsing';
                    useGroceryStore.getState().setPlayerQueueStatus(null, -1);
                } else {
                    const qLabel = gSim.playerStage === 'scanning'
                        ? `LANE ${pq.laneIndex + 1} · SCANNING ITEMS (${gSim.playerScannedCount}/${gSim.playerTargetScanCount})`
                        : gSim.playerStage === 'ready-to-pay'
                            ? `LANE ${pq.laneIndex + 1} · PROCESSING PAYMENT`
                            : `LANE ${pq.laneIndex + 1} · IN QUEUE (SLOT ${pq.slotIndex + 1})`;
                    if (store.activePrompt?.label !== qLabel) {
                        store.setActivePrompt({
                            key: 'E',
                            label: qLabel,
                            sublabel: 'Wait for cashier scan or walk away to leave queue',
                            actionType: 'interior-station',
                            targetId: `${activeGroceryId}-lane-${pq.laneIndex + 1}`,
                        });
                    }
                    return;
                }
            }
        }
        if (nearest && (!nearSeat || bestD <= dSeat + 0.35)) {
            const nextActionType = nearest.id === 'exit-door' ? 'exit-building' : 'interior-station';
            if (store.activePrompt?.targetId !== nearest.id ||
                store.activePrompt?.label !== nearest.label ||
                store.activePrompt?.sublabel !== nearest.sublabel ||
                store.activePrompt?.actionType !== nextActionType) {
                store.setActivePrompt({
                    key: nearest.key,
                    label: nearest.label,
                    sublabel: nearest.sublabel,
                    actionType: nextActionType,
                    targetId: nearest.id,
                });
            }
        }
        else if (nearSeat) {
            if (store.activePrompt?.targetId !== nearSeat.id || store.activePrompt?.actionType !== 'sit-seat') {
                store.setActivePrompt({
                    key: 'E',
                    label: `SIT · ${nearSeat.label}`,
                    sublabel: 'Press E to sit · C to crouch',
                    actionType: 'sit-seat',
                    targetId: nearSeat.id,
                });
            }
        }
        else if (store.activePrompt) {
            store.setActivePrompt(null);
        }
    });
    if (!activeInteriorId || (!dest && !facilityPlace))
        return null;
    const isDreamHouse = dest?.id === 'personal-hq';
    const isCinema = dest?.id === 'grand-cinema';
    const isUni = dest?.id === 'open-university';
    const isNightClub = facilityPlace ? getFacilityInteriorTheme(facilityPlace) === 'nightclub' : false;
    const activeAccent = dest?.accentColor ?? facilityPlace?.accentColor ?? '#22d3ee';
    const doorZ = isDreamHouse
        ? DREAM_HOUSE_FOOTPRINT.halfD - 0.1
        : isCinema
            ? CINEMA_FOOTPRINT.halfD - 0.1
            : isUni
                ? UNI_BUILDING.halfD - 0.1
                : 13.9;
    const cinemaAmbient = cinemaLightingMode === 'movie' ? 0.1 : cinemaLightingMode === 'trailers' ? 0.22 : 0.44;
    const cinemaDir = cinemaLightingMode === 'movie' ? 0.12 : cinemaLightingMode === 'trailers' ? 0.3 : 0.85;
    const cinemaPoint = cinemaLightingMode === 'movie' ? 0.9 : cinemaLightingMode === 'trailers' ? 3.2 : 9.2;
    const cinemaQuality = getCinemaQualityConfig(quality);
    return (<group>
      {!isCinema && <CityBackdrop />}
      {!isUni && (<RoomLighting shadowMapSize={isCinema ? cinemaQuality.shadowMapSize : quality === 'LOW' ? 512 : quality === 'MEDIUM' ? 1024 : 2048} accent={isCinema ? '#fbbf24' : activeAccent} warm={isNightClub ? '#c4b5fd' : '#ffe3bd'} ambient={isCinema ? cinemaAmbient : isDreamHouse && (personalHqFloor === 30 || personalHqFloor === 144) ? 0.65 : isNightClub ? 0.24 : 0.42} ceilingHeight={isCinema ? CINEMA_FOOTPRINT.height : isDreamHouse ? (personalHqFloor === 25 ? 5.0 : 5.8) : isNightClub ? 7.2 : 6} halfSpan={isDreamHouse ? 24 : isCinema ? 18 : 15} dirIntensity={isCinema ? cinemaDir : isNightClub ? 0.5 : 1.1} pointIntensity={isCinema ? cinemaPoint : isNightClub ? 6 : undefined}/>)}

      {(!isUni || universityFloor === 0) && (<group position={[0, 0, doorZ]}>
          <mesh position={[0, 1.85, 0]}>
            <boxGeometry args={[isUni ? 2.6 : 4.6, isUni ? 2.5 : 3.7, 0.08]}/>
            <meshPhysicalMaterial color="#93c5fd" transparent opacity={0.3} roughness={0.05} depthWrite={false}/>
          </mesh>
          <SignBoard text="EXIT TO FREECITY" position={[0, isUni ? 3.2 : 4.3, -0.2]} rotation={[0, Math.PI, 0]} width={4.6} height={0.9} color="#ffc23a"/>
        </group>)}

      {stations
            .filter((st) => !st.hideFloorRing)
            .map((st) => (<mesh key={st.id} position={[st.position[0], st.position[1] + 0.03, st.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.05, 1.32, 24]}/>
            <meshBasicMaterial color={st.id === 'exit-door' ? '#94a3b8' : activeAccent} transparent opacity={0.75} side={THREE.DoubleSide}/>
          </mesh>))}

      {dest ? (dest.id === 'personal-hq' ? (<PersonalHQInterior floor={personalHqFloor} hologramMode={hologramMode}/>) : dest.id === 'social-hub' ? (<SocialHubInterior />) : SIGNATURE_LANDMARK_IDS.has(dest.id) ? (<SignatureLandmarkInterior dest={dest} floor={landmarkFloor}/>) : (<SpecializedInteriors dest={dest} playerPos={uniRoomPos}/>)) : facilityPlace ? (facilityPlace.id === 'fac-luxury-car-rental' ? <MeridianInterior /> : <FacilityInteriorScene place={facilityPlace}/>) : null}
      {(dest || facilityPlace) && <HeroInteriorGltfLayer placeId={dest ? dest.id : facilityPlace!.id} />}

      <PlayerAvatar visible={cameraPerspective !== 'first-person'} speedRef={speedRef} groundedRef={groundedRef} yawRef={yawRef} posRef={posRef} crouching={isCrouching} seated={seatedPose.seated} seatHeight={seatedPose.seatHeight}/>
      <InteriorSpeechBubbles />
    </group>);
}
