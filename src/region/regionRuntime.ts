import { frameAt } from '../freecity/expressService';
import type { Pt } from '../freecity/geom';
import {
  buildRegionCollision,
  regionHeight,
  regionTrainAt,
  type RegionPlan,
  type RegionService,
  type ServiceId,
} from './compactRegion';

export const T1_TRACK_Y = -12.5;
export const T2_TRACK_Y = 9.5;
export const PLATFORM_HEIGHT_ABOVE_RAIL = 1.1;
export const PLAYER_EYE_HEIGHT = 1.65;
export const PLAYER_WALK_SPEED = 7.5;
export const PLAYER_SPRINT_SPEED = 14.5;
export const BOARDING_MAX_DIST = 14;

export interface CoachSpec {
  id: ServiceId;
  glbUrl: string;
  length: number;
  width: number;
  height: number;
  gap: number;
  carCount: number;
  trackY: number;
  platformLength: number;
  platformWidth: number;
  platformGap: number;
  windowEyeOffsetY: number;
  interiorEyeOffsetY: number;
  seatOffsetX: number;
  accentColor: string;
}

export const COACH_SPECS: Record<ServiceId, CoachSpec> = {
  T1: {
    id: 'T1',
    glbUrl: '/models/blender/compact-region/trains/metro-coach.glb',
    length: 18.72,
    width: 3.0,
    height: 4.07,
    gap: 0.9,
    carCount: 3,
    trackY: T1_TRACK_Y,
    platformLength: 72,
    platformWidth: 5.5,
    platformGap: 0.18,
    windowEyeOffsetY: 2.55,
    interiorEyeOffsetY: 2.58,
    seatOffsetX: 0.62,
    accentColor: '#06b6d4',
  },
  T2: {
    id: 'T2',
    glbUrl: '/models/blender/compact-region/trains/intercity-coach.glb',
    length: 23.84,
    width: 3.3,
    height: 4.07,
    gap: 1.0,
    carCount: 3,
    trackY: T2_TRACK_Y,
    platformLength: 92,
    platformWidth: 6.0,
    platformGap: 0.18,
    windowEyeOffsetY: 2.58,
    interiorEyeOffsetY: 2.62,
    seatOffsetX: 0.72,
    accentColor: '#f59e0b',
  },
};

export interface AirportConnector {
  id: string;
  airportAccess: Pt;
  existingRoadPoint: Pt;
  roadId: string;
  width: number;
}

export const AIRPORT_CONNECTORS: readonly AirportConnector[] = [
  {
    id: 'airport-causeway-1',
    airportAccess: [-1281.5858875237923, 504.6007426147497],
    existingRoadPoint: [-1234.4931236449959, 493.27999964438],
    roadId: 'N-2-8',
    width: 11,
  },
  {
    id: 'airport-causeway-2',
    airportAccess: [-1235.038198433078, 248.80138248983818],
    existingRoadPoint: [-1207.4823336184484, 362.5660892119922],
    roadId: 'E-2-8',
    width: 11,
  },
];

export type RegionCameraView = 'window' | 'interior' | 'cinematic';
export type SeatSide = 'left' | 'right';
export type PlayerLevel = 'surface' | ServiceId;

export function distToSegment2D(x: number, z: number, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-8) return Math.hypot(x - a[0], z - a[1]);
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2));
  return Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
}

export function onAirportCauseway(x: number, z: number, padding = 0): boolean {
  return AIRPORT_CONNECTORS.some(
    (c) => distToSegment2D(x, z, c.airportAccess, c.existingRoadPoint) <= c.width / 2 + padding,
  );
}

export function buildWalkability(plan: RegionPlan): (x: number, z: number, r?: number) => boolean {
  const baseCanWalk = buildRegionCollision(plan);
  return (x: number, z: number, r = 0.52) => {
    const b = plan.bounds;
    if (x < b.minX + r || x > b.maxX - r || z < b.minZ + r || z > b.maxZ - r) return false;
    if (onAirportCauseway(x, z, -r * 0.2)) return true;
    return baseCanWalk(x, z, r);
  };
}

export function yawForHeading(hx: number, hz: number): number {
  return Math.atan2(-hz, hx);
}

export function serviceTrackY(id: ServiceId): number {
  return COACH_SPECS[id].trackY;
}

export function t2SegmentKind(x: number, z: number): 'viaduct' | 'tunnel' {
  return regionHeight(x, z) > T2_TRACK_Y + 0.6 ? 'tunnel' : 'viaduct';
}

export interface PlatformPlacement {
  serviceId: ServiceId;
  stopIndex: number;
  stopId: string;
  name: string;
  city: string;
  s: number;
  cx: number;
  cy: number;
  cz: number;
  trackX: number;
  trackZ: number;
  headingX: number;
  headingZ: number;
  yaw: number;
  length: number;
  width: number;
  side: SeatSide;
}

export function getPlatformTransform(
  service: RegionService,
  stopIndex: number,
  side: SeatSide = 'right',
): PlatformPlacement {
  const spec = COACH_SPECS[service.id];
  const stop = service.stops[stopIndex];
  const f = frameAt(service.points, stop.s);
  const rx = -f.headingZ;
  const rz = f.headingX;
  const sign = side === 'right' ? 1 : -1;
  const offset = spec.width / 2 + spec.platformGap + spec.platformWidth / 2;
  return {
    serviceId: service.id,
    stopIndex,
    stopId: stop.id,
    name: stop.name,
    city: stop.city,
    s: stop.s,
    cx: f.x + rx * offset * sign,
    cy: spec.trackY + PLATFORM_HEIGHT_ABOVE_RAIL,
    cz: f.z + rz * offset * sign,
    trackX: f.x,
    trackZ: f.z,
    headingX: f.headingX,
    headingZ: f.headingZ,
    yaw: yawForHeading(f.headingX, f.headingZ),
    length: spec.platformLength,
    width: spec.platformWidth,
    side,
  };
}

export function isPointOnPlatform(
  x: number,
  z: number,
  platform: PlatformPlacement,
  margin = 0.4,
): boolean {
  const dx = x - platform.cx;
  const dz = z - platform.cz;
  const along = dx * platform.headingX + dz * platform.headingZ;
  const rx = -platform.headingZ;
  const rz = platform.headingX;
  const across = dx * rx + dz * rz;
  return (
    Math.abs(along) <= platform.length / 2 - margin &&
    Math.abs(across) <= platform.width / 2 - margin
  );
}

export interface ConsistCarFrame {
  index: number;
  s: number;
  x: number;
  y: number;
  z: number;
  headingX: number;
  headingZ: number;
  yaw: number;
}

export function getConsistFrames(
  service: RegionService,
  leadArc: number,
  direction: number,
): ConsistCarFrame[] {
  const spec = COACH_SPECS[service.id];
  const pitch = spec.length + spec.gap;
  const halfSpan = ((spec.carCount - 1) * pitch) / 2;
  const dir = direction < 0 ? -1 : 1;
  const frames: ConsistCarFrame[] = [];
  for (let i = 0; i < spec.carCount; i++) {
    const offset = halfSpan - i * pitch;
    const carS = Math.max(0, Math.min(service.length, leadArc + offset * dir));
    const f = frameAt(service.points, carS);
    const hx = f.headingX * dir;
    const hz = f.headingZ * dir;
    frames.push({
      index: i,
      s: carS,
      x: f.x,
      y: spec.trackY,
      z: f.z,
      headingX: hx,
      headingZ: hz,
      yaw: yawForHeading(hx, hz),
    });
  }
  return frames;
}

export function getCenteredTrainArc(service: RegionService, arc: number): number {
  const spec = COACH_SPECS[service.id];
  const halfTotal = ((spec.carCount - 1) * (spec.length + spec.gap)) / 2;
  return Math.max(halfTotal, Math.min(service.length - halfTotal, arc));
}

export interface RegionTrainTelemetry {
  serviceId: ServiceId;
  arc: number;
  x: number;
  y: number;
  z: number;
  headingX: number;
  headingZ: number;
  yaw: number;
  direction: number;
  station: number | null;
  stationName: string | null;
  next: number;
  nextName: string;
  terminusName: string;
  speedMs: number;
  speedKmh: number;
  doorsOpen: boolean;
  stopped: boolean;
  dwellRemainingS: number;
  progressPct: number;
  remainingM: number;
  arrived: boolean;
  inTunnel: boolean;
}

export function getNextStopIndex(service: RegionService, time: number, currentStation: number | null): number {
  const mod = ((time % service.period) + service.period) % service.period;
  const phaseIdx = service.phases.findIndex((p) => p.start <= mod && p.end > mod);
  const start = phaseIdx >= 0 ? phaseIdx : 0;
  for (let i = 0; i < service.phases.length; i++) {
    const p = service.phases[(start + i) % service.phases.length];
    if (!p.dwell && p.to !== currentStation) return p.to;
    if (p.dwell && p.from !== currentStation) return p.from;
  }
  return currentStation === 0 ? 1 : 0;
}

export function getServiceTelemetry(
  service: RegionService,
  time: number,
  destination: number | null,
): RegionTrainTelemetry {
  const raw = regionTrainAt(service, time);
  const mod = ((time % service.period) + service.period) % service.period;
  const phaseIdx = service.phases.findIndex((p) => p.start <= mod && p.end > mod);
  const p = service.phases[phaseIdx >= 0 ? phaseIdx : 0];
  const nextIdx = p.dwell ? getNextStopIndex(service, time, p.from) : p.to;
  const dir = p.dwell ? (nextIdx >= p.from ? 1 : -1) : Math.sign(p.endS - p.startS) || 1;
  const terminusIdx = dir >= 0 ? service.stops.length - 1 : 0;
  const trackY = serviceTrackY(service.id);

  let remainingM = 0;
  const arrived = destination !== null && raw.station === destination && raw.doorsOpen;
  if (!arrived && destination !== null && destination >= 0 && destination < service.stops.length) {
    let cursor = raw.arc;
    for (let i = 0; i < service.phases.length; i++) {
      const ph = service.phases[(Math.max(0, phaseIdx) + i) % service.phases.length];
      if (ph.dwell && ph.from === destination) break;
      if (!ph.dwell) {
        remainingM += Math.abs(ph.endS - cursor);
        cursor = ph.endS;
      }
    }
  }

  const inTunnel = service.id === 'T1' || t2SegmentKind(raw.x, raw.z) === 'tunnel';

  return {
    serviceId: service.id,
    arc: raw.arc,
    x: raw.x,
    y: trackY,
    z: raw.z,
    headingX: raw.headingX * dir,
    headingZ: raw.headingZ * dir,
    yaw: yawForHeading(raw.headingX * dir, raw.headingZ * dir),
    direction: dir,
    station: raw.station,
    stationName: raw.station !== null ? service.stops[raw.station]?.name ?? null : null,
    next: nextIdx,
    nextName: service.stops[nextIdx]?.name ?? '',
    terminusName: service.stops[terminusIdx]?.name ?? '',
    speedMs: raw.speed,
    speedKmh: Math.round(raw.speed * 3.6),
    doorsOpen: raw.doorsOpen,
    stopped: raw.speed < 0.01 && raw.doorsOpen,
    dwellRemainingS: p.dwell ? Math.max(0, Math.ceil(p.end - mod)) : 0,
    progressPct: Math.round((raw.arc / Math.max(1, service.length)) * 100),
    remainingM: Math.round(remainingM),
    arrived,
    inTunnel,
  };
}

export function getDoorOpenAmount(service: RegionService, time: number): number {
  const mod = ((time % service.period) + service.period) % service.period;
  const p = service.phases.find((ph) => ph.start <= mod && ph.end > mod);
  if (!p || !p.dwell) return 0;
  const elapsed = mod - p.start;
  const remain = p.end - mod;
  const animS = 1.6;
  if (elapsed < animS) return Math.max(0, Math.min(1, elapsed / animS));
  if (remain < animS) return Math.max(0, Math.min(1, remain / animS));
  return 1;
}

export interface StationRamp {
  serviceId: ServiceId;
  stopIndex: number;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  width: number;
  length: number;
  headingX: number;
  headingZ: number;
  yaw: number;
}

export function getStationRamp(service: RegionService, stopIndex: number): StationRamp {
  const plat = getPlatformTransform(service, stopIndex, 'right');
  const rx = -plat.headingZ;
  const rz = plat.headingX;
  const startX = plat.cx + rx * (plat.width / 2);
  const startZ = plat.cz + rz * (plat.width / 2);
  const startY = plat.cy;
  const rampRun = service.id === 'T1' ? 32 : 22;
  const endX = startX + rx * rampRun;
  const endZ = startZ + rz * rampRun;
  const endY = regionHeight(endX, endZ);
  return {
    serviceId: service.id,
    stopIndex,
    startX,
    startY,
    startZ,
    endX,
    endY,
    endZ,
    width: 3.4,
    length: Math.hypot(endX - startX, endZ - startZ),
    headingX: rx,
    headingZ: rz,
    yaw: yawForHeading(rx, rz),
  };
}

export function sampleStationRamp(
  ramp: StationRamp,
  x: number,
  z: number,
  margin = 0.2,
): { onRamp: boolean; y: number; t: number } {
  const dx = x - ramp.startX;
  const dz = z - ramp.startZ;
  const along = dx * ramp.headingX + dz * ramp.headingZ;
  const across = dx * -ramp.headingZ + dz * ramp.headingX;
  if (
    along >= -margin &&
    along <= ramp.length + margin &&
    Math.abs(across) <= ramp.width / 2 - 0.15
  ) {
    const t = Math.max(0, Math.min(1, along / ramp.length));
    return { onRamp: true, y: ramp.startY + (ramp.endY - ramp.startY) * t, t };
  }
  return { onRamp: false, y: ramp.endY, t: 0 };
}

export function canBoardAtStop(
  service: RegionService,
  time: number,
  stopIndex: number,
  playerX: number,
  playerZ: number,
  maxDist = BOARDING_MAX_DIST,
): { ok: boolean; reason: string } {
  const state = regionTrainAt(service, time);
  if (!state.doorsOpen || state.speed > 0.01) {
    return { ok: false, reason: 'Train is moving — wait for doors to open at platform' };
  }
  if (state.station !== stopIndex) {
    const atName = state.station !== null ? service.stops[state.station]?.name : 'en route';
    return { ok: false, reason: `Train is currently ${atName}` };
  }
  const dist = Math.hypot(playerX - state.x, playerZ - state.z);
  const spec = COACH_SPECS[service.id];
  if (dist > spec.platformLength / 2 + maxDist) {
    return { ok: false, reason: 'Walk closer to the platform doors to board' };
  }
  return { ok: true, reason: 'Ready to board' };
}

export function getDisembarkPose(
  service: RegionService,
  stopIndex: number,
): { x: number; y: number; z: number; yaw: number } {
  const plat = getPlatformTransform(service, stopIndex, 'right');
  const rx = -plat.headingZ;
  const rz = plat.headingX;
  const x = plat.cx + rx * 0.4;
  const z = plat.cz + rz * 0.4;
  return {
    x,
    y: plat.cy,
    z,
    yaw: Math.atan2(-rz, rx),
  };
}

export function getSurfaceSpawnForStop(
  service: RegionService,
  stopIndex: number,
): { x: number; y: number; z: number; yaw: number } {
  const stop = service.stops[stopIndex];
  const [px, pz] = stop.entrance ?? stop.platform;
  const x = px + 8;
  const z = pz + 8;
  return {
    x,
    y: regionHeight(x, z),
    z,
    yaw: Math.atan2(-(pz - z), px - x),
  };
}

export interface CameraPose {
  position: [number, number, number];
  lookAt: [number, number, number];
}

export function getJourneyCameraPose(
  serviceId: ServiceId,
  carFrame: { x: number; y: number; z: number; headingX: number; headingZ: number },
  time: number,
  stopped: boolean,
  view: RegionCameraView,
  seat: SeatSide,
  reducedMotion: boolean,
  inTunnel: boolean,
): CameraPose {
  const spec = COACH_SPECS[serviceId];
  const hx = carFrame.headingX;
  const hz = carFrame.headingZ;
  const rx = -hz;
  const rz = hx;
  const side = seat === 'right' ? 1 : -1;

  const at = (along: number, heightOffset: number, across: number): [number, number, number] => [
    carFrame.x + hx * along + rx * across,
    carFrame.y + heightOffset,
    carFrame.z + hz * along + rz * across,
  ];

  if (view === 'window') {
    const subtleSway = reducedMotion || stopped ? 0 : Math.sin(time * 2.1) * 0.015;
    const forwardLook = inTunnel ? 8.5 : 3.2;
    return {
      position: at(-1.2, spec.windowEyeOffsetY + subtleSway, side * spec.seatOffsetX),
      lookAt: at(forwardLook, spec.windowEyeOffsetY - 0.04, side * 14),
    };
  }

  if (view === 'interior') {
    const subtleBob = reducedMotion || stopped ? 0 : Math.sin(time * 1.6) * 0.01;
    return {
      position: at(-spec.length * 0.34, spec.interiorEyeOffsetY + subtleBob, -side * 0.16),
      lookAt: at(spec.length * 0.48, spec.interiorEyeOffsetY - 0.12, side * 0.1),
    };
  }

  if (inTunnel) {
    return {
      position: at(-spec.length * 0.12, spec.interiorEyeOffsetY + 0.14, side * 0.25),
      lookAt: at(spec.length * 0.95, spec.interiorEyeOffsetY - 0.05, 0),
    };
  }

  const angle = reducedMotion || stopped ? 0 : Math.sin(time * 0.18);
  const elev = reducedMotion || stopped ? 8.5 : 8.5 + (1 + Math.sin(time * 0.11)) * 4.5;
  return {
    position: at(-18 + angle * 14, elev, side * (20 + Math.abs(angle) * 6)),
    lookAt: at(4 + angle * 4, 2.2, 0),
  };
}
