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
export const HARBOR_HELIPAD_POS = [240, 0.16, 474] as const;
export const DREAM_HOUSE_HELIPAD_POS = [0, 37.6, 0] as const;
export const SKYWATCH_TOWER_POS = [-120, 0.16, 474] as const;
export const SKYWATCH_DECK_Y = 140.0;
export const SKYWATCH_DECK_RADIUS = 9.0;
export const SKYWATCH_DECK_SAFE_RADIUS = 7.75;
export const SKYWATCH_CORE_COLLISION_RADIUS = 1.68;
export const SKYWATCH_LADDER_Z = SKYWATCH_TOWER_POS[2] - 8.72;
export const SKYWATCH_CLIMB_Z = SKYWATCH_TOWER_POS[2] - 9.28;
export const SKYWATCH_GATE_Z = SKYWATCH_TOWER_POS[2] - 7.15;
export const liveHelicopterPose = {
    x: 240,
    y: 0.56,
    z: 474,
    yaw: -Math.PI * 0.78,
    pitch: 0,
    roll: 0,
    speed: 0,
    rotorRpm: 0.08,
    origin: 'bayview' as 'bayview' | 'dreamhouse',
};
export function clampTowerDeckPos(x: number, z: number): [
    number,
    number
] {
    const dx = x - SKYWATCH_TOWER_POS[0];
    const dz = z - SKYWATCH_TOWER_POS[2];
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) {
        return [SKYWATCH_TOWER_POS[0], SKYWATCH_TOWER_POS[2] - SKYWATCH_CORE_COLLISION_RADIUS];
    }
    if (dist < SKYWATCH_CORE_COLLISION_RADIUS) {
        const s = SKYWATCH_CORE_COLLISION_RADIUS / dist;
        return [SKYWATCH_TOWER_POS[0] + dx * s, SKYWATCH_TOWER_POS[2] + dz * s];
    }
    if (dist > SKYWATCH_DECK_SAFE_RADIUS) {
        const s = SKYWATCH_DECK_SAFE_RADIUS / dist;
        return [SKYWATCH_TOWER_POS[0] + dx * s, SKYWATCH_TOWER_POS[2] + dz * s];
    }
    return [x, z];
}
export function clampHelicopterAirspace(x: number, y: number, z: number, surfaceY: number): [
    number,
    number,
    number
] {
    let cx = Math.max(-760, Math.min(760, x));
    let cz = Math.max(-760, Math.min(1240, z));
    const dxTower = cx - SKYWATCH_TOWER_POS[0];
    const dzTower = cz - SKYWATCH_TOWER_POS[2];
    const dTower = Math.hypot(dxTower, dzTower);
    if (dTower < 11.5 && y < 168) {
        const s = 11.5 / Math.max(0.01, dTower);
        cx = SKYWATCH_TOWER_POS[0] + dxTower * s;
        cz = SKYWATCH_TOWER_POS[2] + dzTower * s;
    }
    const overDreamHouseRoof = Math.abs(cx) < 28 && Math.abs(cz) < 28;
    const minY = overDreamHouseRoof ? 38.2 : Math.max(0.56, surfaceY + 0.42);
    const cy = Math.max(minY, Math.min(220, y));
    return [cx, cy, cz];
}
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
export interface LiveEmergencySiren {
    x: number;
    y: number;
    z: number;
}
export const liveEmergencySirens: LiveEmergencySiren[] = [];
export const liveDispatchSirens: LiveEmergencySiren[] = [];
const mergedSirens: LiveEmergencySiren[] = [];
export function mergedEmergencySirens(): readonly LiveEmergencySiren[] {
    mergedSirens.length = 0;
    for (let i = 0; i < liveEmergencySirens.length; i++) mergedSirens.push(liveEmergencySirens[i]);
    for (let i = 0; i < liveDispatchSirens.length; i++) mergedSirens.push(liveDispatchSirens[i]);
    return mergedSirens;
}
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
    hidden: new Uint8Array(MAX_LIVE_PEDESTRIANS),
    faceYaw: new Float32Array(MAX_LIVE_PEDESTRIANS),
    offsetX: new Float32Array(MAX_LIVE_PEDESTRIANS),
    offsetZ: new Float32Array(MAX_LIVE_PEDESTRIANS),
};
export function launchPedestriansHitBy(carX: number, carZ: number, carRadius: number, headingX: number, headingZ: number, carSpeed: number): number {
    let hits = 0;
    const launchSpeed = Math.min(14, Math.max(4.5, Math.abs(carSpeed) * 0.6));
    for (let i = 0; i < livePedestrians.count; i++) {
        if (livePedestrians.knockTimer[i] > 0 || livePedestrians.hidden[i] === 1)
            continue;
        const dx = livePedestrians.x[i] - carX;
        const dz = livePedestrians.z[i] - carZ;
        const dist = Math.hypot(dx, dz);
        if (dist >= carRadius + PED_BODY_RADIUS || dist < 1e-4)
            continue;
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
