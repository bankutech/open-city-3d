import { cabinMotionAt, floorWorldY, travelTimeS } from './elevatorPhysics';
import { STOREY_HEIGHT_M } from '../config/buildingFloors';

export const DOOR_MOVE_MS = 1200;
export const MAX_RIDE_MS = 8000;

export type RidePhase = 'closing' | 'moving' | 'opening' | 'done';

export interface RideTimeline {
  from: number;
  to: number;
  closeEnd: number;
  moveEnd: number;
  openEnd: number;
  compress: number;
}

export interface RideFrame {
  phase: RidePhase;
  progress: number;
  doorsClosed: number;
  displayFloat: number;
  displayFloor: number;
  direction: 'up' | 'down' | 'none';
}

function floorY(floor: number): number {
  return floorWorldY(Math.max(0, floor - 1));
}

export function rideTimeline(from: number, to: number): RideTimeline {
  const physicalMs = travelTimeS(floorY(from), floorY(to)) * 1000;
  const compress = physicalMs > MAX_RIDE_MS ? MAX_RIDE_MS / physicalMs : 1;
  const moveMs = physicalMs * compress;
  const closeEnd = DOOR_MOVE_MS;
  const moveEnd = closeEnd + moveMs;
  const openEnd = moveEnd + DOOR_MOVE_MS;
  return { from, to, closeEnd, moveEnd, openEnd, compress };
}

export function rideFrameAt(elapsedMs: number, tl: RideTimeline): RideFrame {
  const dir: RideFrame['direction'] = tl.to > tl.from ? 'up' : tl.to < tl.from ? 'down' : 'none';
  const t = Math.max(0, elapsedMs);

  if (t < tl.closeEnd) {
    return frame('closing', t / tl.closeEnd, 1, tl.from, dir);
  }
  if (t < tl.moveEnd) {
    const span = tl.moveEnd - tl.closeEnd;
    const p = span > 0 ? (t - tl.closeEnd) / span : 1;
    const physicalS = ((t - tl.closeEnd) / 1000) / tl.compress;
    const y = cabinMotionAt(floorY(tl.from), floorY(tl.to), physicalS).y;
    const float = 1 + y / STOREY_HEIGHT_M;
    return frame('moving', p, 1, float, dir);
  }
  if (t < tl.openEnd) {
    const p = (t - tl.moveEnd) / (tl.openEnd - tl.moveEnd);
    return frame('opening', p, 1 - p, tl.to, dir);
  }
  return frame('done', 1, 0, tl.to, 'none');
}

function frame(
  phase: RidePhase,
  progress: number,
  doorsClosed: number,
  displayFloat: number,
  direction: RideFrame['direction'],
): RideFrame {
  return {
    phase,
    progress: Math.max(0, Math.min(1, progress)),
    doorsClosed: Math.max(0, Math.min(1, doorsClosed)),
    displayFloat,
    displayFloor: Math.round(displayFloat),
    direction: phase === 'done' ? 'none' : direction,
  };
}
