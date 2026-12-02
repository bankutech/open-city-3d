import { STOREY_HEIGHT_M } from '../config/buildingFloors';


export const CABIN_ACCEL_MPS2 = 1.0;
export const CABIN_MAX_SPEED_MPS = 3.0;
export const CABIN_CAPACITY = 8;
const DOOR_STOP_S = 2.4;

export function floorWorldY(floorIndex: number): number {
  return floorIndex * STOREY_HEIGHT_M;
}

export type MotionPhase = 'accelerating' | 'cruising' | 'decelerating' | 'arrived';

export interface CabinMotion {
  y: number;
  velocity: number;
  phase: MotionPhase;
  done: boolean;
}

export function travelTimeS(fromY: number, toY: number): number {
  const d = Math.abs(toY - fromY);
  if (d === 0) return 0;
  const dRamp = (CABIN_MAX_SPEED_MPS * CABIN_MAX_SPEED_MPS) / (2 * CABIN_ACCEL_MPS2);
  if (2 * dRamp >= d) return 2 * Math.sqrt(d / CABIN_ACCEL_MPS2);
  const t1 = CABIN_MAX_SPEED_MPS / CABIN_ACCEL_MPS2;
  const tCruise = (d - 2 * dRamp) / CABIN_MAX_SPEED_MPS;
  return 2 * t1 + tCruise;
}

export function cabinMotionAt(fromY: number, toY: number, elapsedS: number): CabinMotion {
  const d = Math.abs(toY - fromY);
  const dir = toY >= fromY ? 1 : -1;
  const T = travelTimeS(fromY, toY);
  const t = Math.max(0, elapsedS);
  if (d === 0 || t >= T) return { y: toY, velocity: 0, phase: 'arrived', done: true };

  const a = CABIN_ACCEL_MPS2;
  const V = CABIN_MAX_SPEED_MPS;
  const dRamp = (V * V) / (2 * a);
  let dist: number;
  let v: number;
  let phase: MotionPhase;

  if (2 * dRamp >= d) {
    const half = T / 2;
    if (t <= half) {
      dist = 0.5 * a * t * t;
      v = a * t;
      phase = 'accelerating';
    } else {
      const r = T - t;
      dist = d - 0.5 * a * r * r;
      v = a * r;
      phase = 'decelerating';
    }
  } else {
    const t1 = V / a;
    const tCruise = (d - 2 * dRamp) / V;
    if (t <= t1) {
      dist = 0.5 * a * t * t;
      v = a * t;
      phase = 'accelerating';
    } else if (t <= t1 + tCruise) {
      dist = dRamp + V * (t - t1);
      v = V;
      phase = 'cruising';
    } else {
      const r = T - t;
      dist = d - 0.5 * a * r * r;
      v = a * r;
      phase = 'decelerating';
    }
  }
  return { y: fromY + dir * dist, velocity: dir * v, phase, done: false };
}

export function cabinHeightAt(fromY: number, toY: number, elapsedS: number): number {
  return cabinMotionAt(fromY, toY, elapsedS).y;
}

export type Direction = 'up' | 'down' | 'idle';

export interface CarState {
  id: string;
  floorIndex: number;
  direction: Direction;
  passengers: number;
  queuedStops: number;
}

export interface CallRequest {
  floorIndex: number;
  direction: 'up' | 'down';
}

export function chooseCar(cars: readonly CarState[], call: CallRequest): string | null {
  let best: { id: string; score: number } | null = null;
  for (const car of cars) {
    if (car.passengers >= CABIN_CAPACITY) continue;
    let score = Math.abs(car.floorIndex - call.floorIndex);
    const approaching =
      car.direction === 'idle' ||
      (car.direction === call.direction &&
        (call.direction === 'up' ? car.floorIndex <= call.floorIndex : car.floorIndex >= call.floorIndex));
    if (!approaching) score += 12;
    score += car.queuedStops * 2;
    if (!best || score < best.score || (score === best.score && car.id < best.id)) {
      best = { id: car.id, score };
    }
  }
  return best ? best.id : null;
}

export function estimatedArrivalS(car: CarState, call: CallRequest): number {
  const travel = travelTimeS(floorWorldY(car.floorIndex), floorWorldY(call.floorIndex));
  return travel + car.queuedStops * DOOR_STOP_S;
}

export function doorsMayClose(doorwayOccupied: boolean): boolean {
  return !doorwayOccupied;
}
