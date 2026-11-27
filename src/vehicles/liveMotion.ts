import * as THREE from 'three';

export interface LiveActiveVehicleMotion {
  activeId: string | null;
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  steerAngle: number;
  drifting: boolean;
}

export const liveActiveVehicle: LiveActiveVehicleMotion = {
  activeId: null,
  position: new THREE.Vector3(),
  yaw: 0,
  speed: 0,
  steerAngle: 0,
  drifting: false,
};

export interface LivePlayerMotion {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  grounded: boolean;
  inVehicle: boolean;
}

export const livePlayer: LivePlayerMotion = {
  position: new THREE.Vector3(0, 0.2, 56),
  velocity: new THREE.Vector3(),
  grounded: true,
  inVehicle: false,
};

export const liveFerrisWheel = {
  angle: 0,
};

export const liveBoatPose = {
  x: 180,
  y: 0.28,
  z: 666,
  yaw: Math.PI,
  speed: 0,
};

export interface LiveTrafficAgentPose {
  id: number;

  active: boolean;
  x: number;
  y: number;
  z: number;
  radius: number;
  speed: number;
  bumpVx: number;
  bumpVz: number;
  bumpTimer: number;
}

export const liveTrafficPoses: LiveTrafficAgentPose[] = [];

export const MAX_LIVE_PEDESTRIANS = 224;

export const PED_KNOCK_TIME = 3.2;
const PED_BODY_RADIUS = 0.4;

export const livePedestrians = {

  count: 0,

  x: new Float32Array(MAX_LIVE_PEDESTRIANS),
  z: new Float32Array(MAX_LIVE_PEDESTRIANS),

  knockTimer: new Float32Array(MAX_LIVE_PEDESTRIANS),

  knockVx: new Float32Array(MAX_LIVE_PEDESTRIANS),
  knockVz: new Float32Array(MAX_LIVE_PEDESTRIANS),

  talking: new Uint8Array(MAX_LIVE_PEDESTRIANS),
  faceYaw: new Float32Array(MAX_LIVE_PEDESTRIANS),
  offsetX: new Float32Array(MAX_LIVE_PEDESTRIANS),
  offsetZ: new Float32Array(MAX_LIVE_PEDESTRIANS),
};

export function launchPedestriansHitBy(
  carX: number,
  carZ: number,
  carRadius: number,
  headingX: number,
  headingZ: number,
  carSpeed: number,
): number {
  let hits = 0;
  const launchSpeed = Math.min(14, Math.max(4.5, Math.abs(carSpeed) * 0.6));
  for (let i = 0; i < livePedestrians.count; i++) {
    if (livePedestrians.knockTimer[i] > 0) continue;
    const dx = livePedestrians.x[i] - carX;
    const dz = livePedestrians.z[i] - carZ;
    const dist = Math.hypot(dx, dz);
    if (dist >= carRadius + PED_BODY_RADIUS || dist < 1e-4) continue;
    const ax = dx / dist * 0.7 + headingX * 0.3;
    const az = dz / dist * 0.7 + headingZ * 0.3;
    const len = Math.hypot(ax, az) || 1;
    livePedestrians.knockVx[i] = (ax / len) * launchSpeed;
    livePedestrians.knockVz[i] = (az / len) * launchSpeed;
    livePedestrians.knockTimer[i] = PED_KNOCK_TIME;
    hits++;
  }
  return hits;
}
