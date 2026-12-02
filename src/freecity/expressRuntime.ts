import { buildExpressFromCore, arcPositionOf, frameAt, trainStateAt, type TrainState } from './expressService';
import { platformPlacements, type PlatformPlacement } from './expressGeometry';

export const TRAIN_FLOOR_Y = 0.85;
export const TRAIN_CAR_LENGTH = 22;
export const TRAIN_CAR_GAP = 1;
export const TRAIN_CAR_COUNT = 4;
export const TRAIN_CAR_WIDTH = 3;
export const PLATFORM_TOP_Y = 1.12;

export const EXPRESS = buildExpressFromCore(17);
export const EXPRESS_PLATFORMS: PlatformPlacement[] = platformPlacements(
  EXPRESS.track.pts,
  EXPRESS.stations,
  EXPRESS.stations.map((st) => arcPositionOf(EXPRESS.track.pts, st.x, st.z)),
);

function devTimeWarp(): number {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 0;
  return (window as unknown as { __expressWarp?: number }).__expressWarp ?? 0;
}

export function expressStateAt(time: number): TrainState {
  return trainStateAt(EXPRESS.schedule, time + devTimeWarp());
}

export function carCentreAt(s: number) {
  const f = frameAt(EXPRESS.track.pts, s);
  return { x: f.x, y: TRAIN_FLOOR_Y, z: f.z, yaw: Math.atan2(-f.headingZ, f.headingX), headingX: f.headingX, headingZ: f.headingZ };
}
