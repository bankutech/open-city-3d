import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  BUILDING_DESTINATIONS,
  type BuildingDestination,
  type DistrictId,
} from '../config/destinations';
import { computePlaceExitPose, getCityPlaceById } from '../config/cityPlaces';
import { canEnterPlaceInterior } from '../config/placeActions';
import {
  getSurfaceHeight,
  INITIAL_PARKED_VEHICLES,
  type ParkedVehicleSpec,
  type VehicleClass,
} from '../config/cityLayout';
import { resolveWorldMovement } from '../physics/cityCollision';
import {
  DREAM_HOUSE_HELIPAD_POS,
  HARBOR_HELIPAD_POS,
  liveActiveVehicle,
  liveHelicopterPose,
} from '../vehicles/liveMotion';
import { getNextStation, type MusicStationId } from '../audio/MusicComposer';
import { recordServerLandmarkVisit } from '../utils/apiClient';
import type { NpcDialogueState } from '../social/npcDialogue';
import type { TrophyLevel } from '../config/dreamHouseData';
import {
  LANDMARK_FLOOR_INFO,
  LANDMARK_FLOOR_SPAWNS,
  LANDMARK_PROGRAMS,
  type LandmarkFloor,
} from '../interiors/landmarks/landmarkPrograms';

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
/** Dream House supports floors 1..144 (with Ground Showcase 1F, Executive Skill Labs 25F, and Helipad Skydecks 30F & 144F). */
export type PersonalHqFloor = number;
export type HologramMode = 'overview' | 'stack' | 'projects' | 'honors';
export type TowerClimbMode = 'none' | 'climbing' | 'deck';
export type GymWorkoutKind = 'treadmill' | 'squat' | 'weights' | 'boxing';
export interface ActiveWorkoutState {
  kind: GymWorkoutKind;
  stationId: string;
  exitPos: [number, number, number];
  startedAt: number;
}
export type CinemaLightingMode = 'movie' | 'trailers' | 'intermission';
export type CinemaScreenMode = 'feature' | 'dusk-reel' | 'storm-cut' | 'countdown';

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
    | 'inspect-place';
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

export interface GameState {

  introPlaying: boolean;
  isPaused: boolean;
  isMapOpen: boolean;
  transitionLabel: string | null;
  activeInteriorId: string | null;
  personalHqFloor: PersonalHqFloor;
  facilityFloor: number;
  hologramMode: HologramMode;
  elevatorMoving: boolean;
  websiteOverlay: InteriorOverlayPayload | null;
  activeExhibit: ExhibitInspectionTarget | null;
  skillLevelOverrides: Record<string, TrophyLevel>;
  interiorWaypoint: InteriorWaypoint | null;
  visitedLandmarks: string[];
  collectedTokens: string[];
  rewardToast: string | null;
  airportAnnouncement: AirportAnnouncement | null;
  ridingFerris: boolean;
  boatingActive: boolean;
  swimmingActive: boolean;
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

  playerCash: number;
  bankBalance: number;
  bankLog: string[];
  wantedLevel: number;
  /** Unpaid police fines in dollars. Paid at a police station or court. */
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
  gameTimeScale: number;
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
  musicStation: MusicStationId;
  fps: number;

  touchMove: [number, number];
  touchSprint: boolean;
  touchBrake: boolean;
  touchClimb: number;
  pendingActionTrigger: number;
  pendingVehicleToggle: number;
  teleportTarget: { pos: [number, number, number]; playerYaw?: number; cameraYaw?: number } | null;

  finishIntro: () => void;
  setPaused: (paused: boolean) => void;
  setMapOpen: (open: boolean) => void;
  setCameraPerspective: (mode: CameraPerspective) => void;
  setPlayerPose: (pos: [number, number, number], yaw: number, speed: number, grounded: boolean, district: DistrictId, street: string) => void;
  setCameraAngles: (yaw: number, pitch: number, zoom?: number) => void;
  setActivePrompt: (prompt: ActivePrompt | null) => void;
  setSelectedPlaceId: (placeId: string | null) => void;
  setActiveNpcDialogue: (dialogue: NpcDialogueState | null) => void;
  enterBuilding: (destId: string) => void;
  exitBuilding: () => void;
  setPersonalHqFloor: (floor: PersonalHqFloor) => void;
  rideElevatorTo: (floor: PersonalHqFloor) => void;
  rideFacilityElevatorTo: (floor: number) => void;
  setHologramMode: (mode: HologramMode) => void;
  cycleHologramMode: () => void;
  collectToken: (tokenId: string, label?: string) => void;
  setVisitedLandmarks: (ids: string[]) => void;
  setRewardToast: (msg: string | null) => void;
  setAirportAnnouncement: (announcement: AirportAnnouncement | null) => void;
  setRidingFerris: (riding: boolean) => void;
  setBoatingActive: (boating: boolean) => void;
  setSwimmingActive: (swimming: boolean) => void;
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
  rideUniversityFloor: (
    floor: 0 | 1 | 2,
    method: 'elevator' | 'stairs',
    pos?: [number, number, number],
    yaw?: number,
  ) => void;
  rideSocialHubFloor: (
    floor: 1 | 2 | 3 | 4,
    method: 'elevator' | 'stairs',
    pos?: [number, number, number],
    yaw?: number,
  ) => void;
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
  spawnOrWarpVehicleNearPlayer: (vClass: VehicleClass) => void;

  depositCash: (amount: number) => void;
  withdrawCash: (amount: number) => void;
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
  setGameTimeScale: (scale: number) => void;
  setWeather: (weather: WeatherType) => void;
  setWetness: (wetness: number) => void;

  applyQualityPreset: (quality: GraphicsQuality, fromAuto?: boolean) => void;
  updateSettings: (partial: Partial<GameState>) => void;
  setMusicStation: (station: MusicStationId) => void;
  cycleMusicStation: () => void;
  setFps: (fps: number) => void;

  setTouchMove: (x: number, y: number) => void;
  setTouchSprint: (v: boolean) => void;
  setTouchBrake: (v: boolean) => void;
  setTouchClimb: (v: number) => void;
  setCrouching: (crouching: boolean) => void;
  toggleCrouch: () => void;
  setSeatedLabel: (label: string | null) => void;
  triggerAction: () => void;
  triggerVehicleToggle: () => void;
}

const initialVehicles: Record<string, VehicleRuntimeState> = {};
for (const v of INITIAL_PARKED_VEHICLES) {
  initialVehicles[v.id] = {
    ...v,
    vx: 0,
    vz: 0,
    speed: 0,
    steerAngle: 0,
    occupied: false,
    headlights: false,
  };
}

const autoStartRequested =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('autostart') === '1';

type DevWindow = Window & { __freecity?: { store: typeof useGameStore; getState: () => GameState } };

function installDevBridge(store: typeof useGameStore): void {
  if (typeof window === 'undefined') return;
  (window as DevWindow).__freecity = { store, getState: () => store.getState() };
}

export const useGameStore = create<GameState>()(
  persist(
  (set, get) => ({
  introPlaying: !autoStartRequested,
  isPaused: false,
  isMapOpen: false,
  transitionLabel: null,
  activeInteriorId: null,
  personalHqFloor: 1,
  facilityFloor: 1,
  hologramMode: 'overview',
  elevatorMoving: false,
  websiteOverlay: null,
  activeExhibit: null,
  skillLevelOverrides: {},
  interiorWaypoint: null,
  visitedLandmarks: [],
  collectedTokens: [],
  rewardToast: null,
  airportAnnouncement: null,
  ridingFerris: false,
  boatingActive: false,
  swimmingActive: false,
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
  cinemaLightingMode: 'movie',
  cinemaCurtainsOpen: true,
  cinemaScreenMode: 'feature',
  cinemaMuted: false,
  cinemaHasSnacks: false,
  universityFloor: 0,
  universityRoomLabel: 'Main Lobby · Ground Floor',
  socialHubFloor: 1,
  socialHubRoomLabel: 'Reception Lobby · Floor 1',
  landmarkFloor: 1,
  landmarkFloorLabel: 'Ground Floor · Arrival Atrium',
  universityOpenDoors: {},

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

  vehicles: initialVehicles,
  activeVehicleId: null,
  vehicleSpeedKmh: 0,
  vehicleGear: 'N',
  headlightsOn: true,

  activePrompt: null,
  selectedPlaceId: null,
  activeNpcDialogue: null,
  gpsDestinationId: null,
  gpsRoutePoints: [],
  gpsDistanceMeters: 0,
  gpsEtaSeconds: 0,

  timeOfDay: 16.65,
  autoTimeCycle: true,
  syncRealTime: false,
  gameTimeScale: 1,
  weather: 'clear',
  wetness: 0.05,

  quality: 'HIGH',
  autoQuality: true,
  shadowsEnabled: true,
  reflectionsEnabled: false,
  antiAliasing: true,
  motionBlur: false,
  renderScale: 1,
  renderDistance: 780,
  fpsLimit: 60,
  cameraSensitivity: 1.0,
  masterVolume: 0.65,
  musicVolume: 0.55,
  ambienceVolume: 0.7,
  sfxVolume: 0.85,
  muted: false,
  musicStation: 'skyline-lofi',
  fps: 60,

  touchMove: [0, 0],
  touchSprint: false,
  touchBrake: false,
  touchClimb: 0,
  pendingActionTrigger: 0,
  pendingVehicleToggle: 0,
  teleportTarget: null,

  playerCash: 1500,
  bankBalance: 12500,
  bankLog: ['ATM ONLINE · CARD READY'],
  wantedLevel: 0,
  unpaidFines: 0,
  policePursuitActive: false,
  stolenLoot: 0,
  evadeSecondsRemaining: 0,
  pursuitAlert: null,

  finishIntro: () =>
    set({
      introPlaying: false,
      cameraPerspective: 'third-person',
      cameraYaw: 0,
      cameraPitch: 0.06,
      cameraZoom: 7.2,
    }),

  setPaused: (isPaused) => set({ isPaused }),
  setMapOpen: (isMapOpen) => set({ isMapOpen }),
  setSelectedPlaceId: (selectedPlaceId) => set({ selectedPlaceId }),
  setCameraPerspective: (cameraPerspective) => set({ cameraPerspective }),

  setPlayerPose: (playerPos, playerYaw, playerSpeed, playerGrounded, currentDistrict, currentStreet) =>
    set({ playerPos, playerYaw, playerSpeed, playerGrounded, currentDistrict, currentStreet }),

  setCameraAngles: (cameraYaw, cameraPitch, cameraZoom) =>
    set((s) => ({
      cameraYaw,
      cameraPitch,
      cameraZoom: cameraZoom !== undefined ? cameraZoom : s.cameraZoom,
    })),

  setActivePrompt: (activePrompt) => set({ activePrompt }),
  setActiveNpcDialogue: (activeNpcDialogue) => set({ activeNpcDialogue }),

  enterBuilding: (destId) => {
    if (get().transitionLabel) return;
    const dest = BUILDING_DESTINATIONS.find((d) => d.id === destId);
    const place = dest ? undefined : getCityPlaceById(destId);
    if (!dest && (!place || !canEnterPlaceInterior(place))) return;
    const entryId = dest ? dest.id : place!.id;
    const entryName = dest ? dest.name : place!.name;
    set({
      transitionLabel: `ENTERING ${entryName.toUpperCase()}`,
      selectedPlaceId: null,
      activePrompt: null,
      activeNpcDialogue: null,
      activeExhibit: null,
      interiorWaypoint: null,
      isMapOpen: false,
      isPaused: false,
    });
    globalThis.setTimeout(() => {
      set((s) => {
        const nextVehicles =
          s.activeVehicleId && s.vehicles[s.activeVehicleId]
            ? {
                ...s.vehicles,
                [s.activeVehicleId]: { ...s.vehicles[s.activeVehicleId], occupied: false, speed: 0 },
              }
            : s.vehicles;
        return {
          activeInteriorId: entryId,
          personalHqFloor: 1,
          facilityFloor: 1,
          elevatorMoving: false,
          transitionLabel: null,
          activePrompt: null,
          activeVehicleId: null,
          vehicles: nextVehicles,
          ridingFerris: false,
          boatingActive: false,
          swimmingActive: false,
          swimTubeId: null,
          slidingWaterSlide: false,
          helicopterActive: false,
          towerClimbMode: 'none',
          touchClimb: 0,
          isCrouching: false,
          seatedLabel: null,
          activeWorkout: null,
          ...(entryId === 'grand-cinema'
            ? {
                cinemaLightingMode: 'movie' as const,
                cinemaCurtainsOpen: true,
                cinemaMuted: false,
                cinemaHasSnacks: false,
              }
            : {}),
          ...(entryId === 'open-university'
            ? {
                universityFloor: 0 as const,
                universityRoomLabel: 'Main Lobby · Ground Floor',
                universityOpenDoors: {},
              }
            : {}),
          ...(entryId === 'social-hub'
            ? {
                socialHubFloor: 1 as const,
                socialHubRoomLabel: 'Reception Lobby · Floor 1',
              }
            : {}),
          ...(entryId && LANDMARK_PROGRAMS[entryId]
            ? {
                landmarkFloor: 1 as const,
                landmarkFloorLabel: 'Ground Floor · Arrival Atrium',
              }
            : {}),
          visitedLandmarks:
            dest && !s.visitedLandmarks.includes(dest.id)
              ? [...s.visitedLandmarks, dest.id]
              : s.visitedLandmarks,
        };
      });
      if (dest) void recordServerLandmarkVisit(dest.id);
    }, 450);
  },

  exitBuilding: () => {
    if (get().transitionLabel) return;
    const { activeInteriorId } = get();
    const dest = BUILDING_DESTINATIONS.find((d) => d.id === activeInteriorId);
    const place = dest ? undefined : getCityPlaceById(activeInteriorId);
    set({
      transitionLabel: 'RETURNING TO OPEN CITY',
      websiteOverlay: null,
      activeExhibit: null,
      interiorWaypoint: null,
      selectedPlaceId: null,
      activePrompt: null,
    });
    globalThis.setTimeout(() => {
      let ex = 0;
      let ez = 58;
      let outwardAngle = 0;
      if (dest) {
        ex = dest.position[0] + dest.entranceOffset[0] * 1.32;
        ez = dest.position[2] + dest.entranceOffset[1] * 1.32;
        outwardAngle = Math.atan2(ex - dest.position[0], ez - dest.position[2]);
      } else if (place) {
        const pose = computePlaceExitPose(place);
        ex = pose.pos[0];
        ez = pose.pos[2];
        outwardAngle = pose.yaw;
      }
      set({
        activeInteriorId: null,
        transitionLabel: null,
        activePrompt: null,
        selectedPlaceId: null,
        activeVehicleId: null,
        ridingFerris: false,
        boatingActive: false,
        swimmingActive: false,
        swimTubeId: null,
        slidingWaterSlide: false,
        helicopterActive: false,
        towerClimbMode: 'none',
        touchClimb: 0,
        isCrouching: false,
        seatedLabel: null,
        activeWorkout: null,
        teleportTarget: {
          pos: [ex, 0.25, ez],
          playerYaw: outwardAngle,
          cameraYaw: outwardAngle,
        },
      });
    }, 380);
  },

  setPersonalHqFloor: (personalHqFloor) => {
    const clamped = Math.max(1, Math.min(144, Math.round(personalHqFloor || 1)));
    set({ personalHqFloor: clamped });
  },

  rideElevatorTo: (rawTarget) => {
    const targetFloor = Math.max(1, Math.min(144, Math.round(rawTarget || 1)));
    if (get().elevatorMoving || get().personalHqFloor === targetFloor) return;
    const label =
      targetFloor === 144
        ? 'ELEVATOR · ASCENDING TO 144F PINNACLE HELIPAD'
        : targetFloor === 30
          ? 'ELEVATOR · ASCENDING TO ROOFTOP TERRACE (30F)'
          : targetFloor === 25
            ? 'ELEVATOR · MOVING TO 25F SKILL LABS'
            : targetFloor === 1
              ? 'ELEVATOR · DESCENDING TO 1F MAIN FOYER'
              : `ELEVATOR · MOVING TO FLOOR ${targetFloor} OF 144`;
    set({
      elevatorMoving: true,
      activeExhibit: null,
      transitionLabel: label,
    });
    globalThis.setTimeout(() => {
      set({
        personalHqFloor: targetFloor,
        elevatorMoving: false,
        transitionLabel: null,
      });
    }, 950);
  },

  rideFacilityElevatorTo: (rawTarget) => {
    const targetFloor = Math.max(1, Math.round(rawTarget || 1));
    if (get().elevatorMoving || get().facilityFloor === targetFloor) return;
    set({
      elevatorMoving: true,
      transitionLabel:
        targetFloor === 1
          ? 'LIFT · DESCENDING TO 1F GROUND EXIT'
          : `LIFT · MOVING TO FLOOR ${targetFloor}`,
    });
    globalThis.setTimeout(() => {
      set({
        facilityFloor: targetFloor,
        elevatorMoving: false,
        transitionLabel: null,
      });
    }, 650);
  },

  setHologramMode: (hologramMode) => set({ hologramMode }),
  cycleHologramMode: () =>
    set((s) => {
      const idx = HOLOGRAM_MODES.indexOf(s.hologramMode);
      return { hologramMode: HOLOGRAM_MODES[(idx + 1) % HOLOGRAM_MODES.length] };
    }),
  collectToken: (tokenId, label) =>
    set((s) => {
      if (s.collectedTokens.includes(tokenId)) return s;
      const next = [...s.collectedTokens, tokenId];
      const rewardToast =
        next.length >= 8
          ? `ALL 8 DEV TOKENS COLLECTED · EXECUTIVE TURBO UNLOCKED!`
          : `DEV TOKEN ${next.length}/8 · ${label ?? 'COLLECTED'}`;
      return { collectedTokens: next, rewardToast };
    }),
  setVisitedLandmarks: (ids) =>
    set((s) => ({
      visitedLandmarks: Array.from(new Set([...s.visitedLandmarks, ...ids])),
    })),
  setRewardToast: (rewardToast) => set({ rewardToast }),
  setAirportAnnouncement: (airportAnnouncement) => set({ airportAnnouncement }),
  setRidingFerris: (ridingFerris) =>
    set({ ridingFerris, activePrompt: null, activeNpcDialogue: null, isCrouching: false, seatedLabel: null }),
  setBoatingActive: (boatingActive) =>
    set({ boatingActive, swimmingActive: false, swimTubeId: null, slidingWaterSlide: false, activePrompt: null, activeNpcDialogue: null, isCrouching: false, seatedLabel: null }),
  setSwimmingActive: (swimmingActive) =>
    set((s) => (s.swimmingActive === swimmingActive ? s : { swimmingActive })),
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
  stopWorkout: () =>
    set((s) => (s.activeWorkout ? { activeWorkout: null } : s)),
  completeWorkoutSet: () =>
    set((s) => {
      const next = s.workoutSetsCompleted + 1;
      const label =
        s.activeWorkout?.kind === 'treadmill'
          ? 'CARDIO SPRINT SET'
          : s.activeWorkout?.kind === 'squat'
            ? 'BARBELL SQUAT SET'
            : s.activeWorkout?.kind === 'boxing'
              ? 'HEAVY BAG COMBO SET'
              : 'DUMBBELL CURL SET';
      return {
        workoutSetsCompleted: next,
        rewardToast: `${label} #${next} COMPLETE · FITNESS UP!`,
      };
    }),
  setHelicopterActive: (helicopterActive) =>
    set({
      helicopterActive,
      towerClimbMode: 'none',
      touchClimb: 0,
      activePrompt: null,
      activeNpcDialogue: null,
      isCrouching: false,
      seatedLabel: null,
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
      ridingFerris: false,
      boatingActive: false,
      towerClimbMode: 'none',
      isCrouching: false,
      seatedLabel: null,
      touchClimb: 0,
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
      helicopterActive: false,
      towerClimbMode: 'none',
      helicopterSpeedKmh: 0,
      touchClimb: 0,
      activePrompt: null,
      interiorWaypoint: { pos: [0, 0, 5.2], yaw: Math.PI },
    });
  },
  setPhotoMode: (photoMode) => set({ photoMode }),
  togglePhotoMode: () => set((s) => ({ photoMode: !s.photoMode })),

  openWebsiteOverlay: (websiteOverlay) => set({ websiteOverlay }),
  setActiveExhibit: (activeExhibit) => set({ activeExhibit }),
  setSkillLevelOverride: (skillId, level) =>
    set((s) => ({
      skillLevelOverrides: { ...s.skillLevelOverrides, [skillId]: level },
    })),
  navigateDreamHouseRoom: (floor, pos, yaw) => {
    const currFloor = get().personalHqFloor;
    if (currFloor === floor) {
      set({
        activeExhibit: null,
        interiorWaypoint: { pos, yaw },
      });
      return;
    }
    set({
      elevatorMoving: true,
      activeExhibit: null,
      transitionLabel:
        floor === 30
          ? 'MOVING TO ROOFTOP SKY TERRACE'
          : floor === 25
            ? 'MOVING TO LEVEL 2 SKILL LABS'
            : 'MOVING TO GROUND FLOOR GALLERY',
    });
    globalThis.setTimeout(() => {
      set({
        personalHqFloor: floor,
        elevatorMoving: false,
        transitionLabel: null,
        interiorWaypoint: { pos, yaw },
      });
    }, 550);
  },
  navigateCinemaSpot: (pos, yaw, seatId) =>
    set({
      activeExhibit: null,
      interiorWaypoint: { pos, yaw, seatId },
    }),
  setCinemaLightingMode: (cinemaLightingMode) => set({ cinemaLightingMode }),
  toggleCinemaCurtains: () => set((s) => ({ cinemaCurtainsOpen: !s.cinemaCurtainsOpen })),
  setCinemaScreenMode: (cinemaScreenMode) => set({ cinemaScreenMode }),
  toggleCinemaMuted: () => set((s) => ({ cinemaMuted: !s.cinemaMuted })),
  toggleCinemaSnacks: () =>
    set((s) => {
      const next = !s.cinemaHasSnacks;
      return {
        cinemaHasSnacks: next,
        rewardToast: next
          ? 'POPCORN & LARGE SODA READY · ENJOY THE FILM!'
          : 'SNACK COMBO RETURNED TO CONCESSIONS',
      };
    }),
  rideUniversityFloor: (floor, method, pos = [13.5, 0, 0], yaw = -Math.PI / 2) => {
    const curr = get().universityFloor;
    if (curr === floor || get().elevatorMoving) return;
    const floorTitle = floor === 0 ? 'GROUND FLOOR' : floor === 1 ? 'FLOOR 1 · LIBRARY' : 'FLOOR 2 · FACULTY';
    set({
      elevatorMoving: true,
      activePrompt: null,
      transitionLabel:
        method === 'elevator' ? `ELEVATOR ARRIVING · ${floorTitle}` : `STAIRWELL · ${floorTitle}`,
    });
    globalThis.setTimeout(() => {
      set({
        universityFloor: floor,
        universityRoomLabel:
          floor === 0
            ? 'Stairwell & Elevator · Ground Floor'
            : floor === 1
              ? 'Central Corridor · Floor 1'
              : 'Faculty Corridor · Floor 2',
        elevatorMoving: false,
        transitionLabel: null,
        interiorWaypoint: { pos, yaw },
      });
    }, method === 'elevator' ? 620 : 380);
  },
  rideSocialHubFloor: (floor, method, pos, yaw) => {
    const curr = get().socialHubFloor;
    if (curr === floor || get().elevatorMoving) return;
    const labels: Record<number, string> = {
      1: 'FLOOR 1 · RECEPTION LOBBY',
      2: 'FLOOR 2 · CONTENT STUDIOS',
      3: 'FLOOR 3 · BRAND & ANALYTICS',
      4: 'FLOOR 4 · EXECUTIVE & ROOFTOP',
    };
    const spawn = pos ?? [10.4, 0, 0];
    const spawnYaw = yaw ?? -Math.PI / 2;
    set({
      elevatorMoving: true,
      activePrompt: null,
      transitionLabel:
        method === 'elevator'
          ? `ELEVATOR · ARRIVING AT ${labels[floor]}`
          : `STAIRWELL · ${labels[floor]}`,
    });
    globalThis.setTimeout(
      () => {
        set({
          socialHubFloor: floor,
          socialHubRoomLabel: labels[floor],
          elevatorMoving: false,
          transitionLabel: null,
          interiorWaypoint: { pos: floor === 1 ? [0, 0, 10.6] : spawn, yaw: floor === 1 ? Math.PI : spawnYaw },
        });
        void import('../audio/AudioEngine').then((m) => m.audioEngine.playElevatorChime());
      },
      method === 'elevator' ? 640 : 380,
    );
  },
  setSocialHubRoomLabel: (socialHubRoomLabel) => set({ socialHubRoomLabel }),

  rideLandmarkFloor: (floor, method) => {
    const curr = get().landmarkFloor;
    if (curr === floor || get().elevatorMoving) return;
    const spawn = LANDMARK_FLOOR_SPAWNS[floor];
    set({
      elevatorMoving: true,
      activePrompt: null,
      transitionLabel:
        method === 'elevator'
          ? `ELEVATOR · ARRIVING AT FLOOR ${floor} · ${LANDMARK_FLOOR_INFO[floor].name.toUpperCase()}`
          : `STAIRWELL · FLOOR ${floor} · ${LANDMARK_FLOOR_INFO[floor].name.toUpperCase()}`,
    });
    globalThis.setTimeout(
      () => {
        set({
          landmarkFloor: floor,
          landmarkFloorLabel: `Floor ${floor} · ${LANDMARK_FLOOR_INFO[floor].name}`,
          elevatorMoving: false,
          transitionLabel: null,
          interiorWaypoint: { pos: spawn.pos, yaw: spawn.yaw },
        });
        void import('../audio/AudioEngine').then((m) => m.audioEngine.playElevatorChime());
      },
      method === 'elevator' ? 640 : 380,
    );
  },
  setLandmarkFloorLabel: (landmarkFloorLabel) => set({ landmarkFloorLabel }),

  navigateUniversityRoom: (floor, pos, yaw) => {
    const curr = get().universityFloor;
    if (curr === floor) {
      set({
        activeExhibit: null,
        interiorWaypoint: { pos, yaw },
      });
      return;
    }
    const floorTitle = floor === 0 ? 'GROUND FLOOR' : floor === 1 ? 'FLOOR 1' : 'FLOOR 2';
    set({
      elevatorMoving: true,
      activeExhibit: null,
      transitionLabel: `OPEN UNIVERSITY · ${floorTitle}`,
    });
    globalThis.setTimeout(() => {
      set({
        universityFloor: floor,
        elevatorMoving: false,
        transitionLabel: null,
        interiorWaypoint: { pos, yaw },
      });
    }, 520);
  },
  toggleUniversityDoor: (doorId) =>
    set((s) => ({
      universityOpenDoors: {
        ...s.universityOpenDoors,
        [doorId]: !s.universityOpenDoors[doorId],
      },
    })),
  setUniversityDoorOpen: (doorId, open) =>
    set((s) => ({
      universityOpenDoors: {
        ...s.universityOpenDoors,
        [doorId]: open,
      },
    })),
  setUniversityRoomLabel: (universityRoomLabel) => set({ universityRoomLabel }),
  clearInteriorWaypoint: () => set({ interiorWaypoint: null }),

  enterVehicle: (vehicleId) => {
    const v = get().vehicles[vehicleId];
    if (!v) return;
    set((s) => ({
      activeVehicleId: vehicleId,
      cameraPerspective: 'third-person',
      activePrompt: null,
      activeNpcDialogue: null,
      vehicles: {
        ...s.vehicles,
        [vehicleId]: { ...s.vehicles[vehicleId], occupied: true, headlights: s.timeOfDay >= 17.5 || s.timeOfDay <= 6.5 },
      },
    }));
  },

  exitVehicle: () => {
    const { activeVehicleId, vehicles } = get();
    if (!activeVehicleId) return;
    const v = vehicles[activeVehicleId];

    const live = liveActiveVehicle.activeId === activeVehicleId ? liveActiveVehicle : null;
    const vx = live ? live.position.x : v.position[0];
    const vy = live ? live.position.y : v.position[1];
    const vz = live ? live.position.z : v.position[2];
    const vyaw = live ? live.yaw : v.yaw;
    const sideOffset = 2.6;
    const rawExitX = vx - Math.cos(vyaw) * sideOffset;
    const rawExitZ = vz + Math.sin(vyaw) * sideOffset;
    const [exitX, exitZ] = resolveWorldMovement(rawExitX, rawExitZ, 0.6, vy);
    set((s) => ({
      activeVehicleId: null,
      vehicleSpeedKmh: 0,
      vehicleGear: 'N',
      teleportTarget: {
        pos: [exitX, vy + 0.15, exitZ],
        playerYaw: vyaw,
        cameraYaw: vyaw + Math.PI,
      },
      vehicles: {
        ...s.vehicles,
        [activeVehicleId]: { ...s.vehicles[activeVehicleId], occupied: false, speed: 0 },
      },
    }));
  },

  updateVehiclePose: (vehicleId, position, yaw, speed, steerAngle) =>
    set((s) => {
      if (
        !Number.isFinite(position[0]) ||
        !Number.isFinite(position[1]) ||
        !Number.isFinite(position[2]) ||
        !Number.isFinite(yaw) ||
        !Number.isFinite(speed) ||
        !Number.isFinite(steerAngle)
      ) {
        return s;
      }
      const prev = s.vehicles[vehicleId];
      if (!prev) return s;

      const kmh = Math.round(Math.abs(speed) * 3.6);
      const gear = speed < -0.5 ? 'R' : kmh < 2 ? 'N' : kmh < 30 ? '1' : kmh < 60 ? '2' : kmh < 95 ? '3' : kmh < 130 ? '4' : '5';
      const unchangedPose =
        prev.position[0] === position[0] &&
        prev.position[1] === position[1] &&
        prev.position[2] === position[2] &&
        prev.yaw === yaw &&
        prev.speed === speed &&
        prev.steerAngle === steerAngle;

      if (unchangedPose) {
        if (!prev.occupied || (s.vehicleSpeedKmh === kmh && s.vehicleGear === gear)) return s;
        return { vehicleSpeedKmh: kmh, vehicleGear: gear };
      }

      const nextVehicles = {
        ...s.vehicles,
        [vehicleId]: {
          ...prev,
          position: [position[0], position[1], position[2]] as [number, number, number],
          yaw,
          speed,
          steerAngle,
        },
      };
      if (!prev.occupied) return { vehicles: nextVehicles };
      return {
        vehicles: nextVehicles,
        vehicleSpeedKmh: kmh,
        vehicleGear: gear,
      };
    }),

  toggleHeadlights: () =>
    set((s) => {
      const next = !s.headlightsOn;
      if (!s.activeVehicleId) return { headlightsOn: next };
      const v = s.vehicles[s.activeVehicleId];
      return {
        headlightsOn: next,
        vehicles: {
          ...s.vehicles,
          [s.activeVehicleId]: { ...v, headlights: next },
        },
      };
    }),

  spawnOrWarpVehicleNearPlayer: (vClass) => {
    const { vehicles, playerPos, playerYaw, activeVehicleId } = get();
    const match = Object.values(vehicles).find((v) => v.vehicleClass === vClass) ?? Object.values(vehicles)[0];
    if (!match) return;
    const [spawnX, spawnZ] = resolveWorldMovement(
      playerPos[0] + Math.sin(playerYaw) * 5.5,
      playerPos[2] + Math.cos(playerYaw) * 5.5,
      2.0,
      playerPos[1],
    );
    const spawnY = getSurfaceHeight(spawnX, spawnZ, playerPos[1]) + 0.08;
    const nextVehicles = { ...vehicles };
    if (activeVehicleId && nextVehicles[activeVehicleId]) {
      nextVehicles[activeVehicleId] = { ...nextVehicles[activeVehicleId], occupied: false, speed: 0 };
    }
    nextVehicles[match.id] = {
      ...match,
      position: [spawnX, spawnY, spawnZ],
      yaw: playerYaw,
      speed: 0,
      occupied: true,
    };
    set({
      activeInteriorId: null,
      websiteOverlay: null,
      isMapOpen: false,
      isPaused: false,
      activeVehicleId: match.id,
      vehicles: nextVehicles,
    });
  },

  depositCash: (amount) =>
    set((s) => {
      if (amount <= 0 || s.playerCash < amount) {
        return { rewardToast: 'INSUFFICIENT POCKET CASH' };
      }
      return {
        playerCash: s.playerCash - amount,
        bankBalance: s.bankBalance + amount,
        bankLog: [`DEPOSIT +$${amount.toLocaleString()} · OK`, ...s.bankLog].slice(0, 4),
        rewardToast: `ATM DEPOSIT +$${amount.toLocaleString()}`,
      };
    }),

  withdrawCash: (amount) =>
    set((s) => {
      if (amount <= 0 || s.bankBalance < amount) {
        return { rewardToast: 'INSUFFICIENT BANK FUNDS' };
      }
      return {
        bankBalance: s.bankBalance - amount,
        playerCash: s.playerCash + amount,
        bankLog: [`WITHDRAW -$${amount.toLocaleString()} · OK`, ...s.bankLog].slice(0, 4),
        rewardToast: `ATM CASH DISPENSED +$${amount.toLocaleString()}`,
      };
    }),

  robBank: (bankName) =>
    set((s) => {
      const loot = 2500;
      const nextWanted = Math.min(3, Math.max(2, s.wantedLevel + 1));
      return {
        playerCash: s.playerCash + loot,
        stolenLoot: s.stolenLoot + loot,
        wantedLevel: nextWanted,
        policePursuitActive: true,
        evadeSecondsRemaining: 18,
        pursuitAlert: `${bankName.toUpperCase()} HEIST · POLICE DISPATCHED!`,
        bankLog: [`ALARM TRIGGERED AT ${bankName.toUpperCase()}`, ...s.bankLog].slice(0, 4),
        rewardToast: `VAULT BREACHED +$${loot.toLocaleString()} · EVADE POLICE!`,
        selectedPlaceId: null,
      };
    }),

  reportCrime: (reason, minWanted = 1) =>
    set((s) => {
      const nextWanted = Math.min(3, Math.max(minWanted, s.wantedLevel));
      return {
        wantedLevel: nextWanted,
        policePursuitActive: true,
        evadeSecondsRemaining: 18,
        pursuitAlert: `${reason.toUpperCase()} · UNITS RESPONDING`,
      };
    }),

  escalateWanted: () =>
    set((s) => ({
      wantedLevel: Math.min(3, Math.max(s.wantedLevel, 2) + (s.wantedLevel < 3 ? 1 : 0)),
      evadeSecondsRemaining: 18,
      pursuitAlert: 'SUSPECT RESISTING · LEVEL 3 INTERCEPTOR PURSUIT!',
    })),

  tickWantedEvade: (dt) => {
    const s = get();
    if (!s.policePursuitActive) return;
    const rem = Math.max(0, s.evadeSecondsRemaining - dt);
    if (rem <= 0) {
      get().clearWanted(true);
      return;
    }
    set({
      evadeSecondsRemaining: rem,
      pursuitAlert: `EVADING PURSUIT · CLEAR IN ${Math.ceil(rem)}S`,
    });
  },

  setPursuitAlert: (pursuitAlert) => set({ pursuitAlert }),

  clearWanted: (escaped) =>
    set((s) => ({
      wantedLevel: 0,
      policePursuitActive: false,
      evadeSecondsRemaining: 0,
      pursuitAlert: null,
      stolenLoot: 0,
      rewardToast: escaped
        ? `ESCAPED FREECITY PD · KEPT $${s.stolenLoot.toLocaleString()}`
        : 'WANTED CLEARED · BAIL PAID',
    })),

  arrestPlayer: () =>
    set((s) => {
      const nextVehicles = { ...s.vehicles };
      if (s.activeVehicleId && nextVehicles[s.activeVehicleId]) {
        nextVehicles[s.activeVehicleId] = {
          ...nextVehicles[s.activeVehicleId],
          occupied: false,
          speed: 0,
        };
      }
      const lootPenalty = s.stolenLoot;
      const fine = 250;
      return {
        wantedLevel: 0,
        policePursuitActive: false,
        evadeSecondsRemaining: 0,
        pursuitAlert: null,
        stolenLoot: 0,
        playerCash: Math.max(0, s.playerCash - lootPenalty),
        unpaidFines: s.unpaidFines + fine,
        activeVehicleId: null,
        activeInteriorId: null,
        selectedPlaceId: null,
        vehicles: nextVehicles,
        teleportTarget: { pos: [99, 0.2, 41], playerYaw: 0 },
        rewardToast: `BUSTED BY FREECITY PD · LOOT SEIZED (-$${lootPenalty.toLocaleString()}) · FINE $${fine} UNPAID`,
      };
    }),

  setGpsDestination: (gpsDestinationId) =>
    set(
      gpsDestinationId
        ? { gpsDestinationId }
        : { gpsDestinationId: null, gpsRoutePoints: [], gpsDistanceMeters: 0, gpsEtaSeconds: 0 },
    ),
  setGpsRoute: (gpsRoutePoints, gpsDistanceMeters, gpsEtaSeconds) =>
    set({ gpsRoutePoints, gpsDistanceMeters, gpsEtaSeconds }),

  fastTravelTo: (dest) => {
    const ex = dest.position[0] + dest.entranceOffset[0] * 1.24;
    const ez = dest.position[2] + dest.entranceOffset[1] * 1.24;
    const dx = dest.position[0] - ex;
    const dz = dest.position[2] - ez;
    set({
      isMapOpen: false,
      isPaused: false,
      activeInteriorId: null,
      websiteOverlay: null,
      activeNpcDialogue: null,
      activeVehicleId: null,
      ridingFerris: false,
      boatingActive: false,
      swimmingActive: false,
      swimTubeId: null,
      slidingWaterSlide: false,
      helicopterActive: false,
      towerClimbMode: 'none',
      touchClimb: 0,
      gpsDestinationId: null,
      gpsRoutePoints: [],
      gpsDistanceMeters: 0,
      gpsEtaSeconds: 0,
      teleportTarget: {
        pos: [ex, 0.22, ez],
        playerYaw: Math.atan2(dx, dz),
        cameraYaw: Math.atan2(-dx, -dz),
      },
    });
  },

  fastTravelToCoords: (pos, playerYaw = Math.PI) => {
    set({
      isMapOpen: false,
      isPaused: false,
      activeInteriorId: null,
      websiteOverlay: null,
      activeNpcDialogue: null,
      activeVehicleId: null,
      ridingFerris: false,
      boatingActive: false,
      swimmingActive: false,
      swimTubeId: null,
      slidingWaterSlide: false,
      helicopterActive: false,
      towerClimbMode: 'none',
      touchClimb: 0,
      gpsDestinationId: null,
      gpsRoutePoints: [],
      gpsDistanceMeters: 0,
      gpsEtaSeconds: 0,
      teleportTarget: {
        pos,
        playerYaw,
        cameraYaw: playerYaw + Math.PI,
      },
    });
  },

  clearTeleport: () => set({ teleportTarget: null }),

  setTimeOfDay: (timeOfDay) => set({ timeOfDay: ((timeOfDay % 24) + 24) % 24, syncRealTime: false }),
  setAutoTimeCycle: (autoTimeCycle) => set({ autoTimeCycle }),
  setSyncRealTime: (syncRealTime) => {
    if (syncRealTime) {
      const d = new Date();
      const realHours = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
      set({ syncRealTime: true, timeOfDay: realHours });
    } else {
      set({ syncRealTime: false });
    }
  },
  setGameTimeScale: (scale) =>
    set({
      gameTimeScale: Math.max(0.1, Math.min(20, scale)),
      syncRealTime: false,
      autoTimeCycle: true,
    }),
  setWeather: (weather) => set({ weather }),
  setWetness: (wetness) => set({ wetness }),

  applyQualityPreset: (quality, fromAuto = false) => {
    const presets: Record<GraphicsQuality, Partial<GameState>> = {
      LOW: {
        quality: 'LOW',
        shadowsEnabled: false,
        reflectionsEnabled: false,
        antiAliasing: false,
        motionBlur: false,
        renderScale: 0.75,
        renderDistance: 520,
      },
      MEDIUM: {
        quality: 'MEDIUM',
        shadowsEnabled: true,
        reflectionsEnabled: false,
        antiAliasing: true,
        motionBlur: false,
        renderScale: 0.9,
        renderDistance: 720,
      },
      HIGH: {
        quality: 'HIGH',
        shadowsEnabled: true,
        reflectionsEnabled: false,
        antiAliasing: true,
        motionBlur: false,
        renderScale: 1.0,
        renderDistance: 780,
      },
      ULTRA: {
        quality: 'ULTRA',
        shadowsEnabled: true,
        reflectionsEnabled: true,
        antiAliasing: true,
        motionBlur: true,
        renderScale: 1.15,
        renderDistance: 1050,
      },
    };
    set({ ...presets[quality], autoQuality: fromAuto ? get().autoQuality : false });
  },

  updateSettings: (partial) => set(partial),
  setMusicStation: (musicStation) => set({ musicStation }),
  cycleMusicStation: () => set((s) => ({ musicStation: getNextStation(s.musicStation) })),
  setFps: (fps) => set({ fps }),

  setTouchMove: (x, y) => set({ touchMove: [x, y] }),
  setTouchSprint: (touchSprint) => set({ touchSprint }),
  setTouchBrake: (touchBrake) => set({ touchBrake }),
  setTouchClimb: (touchClimb) => set({ touchClimb }),
  setCrouching: (isCrouching) => set({ isCrouching }),
  toggleCrouch: () => set((s) => ({ isCrouching: !s.isCrouching })),
  setSeatedLabel: (seatedLabel) => set({ seatedLabel }),
  triggerAction: () => set((s) => ({ pendingActionTrigger: s.pendingActionTrigger + 1 })),
  triggerVehicleToggle: () => set((s) => ({ pendingVehicleToggle: s.pendingVehicleToggle + 1 })),
  }),
  {
    name: 'open-city-settings',
    version: 1,
    storage: createJSONStorage(() => {
      try {
        const probe = '__open_city_probe__';
        window.localStorage.setItem(probe, '1');
        window.localStorage.removeItem(probe);
        return window.localStorage;
      } catch {
        const memory = new Map<string, string>();
        return {
          get length() {
            return memory.size;
          },
          clear: () => memory.clear(),
          getItem: (key: string) => memory.get(key) ?? null,
          key: (index: number) => Array.from(memory.keys())[index] ?? null,
          removeItem: (key: string) => {
            memory.delete(key);
          },
          setItem: (key: string, value: string) => {
            memory.set(key, value);
          },
        } satisfies Storage;
      }
    }),

    partialize: (s) => ({
      quality: s.quality,
      autoQuality: s.autoQuality,
      shadowsEnabled: s.shadowsEnabled,
      reflectionsEnabled: s.reflectionsEnabled,
      antiAliasing: s.antiAliasing,
      motionBlur: s.motionBlur,
      renderScale: s.renderScale,
      renderDistance: s.renderDistance,
      fpsLimit: s.fpsLimit,
      cameraSensitivity: s.cameraSensitivity,
      autoTimeCycle: s.autoTimeCycle,
      syncRealTime: s.syncRealTime,
      gameTimeScale: s.gameTimeScale,
      masterVolume: s.masterVolume,
      musicVolume: s.musicVolume,
      ambienceVolume: s.ambienceVolume,
      sfxVolume: s.sfxVolume,
      muted: s.muted,
      musicStation: s.musicStation,
      visitedLandmarks: s.visitedLandmarks,
      collectedTokens: s.collectedTokens,
      skillLevelOverrides: s.skillLevelOverrides,
    }),
    merge: (persisted, current) => sanitizePersistedSettings(persisted, current),
  },
  ),
);

// Development-only handle so automated playtests can enter a building and read the HUD.
if (import.meta.env.DEV) installDevBridge(useGameStore);

const VALID_QUALITIES = new Set<GraphicsQuality>(['LOW', 'MEDIUM', 'HIGH', 'ULTRA']);
const VALID_MUSIC_STATIONS = new Set<MusicStationId>([
  'skyline-lofi',
  'coastal-synth',
  'rain-jazz',
  'ambient-pulse',
  'off',
]);

function clampFinite(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function sanitizePersistedSettings(persisted: unknown, current: GameState): GameState {
  if (!persisted || typeof persisted !== 'object' || Array.isArray(persisted)) {
    return current;
  }
  const raw = persisted as Record<string, unknown>;
  const quality = VALID_QUALITIES.has(raw.quality as GraphicsQuality)
    ? (raw.quality as GraphicsQuality)
    : current.quality;
  const musicStation = VALID_MUSIC_STATIONS.has(raw.musicStation as MusicStationId)
    ? (raw.musicStation as MusicStationId)
    : current.musicStation;

  const rawVisited = Array.isArray(raw.visitedLandmarks)
    ? raw.visitedLandmarks.filter((v): v is string => typeof v === 'string' && v.length <= 64).slice(0, 24)
    : current.visitedLandmarks;
  const rawTokens = Array.isArray(raw.collectedTokens)
    ? raw.collectedTokens.filter((v): v is string => typeof v === 'string' && v.length <= 64).slice(0, 24)
    : current.collectedTokens;
  const rawOverrides: Record<string, TrophyLevel> = {};
  if (raw.skillLevelOverrides && typeof raw.skillLevelOverrides === 'object' && !Array.isArray(raw.skillLevelOverrides)) {
    for (const [k, v] of Object.entries(raw.skillLevelOverrides as Record<string, unknown>)) {
      if (k.length <= 48 && (v === 1 || v === 2 || v === 3 || v === 4)) {
        rawOverrides[k] = v;
      }
    }
  }

  return {
    ...current,
    skillLevelOverrides: rawOverrides,
    quality,
    autoQuality: readBoolean(raw.autoQuality, current.autoQuality),
    shadowsEnabled: readBoolean(raw.shadowsEnabled, current.shadowsEnabled),
    reflectionsEnabled: readBoolean(raw.reflectionsEnabled, current.reflectionsEnabled),
    antiAliasing: readBoolean(raw.antiAliasing, current.antiAliasing),
    motionBlur: readBoolean(raw.motionBlur, current.motionBlur),
    renderScale: clampFinite(raw.renderScale, 0.5, 2.0, current.renderScale),
    renderDistance: Math.round(clampFinite(raw.renderDistance, 180, 1200, current.renderDistance)),
    fpsLimit: Math.round(clampFinite(raw.fpsLimit, 30, 144, current.fpsLimit)),
    cameraSensitivity: clampFinite(raw.cameraSensitivity, 0.2, 3.0, current.cameraSensitivity),
    autoTimeCycle: readBoolean(raw.autoTimeCycle, current.autoTimeCycle),
    syncRealTime: readBoolean(raw.syncRealTime, current.syncRealTime),
    gameTimeScale: clampFinite(raw.gameTimeScale, 0.1, 20, current.gameTimeScale),
    masterVolume: clampFinite(raw.masterVolume, 0, 1, current.masterVolume),
    musicVolume: clampFinite(raw.musicVolume, 0, 1, current.musicVolume),
    ambienceVolume: clampFinite(raw.ambienceVolume, 0, 1, current.ambienceVolume),
    sfxVolume: clampFinite(raw.sfxVolume, 0, 1, current.sfxVolume),
    muted: readBoolean(raw.muted, current.muted),
    musicStation,
    visitedLandmarks: rawVisited,
    collectedTokens: rawTokens,
  };
}
