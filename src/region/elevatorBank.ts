import {
  DOOR_TIME_S,
  createElevator,
  doorsOpen,
  panelButtons,
  requestFloor,
  tickElevator,
  travelSeconds,
  type ElevatorState,
} from '../interiors/elevatorController';
import { toWorldXYZ } from './siteMetadata';

export type LiftId = 'A' | 'B';
export type LiftBuildingId =
  | 'personal-hq'
  | 'open-university'
  | 'tech-campus'
  | 'ai-research-center';

export interface LiftBuildingSpec {
  id: LiftBuildingId;
  name: string;
  position: [number, number];
  yaw: number;
  floors: number;
  baseLocalY: number;
  floorHeight: number;
  shaftLocalZ: number;
  startFloorA: number;
  startFloorB: number;
}

export const LIFT_BUILDINGS: Record<LiftBuildingId, LiftBuildingSpec> = {
  'personal-hq': {
    id: 'personal-hq',
    name: 'Developer Dream House',
    position: [-569.609313141268, 184.72103332810147],
    yaw: 3.3180457817656466,
    floors: 13,
    baseLocalY: 0.26,
    floorHeight: 3.4923,
    shaftLocalZ: 27.6,
    startFloorA: 1,
    startFloorB: 6,
  },
  'open-university': {
    id: 'open-university',
    name: 'Open University',
    position: [-82.10349453293107, 395.3010448764836],
    yaw: 2.8640948831426942,
    floors: 15,
    baseLocalY: 0.26,
    floorHeight: 3.426,
    shaftLocalZ: 28.8,
    startFloorA: 1,
    startFloorB: 7,
  },
  'tech-campus': {
    id: 'tech-campus',
    name: 'Technology Campus',
    position: [-200.97534591772714, 183.14061513834622],
    yaw: 2.8922463135120378,
    floors: 18,
    baseLocalY: 0.26,
    floorHeight: 3.522,
    shaftLocalZ: 32.8,
    startFloorA: 1,
    startFloorB: 9,
  },
  'ai-research-center': {
    id: 'ai-research-center',
    name: 'AI Research Center',
    position: [-218.9222836018193, 270.4021018577068],
    yaw: -0.22232507258444345,
    floors: 40,
    baseLocalY: 0.26,
    floorHeight: 3.425,
    shaftLocalZ: 30.8,
    startFloorA: 1,
    startFloorB: 18,
  },
};

export const LIFT_BUILDING_IDS = Object.keys(LIFT_BUILDINGS) as LiftBuildingId[];

// Backward-compatible aliases for personal-hq
export const PERSONAL_HQ_ID: LiftBuildingId = 'personal-hq';
export const PERSONAL_HQ_POS: [number, number] = LIFT_BUILDINGS['personal-hq'].position;
export const PERSONAL_HQ_YAW = LIFT_BUILDINGS['personal-hq'].yaw;
export const PERSONAL_HQ_FLOOR_COUNT = LIFT_BUILDINGS['personal-hq'].floors;
export const PERSONAL_HQ_BASE_LOCAL_Y = LIFT_BUILDINGS['personal-hq'].baseLocalY;
export const PERSONAL_HQ_FLOOR_HEIGHT = LIFT_BUILDINGS['personal-hq'].floorHeight;
export const PERSONAL_HQ_SHAFT_Z = LIFT_BUILDINGS['personal-hq'].shaftLocalZ;

export const LIFT_CAR_WIDTH = 2.6;
export const LIFT_CAR_DEPTH = 2.6;
export const LIFT_CAR_HEIGHT = 2.9;

export const LIFT_LOCAL_X: Record<LiftId, number> = {
  A: -3.2,
  B: 3.2,
};

export {
  DOOR_TIME_S,
  createElevator,
  doorsOpen,
  panelButtons,
  requestFloor,
  tickElevator,
  travelSeconds,
  type ElevatorState,
};

export function floorLocalY(floor: number, buildingId: LiftBuildingId = 'personal-hq'): number {
  const spec = LIFT_BUILDINGS[buildingId];
  const f = Math.max(1, Math.min(spec.floors, floor));
  return spec.baseLocalY + (f - 1) * spec.floorHeight;
}

export function getLiftCarLocalY(
  state: ElevatorState,
  buildingId: LiftBuildingId = 'personal-hq',
): number {
  if (state.phase === 'moving') {
    const dur = travelSeconds(state.floor, state.target);
    const u = Math.max(0, Math.min(1, state.elapsed / dur));
    const ease = u * u * (3 - 2 * u);
    const y0 = floorLocalY(state.floor, buildingId);
    const y1 = floorLocalY(state.target, buildingId);
    return y0 + (y1 - y0) * ease;
  }
  return floorLocalY(state.floor, buildingId);
}

export function getLiftDoorRatio(state: ElevatorState): number {
  if (state.phase === 'idle') return 1;
  if (state.phase === 'moving') return 0;
  if (state.phase === 'closing') return Math.max(0, 1 - state.elapsed / DOOR_TIME_S);
  return Math.min(1, state.elapsed / DOOR_TIME_S);
}

export function getLiftWorldPose(
  liftId: LiftId,
  groundY: number,
  localY: number,
  offsetZ = 0,
  buildingId: LiftBuildingId = 'personal-hq',
): { x: number; y: number; z: number } {
  const spec = LIFT_BUILDINGS[buildingId];
  const siteRef = {
    worldX: spec.position[0],
    worldY: groundY,
    worldZ: spec.position[1],
    yaw: spec.yaw,
  };
  const [x, y, z] = toWorldXYZ(siteRef, [LIFT_LOCAL_X[liftId], localY, spec.shaftLocalZ + offsetZ]);
  return { x, y, z };
}

export function findNearestLiftBuilding(
  x: number,
  z: number,
  maxDist = 48,
): LiftBuildingId | null {
  let best: LiftBuildingId | null = null;
  let bestD = maxDist;
  for (const id of LIFT_BUILDING_IDS) {
    const [bx, bz] = LIFT_BUILDINGS[id].position;
    const d = Math.hypot(x - bx, z - bz);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

export function canEnterLift(
  state: ElevatorState,
  playerFloor: number,
): { ok: boolean; reason: string } {
  if (!doorsOpen(state) || state.phase !== 'idle') {
    return { ok: false, reason: `Lift is ${state.phase} — wait for doors to open` };
  }
  if (state.floor !== playerFloor) {
    return { ok: false, reason: `Lift is currently on floor ${state.floor}` };
  }
  return { ok: true, reason: 'Ready to enter' };
}

export function canExitLift(state: ElevatorState): { ok: boolean; reason: string } {
  if (state.phase !== 'idle' || !doorsOpen(state)) {
    return { ok: false, reason: `Doors locked while ${state.phase}` };
  }
  return { ok: true, reason: `Exit onto floor ${state.floor === 1 ? 'G' : state.floor}` };
}
