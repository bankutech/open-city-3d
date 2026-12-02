import type { StateCreator } from 'zustand';
import type { TrackLevel } from '../../audio/trackCatalog';
import type { MusicStationId } from '../../audio/MusicComposer';
import type { TrophyLevel } from '../../config/dreamHouseData';
import type { BuildingDestination, DistrictId } from '../../config/destinations';
import type { ParkedVehicleSpec, VehicleClass } from '../../config/cityLayout';
import type { TurnSignalState } from '../../vehicles/vehicleLighting';
import type { GymWorkoutKind } from '../../economy/gymWorkouts';
import type { RideTimeline } from '../../interiors/elevatorRide';
import type { LandmarkFloor } from '../../interiors/landmarks/landmarkPrograms';
import type { NpcDialogueState } from '../../social/npcDialogue';

export type { GymWorkoutKind };

export interface ElevatorRideState {
    kind: 'hq' | 'facility';
    label: string;
    timeline: RideTimeline;
    startedAt: number;
}

export type ExhibitInspectionTarget =
    | { kind: 'skill'; id: string }
    | { kind: 'project'; id: string }
    | { kind: 'award'; id: string }
    | { kind: 'cert'; id: string };

export interface InteriorWaypoint {
    pos: [number, number, number];
    yaw: number;
    seatId?: string;
}

export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';
export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'heavy-rain' | 'fog' | 'storm';
export type CameraPerspective = 'third-person' | 'first-person' | 'aerial' | 'cinematic';
export type PersonalHqFloor = number;
export type HologramMode = 'overview' | 'stack' | 'projects' | 'honors';
export type TowerClimbMode = 'none' | 'climbing' | 'deck';
export type CinemaLightingMode = 'movie' | 'trailers' | 'intermission';
export type CinemaScreenMode = 'feature' | 'dusk-reel' | 'storm-cut' | 'countdown';

export interface ActiveWorkoutState {
    kind: GymWorkoutKind;
    stationId: string;
    exitPos: [number, number, number];
    startedAt: number;
}

export const HOLOGRAM_MODES: readonly HologramMode[] = ['overview', 'stack', 'projects', 'honors'];

export interface ActivePrompt {
    key: string;
    label: string;
    sublabel?: string;
    actionType:
        | 'enter-building'
        | 'enter-vehicle'
        | 'interior-station'
        | 'exit-building'
        | 'ride-attraction'
        | 'climb-tower'
        | 'sit-seat'
        | 'stand-up'
        | 'talk-npc'
        | 'inspect-place'
        | 'board-express'
        | 'exit-express'
        | 'stash-bags';
    targetId: string;
}

export interface AirportAnnouncement {
    flight: string;
    gate: string;
    destination: string;
    text: string;
    expiresAt: number;
}

export interface VehicleRuntimeState extends ParkedVehicleSpec {
    vx: number;
    vz: number;
    speed: number;
    steerAngle: number;
    occupied: boolean;
    headlights: boolean;
}

export interface InteriorOverlayPayload {
    title: string;
    subtitle: string;
    kind:
        | 'portfolio-section'
        | 'youtube'
        | 'project-lab'
        | 'ai-lab'
        | 'gaming'
        | 'cinema'
        | 'university'
        | 'social'
        | 'soundstage'
        | 'website';
    section?: 'about' | 'resume' | 'skills' | 'projects' | 'education' | 'contact' | 'all';
    projectId?: string;
    url?: string;
}

export function isCityAudioMutedForVideo(state: {
    activeInteriorId: string | null;
    websiteOverlay: InteriorOverlayPayload | null;
}): boolean {
    return (
        state.activeInteriorId === 'grand-cinema' ||
        state.websiteOverlay?.kind === 'cinema' ||
        state.websiteOverlay?.kind === 'youtube'
    );
}

export interface GameState {
    introPlaying: boolean;
    isPaused: boolean;
    isMapOpen: boolean;
    webglContextLost: boolean;
    reducedCameraMotion: boolean;
    tutorialDismissed: boolean;
    onboardingStep: number;
    transitionLabel: string | null;
    activeInteriorId: string | null;
    personalHqFloor: PersonalHqFloor;
    facilityFloor: number;
    hologramMode: HologramMode;
    elevatorMoving: boolean;
    elevatorRide: ElevatorRideState | null;
    websiteOverlay: InteriorOverlayPayload | null;
    activeExhibit: ExhibitInspectionTarget | null;
    skillLevelOverrides: Record<string, TrophyLevel>;
    interiorWaypoint: InteriorWaypoint | null;
    visitedLandmarks: string[];
    collectedTokens: string[];
    favorites: string[];
    recentPlaces: string[];
    rewardToast: string | null;
    airportAnnouncement: AirportAnnouncement | null;
    ridingFerris: boolean;
    boatingActive: boolean;
    swimmingActive: boolean;
    surfingActive: boolean;
    swimTubeId: string | null;
    slidingWaterSlide: boolean;
    helicopterActive: boolean;
    helicopterAltitude: number;
    helicopterSpeedKmh: number;
    towerClimbMode: TowerClimbMode;
    towerAltitude: number;
    photoMode: boolean;
    isCrouching: boolean;
    seatedLabel: string | null;
    activeWorkout: ActiveWorkoutState | null;
    workoutSetsCompleted: number;
    cinemaLightingMode: CinemaLightingMode;
    cinemaCurtainsOpen: boolean;
    cinemaScreenMode: CinemaScreenMode;
    cinemaMuted: boolean;
    cinemaHasSnacks: boolean;
    universityFloor: 0 | 1 | 2;
    universityRoomLabel: string;
    socialHubFloor: 1 | 2 | 3 | 4;
    socialHubRoomLabel: string;
    landmarkFloor: LandmarkFloor;
    landmarkFloorLabel: string;
    universityOpenDoors: Record<string, boolean>;
    playerPos: [number, number, number];
    playerYaw: number;
    playerSpeed: number;
    playerGrounded: boolean;
    cameraPerspective: CameraPerspective;
    cameraYaw: number;
    cameraPitch: number;
    cameraZoom: number;
    currentDistrict: DistrictId;
    currentStreet: string;
    vehicles: Record<string, VehicleRuntimeState>;
    activeVehicleId: string | null;
    vehicleSpeedKmh: number;
    vehicleGear: string;
    headlightsOn: boolean;
    turnSignal: TurnSignalState;
    playerCash: number;
    bankBalance: number;
    bankLog: string[];
    wantedLevel: number;
    unpaidFines: number;
    policePursuitActive: boolean;
    stolenLoot: number;
    evadeSecondsRemaining: number;
    pursuitAlert: string | null;
    activePrompt: ActivePrompt | null;
    selectedPlaceId: string | null;
    activeNpcDialogue: NpcDialogueState | null;
    gpsDestinationId: string | null;
    gpsRoutePoints: [number, number][];
    gpsDistanceMeters: number;
    gpsEtaSeconds: number;
    timeOfDay: number;
    autoTimeCycle: boolean;
    syncRealTime: boolean;
    weather: WeatherType;
    wetness: number;
    quality: GraphicsQuality;
    autoQuality: boolean;
    shadowsEnabled: boolean;
    reflectionsEnabled: boolean;
    antiAliasing: boolean;
    motionBlur: boolean;
    renderScale: number;
    renderDistance: number;
    fpsLimit: number;
    cameraSensitivity: number;
    masterVolume: number;
    musicVolume: number;
    ambienceVolume: number;
    sfxVolume: number;
    muted: boolean;
    trackMusicLevel: TrackLevel;
    musicStation: MusicStationId;
    fps: number;
    touchMove: [number, number];
    touchSprint: boolean;
    touchBrake: boolean;
    touchJump: boolean;
    touchClimb: number;
    pendingJumpTrigger: number;
    pendingActionTrigger: number;
    pendingVehicleToggle: number;
    teleportTarget: {
        pos: [number, number, number];
        playerYaw?: number;
        cameraYaw?: number;
    } | null;
    finishIntro: () => void;
    setPaused: (paused: boolean) => void;
    setMapOpen: (open: boolean) => void;
    setWebglContextLost: (lost: boolean) => void;
    setReducedCameraMotion: (enabled: boolean) => void;
    setTutorialDismissed: (dismissed: boolean) => void;
    setOnboardingStep: (step: number) => void;
    setCameraPerspective: (mode: CameraPerspective) => void;
    setPlayerPose: (
        pos: [number, number, number],
        yaw: number,
        speed: number,
        grounded: boolean,
        district: DistrictId,
        street: string,
    ) => void;
    setCameraAngles: (yaw: number, pitch: number, zoom?: number) => void;
    resetCamera: () => void;
    returnToCentralPlaza: () => void;
    setActivePrompt: (prompt: ActivePrompt | null) => void;
    setSelectedPlaceId: (placeId: string | null) => void;
    setActiveNpcDialogue: (dialogue: NpcDialogueState | null) => void;
    enterBuilding: (destId: string) => void;
    exitBuilding: () => void;
    setPersonalHqFloor: (floor: PersonalHqFloor) => void;
    rideElevatorTo: (floor: PersonalHqFloor) => void;
    rideFacilityElevatorTo: (floor: number) => void;
    takeFacilityStairsTo: (floor: number) => void;
    setHologramMode: (mode: HologramMode) => void;
    cycleHologramMode: () => void;
    collectToken: (tokenId: string, label?: string) => void;
    setVisitedLandmarks: (ids: string[]) => void;
    toggleFavoritePlace: (placeId: string) => void;
    recordRecentPlace: (placeId: string) => void;
    setRewardToast: (msg: string | null) => void;
    setAirportAnnouncement: (announcement: AirportAnnouncement | null) => void;
    setRidingFerris: (riding: boolean) => void;
    setBoatingActive: (boating: boolean) => void;
    setSwimmingActive: (swimming: boolean) => void;
    setSurfingActive: (surfing: boolean) => void;
    toggleSurfing: () => void;
    setSwimTubeId: (id: string | null) => void;
    setSlidingWaterSlide: (sliding: boolean) => void;
    startWorkout: (kind: GymWorkoutKind, stationId: string, exitPos: [number, number, number]) => void;
    stopWorkout: () => void;
    completeWorkoutSet: () => void;
    setHelicopterActive: (active: boolean) => void;
    setHelicopterTelemetry: (altitude: number, speedKmh: number) => void;
    launchHelicopterFromDreamHouse: () => void;
    landHelicopterAtDreamHouse: () => void;
    setTowerClimb: (mode: TowerClimbMode, altitude?: number) => void;
    setPhotoMode: (enabled: boolean) => void;
    togglePhotoMode: () => void;
    openWebsiteOverlay: (payload: InteriorOverlayPayload | null) => void;
    setActiveExhibit: (exhibit: ExhibitInspectionTarget | null) => void;
    setSkillLevelOverride: (skillId: string, level: TrophyLevel) => void;
    navigateDreamHouseRoom: (floor: PersonalHqFloor, pos: [number, number, number], yaw: number) => void;
    navigateCinemaSpot: (pos: [number, number, number], yaw: number, seatId?: string) => void;
    setCinemaLightingMode: (mode: CinemaLightingMode) => void;
    toggleCinemaCurtains: () => void;
    setCinemaScreenMode: (mode: CinemaScreenMode) => void;
    toggleCinemaMuted: () => void;
    toggleCinemaSnacks: () => void;
    rideUniversityFloor: (floor: 0 | 1 | 2, method: 'elevator' | 'stairs', pos?: [number, number, number], yaw?: number) => void;
    rideSocialHubFloor: (floor: 1 | 2 | 3 | 4, method: 'elevator' | 'stairs', pos?: [number, number, number], yaw?: number) => void;
    rideLandmarkFloor: (floor: LandmarkFloor, method: 'elevator' | 'stairs') => void;
    setLandmarkFloorLabel: (label: string) => void;
    setSocialHubRoomLabel: (label: string) => void;
    navigateUniversityRoom: (floor: 0 | 1 | 2, pos: [number, number, number], yaw: number) => void;
    toggleUniversityDoor: (doorId: string) => void;
    setUniversityDoorOpen: (doorId: string, open: boolean) => void;
    setUniversityRoomLabel: (label: string) => void;
    clearInteriorWaypoint: () => void;
    enterVehicle: (vehicleId: string) => void;
    exitVehicle: () => void;
    updateVehiclePose: (vehicleId: string, pos: [number, number, number], yaw: number, speed: number, steerAngle: number) => void;
    toggleHeadlights: () => void;
    setTurnSignal: (signal: TurnSignalState) => void;
    toggleTurnSignal: (mode: 'left' | 'right' | 'hazard') => void;
    spawnOrWarpVehicleNearPlayer: (vClass: VehicleClass) => void;
    depositCash: (amount: number) => void;
    withdrawCash: (amount: number) => void;
    spendCash: (amount: number, label?: string) => boolean;
    robBank: (bankName: string) => void;
    reportCrime: (reason: string, minWanted?: number) => void;
    escalateWanted: () => void;
    tickWantedEvade: (dt: number) => void;
    setPursuitAlert: (alert: string | null) => void;
    clearWanted: (escaped: boolean) => void;
    arrestPlayer: () => void;
    setGpsDestination: (destId: string | null) => void;
    setGpsRoute: (points: [number, number][], distanceMeters: number, etaSeconds: number) => void;
    fastTravelTo: (dest: BuildingDestination) => void;
    fastTravelToCoords: (pos: [number, number, number], playerYaw?: number) => void;
    clearTeleport: () => void;
    setTimeOfDay: (hours: number) => void;
    setAutoTimeCycle: (auto: boolean) => void;
    setSyncRealTime: (sync: boolean) => void;
    setWeather: (weather: WeatherType) => void;
    setWetness: (wetness: number) => void;
    applyQualityPreset: (quality: GraphicsQuality, fromAuto?: boolean) => void;
    updateSettings: (partial: Partial<GameState>) => void;
    resetSettings: () => void;
    resetProgress: () => void;
    setMusicStation: (station: MusicStationId) => void;
    cycleMusicStation: () => void;
    setFps: (fps: number) => void;
    setTouchMove: (x: number, y: number) => void;
    setTouchSprint: (v: boolean) => void;
    setTouchBrake: (v: boolean) => void;
    setTouchJump: (v: boolean) => void;
    setTouchClimb: (v: number) => void;
    triggerJump: () => void;
    setCrouching: (crouching: boolean) => void;
    toggleCrouch: () => void;
    setSeatedLabel: (label: string | null) => void;
    triggerAction: () => void;
    triggerVehicleToggle: () => void;
}

export type GameSliceCreator<TSlice extends Partial<GameState>> = StateCreator<GameState, [], [], TSlice>;
