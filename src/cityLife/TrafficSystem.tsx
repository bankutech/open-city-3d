import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { HIGHWAY_Z, ROAD_COORDS, getSurfaceHeight, type VehicleClass } from '../config/cityLayout';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { resolveWorldMovement } from '../physics/cityCollision';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { detectSoftwareGl } from '../utils/glCaps';
import { getTrafficSignalPhase } from './trafficSignals';
import { computeSafeFollowDist, evaluateEmergencyYield, isIntersectionOccupied, isTrafficHeadlightsActive, shouldStopForSignal, } from './trafficRules';
import { liveEmergencySirens, liveDispatchSirens, mergedEmergencySirens, liveTrafficPoses, livePedestrians, livePlayer } from '../vehicles/liveMotion';
import { computeAiTurnSignal, type TurnSignalState } from '../vehicles/vehicleLighting';
import { VehicleBodyMesh, type VehicleLiveAnim } from '../vehicles/VehicleModels';
interface TrafficCarAgent {
    id: number;
    vehicleClass: VehicleClass;
    color: string;
    axis: 'x' | 'z';
    dir: 1 | -1;
    roadCoord: number;
    pos: number;
    speed: number;
    maxSpeed: number;
    x: number;
    y: number;
    z: number;
    yaw: number;
    steerAngle: number;
    turnCooldown: number;
    serviceStopTimer: number;
    serviceCooldown: number;
    radius: number;
    expressway?: boolean;
}
const TRAFFIC_CLASSES: VehicleClass[] = ['sedan', 'suv', 'sports', 'drift', 'sedan', 'bus', 'truck', 'police'];
const TRAFFIC_COLORS = ['#dc2626', '#f8fafc', '#2563eb', '#475569', '#d97706', '#0f766e', '#1e293b', '#94a3b8'];
function createRng(s: number) {
    let seed = s >>> 0;
    return () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}
function normalizeAngle(target: number, current: number) {
    let diff = target - current;
    while (diff > Math.PI)
        diff -= Math.PI * 2;
    while (diff < -Math.PI)
        diff += Math.PI * 2;
    return diff;
}
export function TrafficSystem() {
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const introPlaying = useGameStore((s) => s.introPlaying);
    const quality = useGameStore((s) => s.quality);
    const trafficHeadlightsOn = useGameStore((s) => isTrafficHeadlightsActive(s.timeOfDay, s.weather));
    const groupRefs = useRef<(THREE.Group | null)[]>([]);
    const isSoftGl = useMemo(() => detectSoftwareGl(), []);
    const baseCount = quality === 'LOW' ? 16 : quality === 'MEDIUM' ? 22 : 28;
    const activeCount = introPlaying ? Math.min(baseCount, 16) : baseCount;
    const { agents, animRefs } = useMemo(() => {
        const rnd = createRng(7711);
        const roadChoices = ROAD_COORDS.filter((r) => r <= 420 && r >= -420);
        const out: TrafficCarAgent[] = [];
        const anims: React.MutableRefObject<VehicleLiveAnim>[] = [];
        liveTrafficPoses.length = 0;
        let expressIdx = 0;
        for (let i = 0; i < 36; i++) {
            const isExpress = i % 6 === 5;
            const axis = isExpress ? 'x' : i % 2 === 0 ? 'x' : 'z';
            const dir = (rnd() < 0.5 ? 1 : -1) as 1 | -1;
            const roadCoord = isExpress ? HIGHWAY_Z : roadChoices[Math.floor(rnd() * roadChoices.length)];
            const pos = isExpress
                ? -380 + expressIdx++ * 210
                : axis === 'x'
                    ? -460 + rnd() * 920
                    : -460 + rnd() * 840;
            const vClass = TRAFFIC_CLASSES[i % TRAFFIC_CLASSES.length];
            const laneOffset = dir > 0 ? 2.7 : -2.7;
            const x = axis === 'x' ? pos : roadCoord + laneOffset;
            const z = axis === 'x' ? roadCoord - laneOffset : pos;
            const y = isExpress ? getSurfaceHeight(x, z, 9.0) : 0.04;
            const yaw = axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : dir > 0 ? 0 : Math.PI;
            const radius = vClass === 'bus' || vClass === 'truck' ? 2.4 : 1.75;
            out.push({
                id: i,
                vehicleClass: vClass,
                color: TRAFFIC_COLORS[i % TRAFFIC_COLORS.length],
                axis,
                dir,
                roadCoord,
                pos,
                speed: isExpress ? 24 : 12 + rnd() * 6,
                maxSpeed: isExpress ? 26 + rnd() * 6 : vClass === 'bus' || vClass === 'truck' ? 13 : 16 + rnd() * 5,
                x,
                y,
                z,
                yaw,
                steerAngle: 0,
                turnCooldown: 1 + rnd() * 4,
                serviceStopTimer: 0,
                serviceCooldown: 6 + (i % 7) * 3,
                radius,
                expressway: isExpress,
            });
            anims.push({
                current: { steerAngle: 0, wheelSpin: 0, rollAngle: 0, pitchAngle: 0, braking: false },
            });
            liveTrafficPoses.push({
                id: i,
                active: false,
                x,
                y,
                z,
                radius,
                speed: isExpress ? 24 : 12,
                bumpVx: 0,
                bumpVz: 0,
                bumpTimer: 0,
            });
        }
        return { agents: out, animRefs: anims };
    }, []);
    const serviceStops = useMemo(() => ALL_CITY_PLACES.filter((p) => p.subType === 'petrol-pump' || p.subType === 'taxi-stand' || p.subType === 'car-wash' || p.subType === 'ev-charging').map((p) => ({
        x: p.position[0],
        z: p.position[2],
        subType: p.subType,
    })), []);
    useFrame((state, rawDelta) => {
        if (activeInteriorId)
            return;
        const dt = clampDelta(rawDelta);
        const store = useGameStore.getState();
        const refX = store.introPlaying ? state.camera.position.x : livePlayer.position.x;
        const refZ = store.introPlaying ? state.camera.position.z : livePlayer.position.z;
        const px = livePlayer.position.x;
        const pz = livePlayer.position.z;
        const playerY = livePlayer.position.y;
        const timeSec = state.clock.elapsedTime;
        for (let i = 0; i < agents.length; i++) {
            const pose = liveTrafficPoses[i];
            if (pose)
                pose.active = i < activeCount;
        }
        for (let i = 0; i < activeCount; i++) {
            const a = agents[i];
            const tr = liveTrafficPoses[i];
            a.turnCooldown = Math.max(0, a.turnCooldown - dt);
            a.serviceCooldown = Math.max(0, a.serviceCooldown - dt);
            if (tr && tr.bumpTimer > 0) {
                tr.bumpTimer = Math.max(0, tr.bumpTimer - dt);
                a.speed = Math.min(a.speed, 2);
                const [bx, bz] = resolveWorldMovement(a.x + tr.bumpVx * dt, a.z + tr.bumpVz * dt, a.radius, a.y);
                a.x = bx;
                a.z = bz;
                tr.bumpVx *= Math.exp(-5 * dt);
                tr.bumpVz *= Math.exp(-5 * dt);
                a.pos = a.axis === 'x' ? a.x : a.z;
            }
            let mustStop = tr ? tr.bumpTimer > 0.1 : false;
            const nextInter = ROAD_COORDS.find((r) => {
                const d = (r - a.pos) * a.dir;
                return d > 8.8 && d < 24.0;
            });
            const turnInter = ROAD_COORDS.find((r) => Math.abs(a.pos - r) < 2.2 && r >= -420 && r <= 420);
            const onExpressway = Boolean(a.expressway);
            let approachTurnSignal: TurnSignalState = 'off';
            if (!onExpressway && nextInter !== undefined && nextInter <= 420 && nextInter >= -420) {
                const distToInter = (nextInter - a.pos) * a.dir;
                if (a.turnCooldown <= 0 && !(a.axis === 'z' && nextInter === HIGHWAY_Z) && ((i + Math.abs(Math.round(nextInter / 120))) % 3 === 0)) {
                    const plannedNextAxis = a.axis === 'x' ? 'z' : 'x';
                    const plannedNextDir = (i % 2 === 0 ? 1 : -1) as 1 | -1;
                    approachTurnSignal = computeAiTurnSignal(a.axis, a.dir, plannedNextAxis, plannedNextDir);
                }
                const sig = getTrafficSignalPhase(timeSec, a.axis);
                if (shouldStopForSignal(distToInter, sig, a.speed)) {
                    mustStop = true;
                }
                else if (sig === 'green') {
                    const interX = a.axis === 'x' ? nextInter : a.roadCoord;
                    const interZ = a.axis === 'x' ? a.roadCoord : nextInter;
                    for (let j = 0; j < activeCount; j++) {
                        if (i === j)
                            continue;
                        const b = agents[j];
                        if (isIntersectionOccupied(interX, interZ, b.x, b.z, b.y, a.y, b.axis, a.axis)) {
                            mustStop = true;
                            break;
                        }
                    }
                }
            }
            if (!onExpressway &&
                turnInter !== undefined &&
                a.turnCooldown <= 0 &&
                ((i + Math.abs(Math.round(turnInter / 120))) % 3 === 0) &&
                !(a.axis === 'z' && turnInter === HIGHWAY_Z)) {
                const sig = getTrafficSignalPhase(timeSec, a.axis);
                if (sig === 'green') {
                    a.axis = a.axis === 'x' ? 'z' : 'x';
                    a.dir = (i % 2 === 0 ? 1 : -1) as 1 | -1;
                    a.pos = a.roadCoord;
                    a.roadCoord = turnInter;
                    a.turnCooldown = 7;
                }
            }
            const fwdX = a.axis === 'x' ? a.dir : 0;
            const fwdZ = a.axis === 'z' ? a.dir : 0;
            const followDist = computeSafeFollowDist(a.speed, a.vehicleClass);
            if (Math.abs(playerY - a.y) < 3.2) {
                const dPlayerX = px - a.x;
                const dPlayerZ = pz - a.z;
                const fwdPlayer = dPlayerX * fwdX + dPlayerZ * fwdZ;
                const latPlayer = Math.abs(dPlayerX * fwdZ - dPlayerZ * fwdX);
                if (fwdPlayer > 1.5 && fwdPlayer < followDist + 2.5 && latPlayer < 3.5) {
                    mustStop = true;
                }
            }
            for (let j = 0; j < activeCount; j++) {
                if (i === j)
                    continue;
                const b = agents[j];
                if (Math.abs(b.y - a.y) > 3.2)
                    continue;
                const dx = b.x - a.x;
                const dz = b.z - a.z;
                const fwd = dx * fwdX + dz * fwdZ;
                const lat = Math.abs(dx * fwdZ - dz * fwdX);
                if (fwd > 0 && fwd < followDist && lat < 3.1) {
                    mustStop = true;
                    break;
                }
            }
            if (!mustStop) {
                for (const vid in store.vehicles) {
                    const v = store.vehicles[vid];
                    if (Math.abs(v.position[1] - a.y) > 3.2)
                        continue;
                    const dx = v.position[0] - a.x;
                    const dz = v.position[2] - a.z;
                    const fwd = dx * fwdX + dz * fwdZ;
                    const lat = Math.abs(dx * fwdZ - dz * fwdX);
                    if (fwd > 0.5 && fwd < followDist && lat < 2.55) {
                        mustStop = true;
                        break;
                    }
                }
            }
            if (!mustStop && a.y < 1.5 && Math.abs(a.x - refX) < 135 && Math.abs(a.z - refZ) < 135) {
                for (let p = 0; p < livePedestrians.count; p++) {
                    if (livePedestrians.knockTimer[p] > 0 || livePedestrians.hidden[p] === 1)
                        continue;
                    const dx = livePedestrians.x[p] - a.x;
                    const dz = livePedestrians.z[p] - a.z;
                    if (Math.abs(dx) > 12 || Math.abs(dz) > 12)
                        continue;
                    const fwd = dx * fwdX + dz * fwdZ;
                    const lat = Math.abs(dx * fwdZ - dz * fwdX);
                    if (fwd > 1.2 && fwd < 11.5 && lat < 2.6) {
                        mustStop = true;
                        break;
                    }
                }
            }
            let serviceSpeedCap = Infinity;
            if (!onExpressway && a.y < 1.5 && a.vehicleClass !== 'police') {
                if (a.serviceStopTimer > 0) {
                    a.serviceStopTimer = Math.max(0, a.serviceStopTimer - dt);
                    mustStop = true;
                }
                else if (a.serviceCooldown <= 0 && (a.id + Math.floor(timeSec / 18)) % 6 === 0) {
                    for (let sIdx = 0; sIdx < serviceStops.length; sIdx++) {
                        const stop = serviceStops[sIdx];
                        const dx = stop.x - a.x;
                        const dz = stop.z - a.z;
                        const fwd = dx * fwdX + dz * fwdZ;
                        const lat = Math.abs(dx * fwdZ - dz * fwdX);
                        if (fwd > 2.0 && fwd < 22.0 && lat < 13.5) {
                            serviceSpeedCap = fwd < 9.5 ? 0 : 5.2;
                            if (fwd < 9.5) {
                                a.serviceStopTimer = 1.6 + (a.id % 3) * 0.45;
                                a.serviceCooldown = 28;
                                mustStop = true;
                            }
                            break;
                        }
                    }
                }
            }
            const emergencyYield = a.vehicleClass !== 'police' && (liveEmergencySirens.length > 0 || liveDispatchSirens.length > 0)
                ? evaluateEmergencyYield(a.x, a.z, a.y, mergedEmergencySirens())
                : { yielding: false, extraRightOffset: 0, speedCap: Infinity };
            const targetSpeed = mustStop ? 0 : Math.min(a.maxSpeed, emergencyYield.speedCap, serviceSpeedCap);
            a.speed += (targetSpeed - a.speed) * (1 - Math.exp(-(mustStop ? 7.5 : 3.2) * dt));
            a.pos += a.speed * a.dir * dt;
            const maxPos = a.expressway ? 895 : a.axis === 'x' ? 520 : 415;
            const minPos = a.expressway ? -395 : -520;
            if (a.pos > maxPos) {
                a.pos = maxPos;
                a.dir = -1;
            }
            else if (a.pos < minPos) {
                a.pos = minPos;
                a.dir = 1;
            }
            const laneBase = a.dir > 0 ? 2.7 : -2.7;
            const laneOffset = laneBase + (a.dir > 0 ? emergencyYield.extraRightOffset : -emergencyYield.extraRightOffset);
            let targetX = a.x;
            let targetZ = a.z;
            let targetYaw = a.yaw;
            if (a.axis === 'x') {
                targetX = a.pos;
                targetZ = a.roadCoord - laneOffset;
                targetYaw = a.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            }
            else {
                targetX = a.roadCoord + laneOffset;
                targetZ = a.pos;
                targetYaw = a.dir > 0 ? 0 : Math.PI;
            }
            const posBlend = 1 - Math.exp(-10 * dt);
            a.x += (targetX - a.x) * posBlend;
            a.z += (targetZ - a.z) * posBlend;
            const yawDiff = normalizeAngle(targetYaw, a.yaw);
            a.yaw += yawDiff * (1 - Math.exp(-6.5 * dt));
            a.y = a.expressway
                ? getSurfaceHeight(a.x, a.z, Math.abs(a.x) < 420 ? 8.8 : 2.2)
                : getSurfaceHeight(a.x, a.z, a.y);
            const anim = animRefs[i].current;
            anim.wheelSpin += a.speed * dt * 2.4;
            anim.steerAngle = Math.max(-0.4, Math.min(0.4, yawDiff * 0.6));
            anim.braking = mustStop || a.speed < 2.2;
            anim.rollAngle = Math.max(-0.04, Math.min(0.04, yawDiff * 0.08));
            if (tr && tr.bumpTimer > 0.05) {
                anim.turnSignal = 'hazard';
            }
            else if (a.serviceStopTimer > 0) {
                anim.turnSignal = 'hazard';
            }
            else if (emergencyYield.yielding) {
                anim.turnSignal = 'right';
            }
            else if (Math.abs(yawDiff) > 0.06) {
                anim.turnSignal = yawDiff > 0 ? 'left' : 'right';
            }
            else {
                anim.turnSignal = approachTurnSignal;
            }
            if (tr) {
                tr.x = a.x;
                tr.y = a.y;
                tr.z = a.z;
                tr.speed = a.speed;
            }
            const grp = groupRefs.current[i];
            if (grp) {
                const dx = a.x - refX;
                const dz = a.z - refZ;
                const maxDrawDist = isSoftGl ? 85 : 135;
                const cullLimit = Math.min(store.introPlaying ? maxDrawDist + 45 : maxDrawDist, store.renderDistance);
                const isVisible = dx * dx + dz * dz < cullLimit * cullLimit;
                grp.visible = isVisible;
                if (isVisible) {
                    grp.position.set(a.x, a.y, a.z);
                    grp.rotation.y = a.yaw;
                }
            }
        }
    });
    if (activeInteriorId)
        return null;
    return (<group>
      {agents.slice(0, activeCount).map((a, idx) => (<group key={a.id} ref={(el) => {
                groupRefs.current[idx] = el;
            }} position={[a.x, a.y, a.z]} rotation={[0, a.yaw, 0]}>
          <VehicleBodyMesh vehicleClass={a.vehicleClass} color={a.color} variantIndex={a.id} headlightsOn={trafficHeadlightsOn || a.vehicleClass === 'police'} aiTraffic simplified animRef={animRefs[idx]}/>
        </group>))}
    </group>);
}
