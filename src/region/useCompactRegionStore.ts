import { create } from 'zustand';
import type { RegionService, ServiceId } from './compactRegion';
import {
  LIFT_BUILDINGS,
  LIFT_BUILDING_IDS,
  canEnterLift,
  canExitLift,
  createElevator,
  floorLocalY,
  getLiftWorldPose,
  requestFloor,
  type ElevatorState,
  type LiftBuildingId,
  type LiftId,
} from './elevatorBank';
import { regionHeight } from './compactRegion';
import {
  getDisembarkPose,
  getSurfaceSpawnForStop,
  type PlayerLevel,
  type RegionCameraView,
  type RegionTrainTelemetry,
  type SeatSide,
} from './regionRuntime';

export interface ActiveJourney {
  serviceId: ServiceId;
  origin: number;
  destination: number;
  seat: SeatSide;
  view: RegionCameraView;
}

export interface NavTarget {
  id: string;
  name: string;
  city: string;
  x: number;
  z: number;
}

export type TimeOfDay = 'golden' | 'daylight' | 'dusk';

export interface NearbyNpcInfo {
  id: string;
  name: string;
  role: string;
  line: string;
}

export interface NpcStats {
  total: number;
  visible: number;
  animated: number;
  modelsLoaded: number;
}

export interface CompactRegionState {
  playerPos: [number, number, number];
  playerYaw: number;
  playerPitch: number;
  playerLevel: PlayerLevel;
  activeStopIndex: number | null;
  journey: ActiveJourney | null;
  reducedMotion: boolean;
  lowGraphics: boolean;
  streamSiteGlbs: boolean;
  stationDrawerOpen: boolean;
  selectedPlatformService: ServiceId;
  selectedPlatformStop: number;
  timeScale: number;
  timeOffset: number;
  toast: string | null;
  telemetry: Record<ServiceId, RegionTrainTelemetry | null>;
  loadedSiteCount: number;
  loadedSiteBytes: number;
  activeInteriorLights: number;
  doorOpenRatio: Record<ServiceId, number>;
  navTarget: NavTarget | null;
  timeOfDay: TimeOfDay;
  audioMuted: boolean;
  lifts: Record<LiftId, ElevatorState>;
  liftBanks: Record<LiftBuildingId, Record<LiftId, ElevatorState>>;
  activeLiftBuilding: LiftBuildingId;
  insideLift: LiftId | null;
  activeBuildingFloor: number;
  nearbyNpc: NearbyNpcInfo | null;
  npcStats: NpcStats;
  npcGreetNonce: number;
  setPlayerPose: (pos: [number, number, number], yaw: number, pitch?: number) => void;
  setNearbyNpc: (info: NearbyNpcInfo | null) => void;
  setNpcStats: (stats: NpcStats) => void;
  greetNearbyNpc: () => boolean;
  clearNpcGreet: () => void;
  cycleTimeOfDay: () => void;
  toggleAudioMuted: () => void;
  setLiftState: (id: LiftId, state: ElevatorState, buildingId?: LiftBuildingId) => void;
  setActiveLiftBuilding: (buildingId: LiftBuildingId) => void;
  setActiveBuildingFloor: (floor: number) => void;
  callLift: (id: LiftId, floor?: number, buildingId?: LiftBuildingId) => void;
  enterLift: (id: LiftId, buildingId?: LiftBuildingId) => boolean;
  selectLiftFloor: (floor: number) => boolean;
  exitLift: () => boolean;
  visitLiftBuilding: (buildingId: LiftBuildingId) => boolean;
  visitPersonalHqLifts: () => boolean;
  setPlayerLevel: (level: PlayerLevel, stopIndex?: number | null) => void;
  setTelemetry: (serviceId: ServiceId, t: RegionTrainTelemetry) => void;
  setDoorOpenRatio: (serviceId: ServiceId, ratio: number) => void;
  setLoadedSiteStats: (count: number, bytes: number) => void;
  setActiveInteriorLights: (count: number) => void;
  setNavTarget: (target: NavTarget | null) => void;
  setToast: (msg: string | null) => void;
  toggleReducedMotion: () => void;
  toggleLowGraphics: () => void;
  toggleStreamSiteGlbs: () => void;
  setStationDrawerOpen: (open: boolean) => void;
  setTimeScale: (scale: number) => void;
  nudgeTimeOffset: (deltaS: number) => void;
  setView: (view: RegionCameraView) => void;
  cycleView: () => void;
  setSeat: (seat: SeatSide) => void;
  setDestination: (stopIndex: number) => void;
  boardTrain: (service: RegionService, stopIndex: number, destination?: number, seat?: SeatSide) => boolean;
  disembarkTrain: (service: RegionService) => boolean;
  moveToStationPlatform: (service: RegionService, stopIndex: number) => boolean;
  exitPlatformToSurface: (service: RegionService, stopIndex: number) => boolean;
}

const VIEW_ORDER: RegionCameraView[] = ['window', 'interior', 'cinematic'];

function createInitialBanks(): Record<LiftBuildingId, Record<LiftId, ElevatorState>> {
  const out = {} as Record<LiftBuildingId, Record<LiftId, ElevatorState>>;
  for (const id of LIFT_BUILDING_IDS) {
    const spec = LIFT_BUILDINGS[id];
    out[id] = {
      A: createElevator(spec.floors, spec.startFloorA),
      B: createElevator(spec.floors, spec.startFloorB),
    };
  }
  return out;
}

const initialBanks = createInitialBanks();

export const useCompactRegionStore = create<CompactRegionState>((set, get) => ({
  playerPos: [-1100, 3.2, -110],
  playerYaw: 0,
  playerPitch: 0,
  playerLevel: 'surface',
  activeStopIndex: 0,
  journey: null,
  reducedMotion: false,
  lowGraphics: false,
  streamSiteGlbs: true,
  stationDrawerOpen: false,
  selectedPlatformService: 'T2',
  selectedPlatformStop: 0,
  timeScale: 1,
  timeOffset: 0,
  toast: null,
  telemetry: { T1: null, T2: null },
  loadedSiteCount: 0,
  loadedSiteBytes: 0,
  activeInteriorLights: 0,
  doorOpenRatio: { T1: 0, T2: 0 },
  navTarget: null,
  timeOfDay: 'golden',
  audioMuted: false,
  lifts: initialBanks['personal-hq'],
  liftBanks: initialBanks,
  activeLiftBuilding: 'personal-hq',
  insideLift: null,
  activeBuildingFloor: 1,
  nearbyNpc: null,
  npcStats: { total: 0, visible: 0, animated: 0, modelsLoaded: 0 },
  npcGreetNonce: 0,

  setPlayerPose: (pos, yaw, pitch) =>
    set((s) => ({ playerPos: pos, playerYaw: yaw, playerPitch: pitch ?? s.playerPitch })),

  setNearbyNpc: (nearbyNpc) => set({ nearbyNpc }),

  setNpcStats: (npcStats) => set({ npcStats }),

  greetNearbyNpc: () => {
    const npc = get().nearbyNpc;
    if (!npc || get().journey || get().insideLift) return false;
    set((s) => ({
      npcGreetNonce: s.npcGreetNonce + 1,
      toast: `${npc.name} (${npc.role}): "${npc.line}"`,
    }));
    return true;
  },

  clearNpcGreet: () => set({ npcGreetNonce: 0 }),

  cycleTimeOfDay: () =>
    set((s) => {
      const order: TimeOfDay[] = ['golden', 'daylight', 'dusk'];
      const next = order[(order.indexOf(s.timeOfDay) + 1) % order.length];
      return { timeOfDay: next };
    }),

  toggleAudioMuted: () => set((s) => ({ audioMuted: !s.audioMuted })),

  setLiftState: (id, state, buildingId) =>
    set((s) => {
      const bId = buildingId ?? s.activeLiftBuilding;
      const updatedBank = { ...s.liftBanks[bId], [id]: state };
      const liftBanks = { ...s.liftBanks, [bId]: updatedBank };
      return bId === s.activeLiftBuilding
        ? { liftBanks, lifts: updatedBank }
        : { liftBanks };
    }),

  setActiveLiftBuilding: (buildingId) =>
    set((s) => ({
      activeLiftBuilding: buildingId,
      lifts: s.liftBanks[buildingId],
    })),

  setActiveBuildingFloor: (activeBuildingFloor) => set({ activeBuildingFloor }),

  callLift: (id, floor, buildingId) => {
    const bId = buildingId ?? get().activeLiftBuilding;
    const target = floor ?? get().activeBuildingFloor;
    const prev = get().liftBanks[bId][id];
    const next = requestFloor(prev, target);
    if (next !== prev) {
      get().setLiftState(id, next, bId);
      set({ toast: `Calling ${LIFT_BUILDINGS[bId].name} Lift ${id} to floor ${target === 1 ? 'G' : target}...` });
    } else if (prev.floor === target && prev.phase === 'idle') {
      set({ toast: `Lift ${id} is already open on floor ${target === 1 ? 'G' : target}.` });
    }
  },

  enterLift: (id, buildingId) => {
    const { liftBanks, activeLiftBuilding, activeBuildingFloor, journey, playerPos } = get();
    const bId = buildingId ?? activeLiftBuilding;
    if (journey) return false;
    const check = canEnterLift(liftBanks[bId][id], activeBuildingFloor);
    if (!check.ok) {
      set({ toast: check.reason });
      return false;
    }
    const spec = LIFT_BUILDINGS[bId];
    const groundY = regionHeight(spec.position[0], spec.position[1]);
    const landing = getLiftWorldPose(id, groundY, floorLocalY(activeBuildingFloor, bId), 2.8, bId);
    if (Math.hypot(playerPos[0] - landing.x, playerPos[2] - landing.z) > 12) {
      set({ toast: `Walk closer to Lift ${id} landing to enter.` });
      return false;
    }
    const pose = getLiftWorldPose(id, groundY, floorLocalY(activeBuildingFloor, bId), 0, bId);
    set({
      activeLiftBuilding: bId,
      lifts: liftBanks[bId],
      insideLift: id,
      playerLevel: 'surface',
      playerPos: [pose.x, pose.y, pose.z],
      toast: `Entered ${spec.name} Lift ${id} at floor ${activeBuildingFloor === 1 ? 'G' : activeBuildingFloor}.`,
    });
    return true;
  },

  selectLiftFloor: (floor) => {
    const { insideLift, activeLiftBuilding, liftBanks } = get();
    if (!insideLift) return false;
    const prev = liftBanks[activeLiftBuilding][insideLift];
    const next = requestFloor(prev, floor);
    if (next === prev) return false;
    get().setLiftState(insideLift, next, activeLiftBuilding);
    set({ toast: `Lift ${insideLift} heading to floor ${floor === 1 ? 'G' : floor}...` });
    return true;
  },

  exitLift: () => {
    const { insideLift, activeLiftBuilding, liftBanks } = get();
    if (!insideLift) return false;
    const state = liftBanks[activeLiftBuilding][insideLift];
    const check = canExitLift(state);
    if (!check.ok) {
      set({ toast: check.reason });
      return false;
    }
    const spec = LIFT_BUILDINGS[activeLiftBuilding];
    const groundY = regionHeight(spec.position[0], spec.position[1]);
    const landing = getLiftWorldPose(insideLift, groundY, floorLocalY(state.floor, activeLiftBuilding), 2.8, activeLiftBuilding);
    set({
      insideLift: null,
      activeBuildingFloor: state.floor,
      playerLevel: 'surface',
      playerPos: [landing.x, landing.y, landing.z],
      toast: `Exited ${spec.name} Lift ${insideLift} onto floor ${state.floor === 1 ? 'G' : state.floor}.`,
    });
    return true;
  },

  visitLiftBuilding: (buildingId) => {
    if (get().journey || get().insideLift) {
      set({ toast: 'No in-transit shortcuts allowed while riding a train or lift.' });
      return false;
    }
    const spec = LIFT_BUILDINGS[buildingId];
    const groundY = regionHeight(spec.position[0], spec.position[1]);
    const landing = getLiftWorldPose('A', groundY, floorLocalY(1, buildingId), 2.8, buildingId);
    set((s) => ({
      activeLiftBuilding: buildingId,
      lifts: s.liftBanks[buildingId],
      insideLift: null,
      playerLevel: 'surface',
      activeBuildingFloor: 1,
      playerPos: [landing.x, landing.y, landing.z],
      playerYaw: 1.75,
      playerPitch: 0,
      stationDrawerOpen: false,
      toast: `Shortcut used: ${spec.name} (Lifts A & B · ${spec.floors}F)`,
    }));
    return true;
  },

  visitPersonalHqLifts: () => get().visitLiftBuilding('personal-hq'),

  setPlayerLevel: (playerLevel, stopIndex) =>
    set((s) => ({ playerLevel, activeStopIndex: stopIndex === undefined ? s.activeStopIndex : stopIndex })),

  setTelemetry: (serviceId, t) =>
    set((s) => ({ telemetry: { ...s.telemetry, [serviceId]: t } })),

  setDoorOpenRatio: (serviceId, ratio) =>
    set((s) => ({ doorOpenRatio: { ...s.doorOpenRatio, [serviceId]: ratio } })),

  setLoadedSiteStats: (loadedSiteCount, loadedSiteBytes) => set({ loadedSiteCount, loadedSiteBytes }),

  setActiveInteriorLights: (activeInteriorLights) => set({ activeInteriorLights }),

  setNavTarget: (navTarget) => set({ navTarget }),

  setToast: (toast) => set({ toast }),

  toggleReducedMotion: () => set((s) => ({ reducedMotion: !s.reducedMotion })),

  toggleLowGraphics: () =>
    set((s) => ({ lowGraphics: !s.lowGraphics, streamSiteGlbs: s.lowGraphics ? s.streamSiteGlbs : false })),

  toggleStreamSiteGlbs: () => set((s) => ({ streamSiteGlbs: !s.streamSiteGlbs })),

  setStationDrawerOpen: (stationDrawerOpen) => set({ stationDrawerOpen }),

  setTimeScale: (timeScale) => set({ timeScale }),

  nudgeTimeOffset: (deltaS) => set((s) => ({ timeOffset: s.timeOffset + deltaS })),

  setView: (view) =>
    set((s) => (s.journey ? { journey: { ...s.journey, view } } : {})),

  cycleView: () =>
    set((s) => {
      if (!s.journey) return {};
      const next = VIEW_ORDER[(VIEW_ORDER.indexOf(s.journey.view) + 1) % VIEW_ORDER.length];
      return { journey: { ...s.journey, view: next } };
    }),

  setSeat: (seat) =>
    set((s) => (s.journey ? { journey: { ...s.journey, seat } } : {})),

  setDestination: (destination) =>
    set((s) => (s.journey ? { journey: { ...s.journey, destination } } : {})),

  boardTrain: (service, stopIndex, destination, seat = 'right') => {
    const t = get().telemetry[service.id];
    if (!t || !t.doorsOpen || !t.stopped || t.station !== stopIndex) {
      set({ toast: 'Cannot board while train is moving or doors are closed.' });
      return false;
    }
    const defaultDest =
      destination !== undefined && destination !== stopIndex
        ? destination
        : stopIndex < service.stops.length - 1
          ? service.stops.length - 1
          : 0;
    set({
      journey: {
        serviceId: service.id,
        origin: stopIndex,
        destination: defaultDest,
        seat,
        view: 'window',
      },
      playerLevel: service.id,
      activeStopIndex: stopIndex,
      stationDrawerOpen: false,
      toast: `Boarded ${service.id} ${service.name} at ${service.stops[stopIndex].name}.`,
    });
    return true;
  },

  disembarkTrain: (service) => {
    const { journey, telemetry } = get();
    if (!journey || journey.serviceId !== service.id) return false;
    const t = telemetry[service.id];
    if (!t || !t.doorsOpen || !t.stopped || t.station === null) {
      set({ toast: 'Cannot exit while the train is in motion. Wait for the next station stop.' });
      return false;
    }
    const pose = getDisembarkPose(service, t.station);
    set({
      journey: null,
      playerPos: [pose.x, pose.y, pose.z],
      playerYaw: pose.yaw,
      playerPitch: 0,
      playerLevel: service.id,
      activeStopIndex: t.station,
      selectedPlatformService: service.id,
      selectedPlatformStop: t.station,
      toast: `Disembarked at ${service.stops[t.station].name}.`,
    });
    return true;
  },

  moveToStationPlatform: (service, stopIndex) => {
    if (get().journey || get().insideLift) {
      set({ toast: 'No in-transit teleports allowed. Disembark or exit lift first.' });
      return false;
    }
    const pose = getDisembarkPose(service, stopIndex);
    set({
      playerPos: [pose.x, pose.y, pose.z],
      playerYaw: pose.yaw,
      playerPitch: 0,
      playerLevel: service.id,
      activeStopIndex: stopIndex,
      selectedPlatformService: service.id,
      selectedPlatformStop: stopIndex,
      stationDrawerOpen: false,
      toast: `On ${service.id} platform: ${service.stops[stopIndex].name}`,
    });
    return true;
  },

  exitPlatformToSurface: (service, stopIndex) => {
    if (get().journey || get().insideLift) {
      set({ toast: 'Disembark at a station stop before exiting to the street.' });
      return false;
    }
    const pose = getSurfaceSpawnForStop(service, stopIndex);
    set({
      playerPos: [pose.x, pose.y, pose.z],
      playerYaw: pose.yaw,
      playerPitch: 0,
      playerLevel: 'surface',
      activeStopIndex: stopIndex,
      toast: `Exited to street plaza near ${service.stops[stopIndex].name}`,
    });
    return true;
  },
}));
