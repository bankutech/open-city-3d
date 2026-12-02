import type { PlatformPlacement } from './expressGeometry';
import { PLATFORM_LENGTH_M, PLATFORM_WIDTH_M } from './expressGeometry';
import type { TrainState } from './expressService';
import { PLATFORM_TOP_Y } from './expressRuntime';

const ACROSS_TOLERANCE_M = PLATFORM_WIDTH_M / 2 + 1.5;

export interface BoardingOpportunity {
  stationIndex: number;
  platform: PlatformPlacement;
}

export function boardingOpportunity(
  platforms: readonly PlatformPlacement[],
  state: TrainState,
  px: number,
  pz: number,
): BoardingOpportunity | null {
  if (!state.stopped || !state.doorsOpen || state.atStation === null) return null;
  for (const p of platforms) {
    if (p.stationIndex !== state.atStation) continue;
    const dx = px - p.cx;
    const dz = pz - p.cz;
    const along = dx * Math.cos(p.rot) + dz * Math.sin(p.rot);
    const across = -dx * Math.sin(p.rot) + dz * Math.cos(p.rot);
    if (Math.abs(along) <= PLATFORM_LENGTH_M / 2 && Math.abs(across) <= ACROSS_TOLERANCE_M) {
      return { stationIndex: p.stationIndex, platform: p };
    }
  }
  return null;
}

export function exitPointOn(platform: PlatformPlacement) {
  return { x: platform.cx, y: PLATFORM_TOP_Y, z: platform.cz };
}

export function exitPlatformFor(platforms: readonly PlatformPlacement[], state: TrainState, side: 'left' | 'right'): PlatformPlacement | null {
  if (!state.stopped || !state.doorsOpen || state.atStation === null) return null;
  return platforms.find((p) => p.stationIndex === state.atStation && p.side === side) ?? null;
}
