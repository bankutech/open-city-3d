import * as THREE from 'three';
import type { CameraPerspective } from '../store/useGameStore';
import type { SeatSpot } from '../utils/seating';
import { CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z } from './cinemaLayout';

export const CINEMA_MIN_FOV = 50;
export const CINEMA_MAX_FOV = 60;
export const CINEMA_SEATED_FOV = 54;
export const CINEMA_STANDARD_FOV = 60;

/** Visibility layer used for decorative aisle step trims when excluding floor glare. */
export const CINEMA_STEP_TRIM_LAYER = 2;

let registeredScreenMesh: THREE.Object3D | null = null;
const screenWorldPosScratch = new THREE.Vector3(0, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z);
const screenWorldNormalScratch = new THREE.Vector3(0, 0, 1);

/** Registers the active 3D screen mesh so camera math reads its world transform & normal. */
export function registerCinemaScreenMesh(mesh: THREE.Object3D | null) {
  registeredScreenMesh = mesh;
}

export function clampCinemaFov(fov: number): number {
  return Math.max(CINEMA_MIN_FOV, Math.min(CINEMA_MAX_FOV, fov));
}

/** Reads world position and forward normal directly from the registered screen mesh. */
export function getCinemaScreenTransform(
  outPos = new THREE.Vector3(),
  outNormal = new THREE.Vector3(),
): { position: THREE.Vector3; normal: THREE.Vector3 } {
  if (registeredScreenMesh) {
    registeredScreenMesh.updateWorldMatrix(true, false);
    registeredScreenMesh.getWorldPosition(outPos);
    registeredScreenMesh.getWorldDirection(outNormal).normalize();
  } else {
    outPos.set(0, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z);
    outNormal.set(0, 0, 1);
  }
  return { position: outPos, normal: outNormal };
}

export interface SeatedCinemaCameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  up: THREE.Vector3;
  fov: number;
}

/**
 * Computes a level, skew-free seated camera pose for Grand Cinema:
 * - Centers camera horizontally on the screen mesh midpoint
 * - Computes target directly from the screen mesh's world position & normal
 * - Elevates above VIP/standard headrest geometry and stays ahead of rear balustrade
 * - Enforces up = (0, 1, 0) and FOV within 50..60 degrees
 */
export function computeSeatedCinemaPose(params: {
  seat: SeatSpot;
  perspective: CameraPerspective;
  screenPosition: THREE.Vector3;
  screenNormal: THREE.Vector3;
  yawOffset?: number;
  pitchOffset?: number;
}): SeatedCinemaCameraPose {
  const {
    seat,
    perspective,
    screenPosition,
    screenNormal,
    yawOffset = 0,
    pitchOffset = 0,
  } = params;

  const isVip = seat.id.startsWith('cinema-8-') || seat.label.includes('VIP');
  const normal = screenNormal.clone().normalize();
  if (normal.lengthSq() < 0.001) normal.set(0, 0, 1);

  // Horizontal projection distance from seat to screen along the screen's normal axis
  const seatDeltaZ = seat.z - screenPosition.z;
  const rowDist = Math.max(4.0, Math.abs(seatDeltaZ * normal.z + (seat.x - screenPosition.x) * normal.x));

  // Elevate eye above the VIP headrest top (row.y + 1.36m) and standard headrest (row.y + 1.34m)
  const isFirstPerson = perspective === 'first-person';
  const clearanceHeight = isFirstPerson
    ? seat.seatHeight + (isVip ? 0.98 : 0.92)
    : seat.seatHeight + (isVip ? 1.14 : 1.06);

  // In third-person keep camera inside row/clearance envelope and strictly ahead of rear parapet (z = 9.4)
  const backOffset = isFirstPerson ? -0.34 : isVip ? 0.85 : 1.05;
  const distAlongNormal = Math.min(29.6, rowDist + backOffset);

  const camPos = screenPosition
    .clone()
    .addScaledVector(normal, distAlongNormal);
  camPos.y = seat.y + clearanceHeight;

  // Base look-at lies directly on the screen world plane along its midpoint + inward normal offset
  const baseTarget = screenPosition.clone();
  const baseDir = baseTarget.clone().sub(camPos);
  const lookDistance = Math.max(1.0, baseDir.length());
  baseDir.normalize();

  // Apply user drag-to-look angular offsets relative to the centered screen aim
  const baseYaw = Math.atan2(-baseDir.x, -baseDir.z);
  const basePitch = Math.asin(Math.max(-0.95, Math.min(0.95, baseDir.y)));
  const finalYaw = baseYaw + yawOffset;
  const finalPitch = Math.max(-0.42, Math.min(0.62, basePitch - pitchOffset));

  const target = new THREE.Vector3(
    camPos.x - Math.sin(finalYaw) * Math.cos(finalPitch) * lookDistance,
    camPos.y + Math.sin(finalPitch) * lookDistance,
    camPos.z - Math.cos(finalYaw) * Math.cos(finalPitch) * lookDistance,
  );

  return {
    position: camPos,
    target,
    up: new THREE.Vector3(0, 1, 0),
    fov: clampCinemaFov(CINEMA_SEATED_FOV),
  };
}

export function applySeatedCinemaCamera(params: {
  camera: THREE.Camera;
  seat: SeatSpot;
  perspective: CameraPerspective;
  yawOffset: number;
  pitchOffset: number;
}) {
  const { position: scrPos, normal: scrNorm } = getCinemaScreenTransform(
    screenWorldPosScratch,
    screenWorldNormalScratch,
  );
  const pose = computeSeatedCinemaPose({
    seat: params.seat,
    perspective: params.perspective,
    screenPosition: scrPos,
    screenNormal: scrNorm,
    yawOffset: params.yawOffset,
    pitchOffset: params.pitchOffset,
  });

  params.camera.up.copy(pose.up);
  params.camera.position.copy(pose.position);
  params.camera.lookAt(pose.target);
  params.camera.layers.disable(CINEMA_STEP_TRIM_LAYER);

  if (params.camera instanceof THREE.PerspectiveCamera) {
    const targetFov = clampCinemaFov(params.camera.aspect < 1.05 ? CINEMA_MAX_FOV : pose.fov);
    if (Math.abs(params.camera.fov - targetFov) > 0.01) {
      params.camera.fov = targetFov;
      params.camera.updateProjectionMatrix();
    }
  }
}

export function resetCinemaCamera(camera: THREE.Camera) {
  camera.up.set(0, 1, 0);
  camera.layers.enable(CINEMA_STEP_TRIM_LAYER);
  if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - CINEMA_STANDARD_FOV) > 0.01) {
    camera.fov = CINEMA_STANDARD_FOV;
    camera.updateProjectionMatrix();
  }
}
