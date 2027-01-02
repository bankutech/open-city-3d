import { tractionFactor } from './roadResponse';
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useShallow } from 'zustand/react/shallow';
import { isTrafficHeadlightsActive } from '../cityLife/trafficRules';
import { getSurfaceHeight } from '../config/cityLayout';
import { resolveWorldMovement } from '../physics/cityCollision';
import { useGameStore } from '../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { clampDelta } from '../utils/frameDelta';
import { launchPedestriansHitBy, liveActiveVehicle, liveTrafficPoses } from './liveMotion';
import { nextTurnSignalAfterSteer } from './vehicleLighting';
import { VehicleBodyMesh, type VehicleLiveAnim } from './VehicleModels';
import { dirtBrakeFactor, dirtGripFactor, stepLongitudinalSpeed, VEHICLE_STATS } from './vehicleDynamics';
import { conditionSpeedFactor } from '../economy/services';
import { endStuntRun, tickStunt } from '../game/stuntLive';
import { useServicesStore } from '../store/useServicesStore';
const DrivableVehicleEntity = memo(function DrivableVehicleEntity({ vehicleId, simplified }: {
    vehicleId: string;
    simplified: boolean;
}) {
    const initialSpec = useMemo(() => useGameStore.getState().vehicles[vehicleId], [vehicleId]);
    const occupied = useGameStore((s) => Boolean(s.vehicles[vehicleId]?.occupied));
    const headlights = useGameStore((s) => Boolean(s.vehicles[vehicleId]?.headlights));
    const vehicleClass = useGameStore((s) => s.vehicles[vehicleId]?.vehicleClass ?? 'sedan');
    const color = useGameStore((s) => s.vehicles[vehicleId]?.color ?? '#94a3b8');
    const groupRef = useRef<THREE.Group>(null);
    const animRef = useRef<VehicleLiveAnim>({
        steerAngle: 0,
        wheelSpin: 0,
        rollAngle: 0,
        pitchAngle: 0,
        braking: false,
    });
    const keysRef = useRef<Set<string>>(new Set());
    const syncTimerRef = useRef(0);
    const wearAccumRef = useRef(0);
    const dirtLevel = useServicesStore((s) => Math.round((s.dirt[vehicleId] ?? 0) / 10) * 10);
    const wearFlushRef = useRef(0);
    const posRef = useRef(new THREE.Vector3(...(initialSpec?.position ?? [0, 0.25, 0])));
    const yawRef = useRef(initialSpec?.yaw ?? 0);
    const velYawRef = useRef(initialSpec?.yaw ?? 0);
    const speedRef = useRef(initialSpec?.speed ?? 0);
    const steerSmoothRef = useRef(0);
    const suspYRef = useRef(initialSpec?.position[1] ?? 0.25);
    const suspVelRef = useRef(0);
    const crashCooldownRef = useRef(0);
    const smokeGroupRef = useRef<THREE.Group>(null);
    const steerPeakRef = useRef(0);
    const spotRef = useRef<THREE.SpotLight>(null);
    const spotTarget = useMemo(() => {
        const obj = new THREE.Object3D();
        obj.position.set(0, 0.05, 22);
        return obj;
    }, []);
    const isNightOrWet = useGameStore((s) => isTrafficHeadlightsActive(s.timeOfDay, s.weather));
    const prevNightRef = useRef(isNightOrWet);
    useEffect(() => {
        const becameNight = isNightOrWet && !prevNightRef.current;
        prevNightRef.current = isNightOrWet;
        if (becameNight && occupied && !headlights) {
            useGameStore.getState().toggleHeadlights();
        }
    }, [isNightOrWet, occupied, headlights]);
    useLayoutEffect(() => {
        if (groupRef.current) {
            groupRef.current.position.copy(posRef.current);
            groupRef.current.rotation.y = yawRef.current;
        }
    }, []);
    useEffect(() => {
        const latest = useGameStore.getState().vehicles[vehicleId];
        if (!latest)
            return;
        if (occupied) {
            posRef.current.set(...latest.position);
            yawRef.current = latest.yaw;
            velYawRef.current = latest.yaw;
            speedRef.current = latest.speed;
            liveActiveVehicle.activeId = vehicleId;
            liveActiveVehicle.position.set(...latest.position);
            liveActiveVehicle.yaw = latest.yaw;
            liveActiveVehicle.speed = latest.speed;
            liveActiveVehicle.steerAngle = 0;
            liveActiveVehicle.drifting = false;
        }
        else if (liveActiveVehicle.activeId === vehicleId) {
            posRef.current.copy(liveActiveVehicle.position);
            yawRef.current = liveActiveVehicle.yaw;
            velYawRef.current = liveActiveVehicle.yaw;
            liveActiveVehicle.activeId = null;
        }
        steerSmoothRef.current = 0;
        suspYRef.current = posRef.current.y;
        suspVelRef.current = 0;
        speedRef.current = occupied ? latest.speed : 0;
    }, [occupied, vehicleId]);
    useEffect(() => {
        const onDown = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement)?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA')
                return;
            keysRef.current.add(e.code);
            if (e.code === 'KeyH' && useGameStore.getState().activeVehicleId === vehicleId) {
                audioEngine.playHorn();
            }
            if (e.code === 'KeyL' && useGameStore.getState().activeVehicleId === vehicleId) {
                useGameStore.getState().toggleHeadlights();
                if (vehicleClass === 'police' || vehicleClass === 'ambulance') {
                    audioEngine.playSirenPulse();
                }
            }
            if (!e.repeat && useGameStore.getState().activeVehicleId === vehicleId) {
                if (e.code === 'KeyZ') {
                    steerPeakRef.current = 0;
                    useGameStore.getState().toggleTurnSignal('left');
                }
                else if (e.code === 'KeyX') {
                    steerPeakRef.current = 0;
                    useGameStore.getState().toggleTurnSignal('right');
                }
                else if (e.code === 'KeyK') {
                    steerPeakRef.current = 0;
                    useGameStore.getState().toggleTurnSignal('hazard');
                }
            }
        };
        const onUp = (e: KeyboardEvent) => {
            keysRef.current.delete(e.code);
        };
        const onBlur = () => keysRef.current.clear();
        window.addEventListener('keydown', onDown);
        window.addEventListener('keyup', onUp);
        window.addEventListener('blur', onBlur);
        return () => {
            window.removeEventListener('keydown', onDown);
            window.removeEventListener('keyup', onUp);
            window.removeEventListener('blur', onBlur);
        };
    }, [vehicleId, vehicleClass]);
    useFrame((state, rawDelta) => {
        const store = useGameStore.getState();
        const spec = store.vehicles[vehicleId];
        if (!spec)
            return;
        const isActive = store.activeVehicleId === vehicleId;
        if (!isActive && !spec.occupied && !spec.headlights) {
            const dx = posRef.current.x - state.camera.position.x;
            const dz = posRef.current.z - state.camera.position.z;
            const cullDist = store.introPlaying ? 200 : 155;
            const withinView = dx * dx + dz * dz <= cullDist * cullDist;
            if (groupRef.current) {
                groupRef.current.position.copy(posRef.current);
                groupRef.current.rotation.y = yawRef.current;
                groupRef.current.visible = withinView;
            }
            if (!withinView)
                return;
        }
        else if (groupRef.current) {
            groupRef.current.visible = true;
        }
        if (store.introPlaying)
            return;
        const dt = clampDelta(rawDelta);
        crashCooldownRef.current = Math.max(0, crashCooldownRef.current - dt);
        if (isActive && !store.isPaused && !store.isMapOpen && !store.introPlaying && !store.activeInteriorId) {
            const stats = VEHICLE_STATS[spec.vehicleClass];
            const keys = keysRef.current;
            let throttle = 0;
            let steerInput = 0;
            if (keys.has('KeyW') || keys.has('ArrowUp'))
                throttle += 1;
            if (keys.has('KeyS') || keys.has('ArrowDown'))
                throttle -= 1;
            if (keys.has('KeyA') || keys.has('ArrowLeft'))
                steerInput += 1;
            if (keys.has('KeyD') || keys.has('ArrowRight'))
                steerInput -= 1;
            if (Math.abs(store.touchMove[1]) > 0.1)
                throttle -= store.touchMove[1];
            if (Math.abs(store.touchMove[0]) > 0.1)
                steerInput -= store.touchMove[0];
            const handbrake = keys.has('Space') || store.touchBrake;
            const nitroHeld = (keys.has('ShiftLeft') || keys.has('ShiftRight') || store.touchSprint) && throttle > 0 && !handbrake;
            const turboUnlocked = store.collectedTokens.length >= 8;
            const services = useServicesStore.getState();
            const fuelLevel = services.fuel[spec.id] ?? 100;
            const condition = services.condition[spec.id] ?? 100;
            if (fuelLevel <= 0 && throttle > 0)
                throttle = 0;
            const topSpeedLimit = (nitroHeld ? stats.maxSpeed * (turboUnlocked ? 1.32 : 1.15) : stats.maxSpeed) *
                conditionSpeedFactor(condition);
            const boostAccel = nitroHeld ? (turboUnlocked ? 1.48 : 1.24) : 1.0;
            let speed = speedRef.current;
            const dirtNow = services.dirt[spec.id] ?? 0;
            const traction = tractionFactor(store.weather, condition);
            const brakeF = dirtBrakeFactor(dirtNow) * traction;
            const gripF = dirtGripFactor(dirtNow) * traction;
            const dirtStats = brakeF === 1 ? stats : { ...stats, brake: stats.brake * brakeF, handbrake: stats.handbrake * brakeF };
            speed = stepLongitudinalSpeed(dirtStats, {
                speed,
                throttle,
                handbrake,
                topSpeedLimit,
                boostAccel,
                dt,
            });
            animRef.current.nitroActive = spec.vehicleClass !== 'bicycle' && nitroHeld && speed > 6;
            if (spec.vehicleClass !== 'bicycle') {
                wearAccumRef.current += Math.abs(speed) * dt;
                wearFlushRef.current += dt;
                if (wearFlushRef.current >= 0.5) {
                    useServicesStore.getState().burnAndWear(spec.id, wearAccumRef.current);
                    wearAccumRef.current = 0;
                    wearFlushRef.current = 0;
                }
            }
            const steerRate = 1 - Math.exp(-8.5 * dt);
            steerSmoothRef.current += (steerInput - steerSmoothRef.current) * steerRate;
            const signalStep = nextTurnSignalAfterSteer(store.turnSignal, steerPeakRef.current, steerSmoothRef.current);
            steerPeakRef.current = signalStep.nextPeak;
            if (signalStep.nextSignal !== store.turnSignal) {
                store.setTurnSignal(signalStep.nextSignal);
            }
            animRef.current.turnSignal = signalStep.nextSignal;
            const absSpd = Math.abs(speed);
            const lowSpeedGrip = Math.min(1, absSpd / 5.2);
            const highSpeedDamp = 1 - 0.38 * Math.min(1, absSpd / stats.maxSpeed);
            const directionSign = speed >= -0.1 ? 1 : -1;
            const isDriftCar = spec.vehicleClass === 'drift';
            const isDrifting = (isDriftCar && absSpd > 10 && Math.abs(steerSmoothRef.current) > 0.22) ||
                (handbrake && absSpd > 7 && Math.abs(steerSmoothRef.current) > 0.22);
            const driftMult = isDrifting ? (isDriftCar ? 1.44 : 1.32) : 1.0;
            animRef.current.steerAngle = steerSmoothRef.current * 0.42;
            yawRef.current +=
                steerSmoothRef.current * stats.turnRate * lowSpeedGrip * highSpeedDamp * directionSign * driftMult * dt;
            const gripBlend = (isDrifting ? (isDriftCar ? 2.6 : 4.2) : 14.0) * gripF;
            let slipDiff = yawRef.current - velYawRef.current;
            while (slipDiff > Math.PI)
                slipDiff -= Math.PI * 2;
            while (slipDiff < -Math.PI)
                slipDiff += Math.PI * 2;
            const maxSlip = (isDriftCar ? 0.64 : 0.46) * gripF;
            if (Math.abs(slipDiff) > maxSlip) {
                velYawRef.current = yawRef.current - Math.sign(slipDiff) * maxSlip;
            }
            else {
                velYawRef.current += slipDiff * (1 - Math.exp(-gripBlend * dt));
            }
            if (smokeGroupRef.current) {
                smokeGroupRef.current.visible = isDrifting && !simplified;
                if (isDrifting && !simplified) {
                    const pulse = 0.75 + Math.sin(performance.now() * 0.03) * 0.28;
                    smokeGroupRef.current.scale.set(pulse, pulse, 0.9 + (absSpd / 45) * 0.7);
                }
            }
            const fx = Math.sin(velYawRef.current);
            const fz = Math.cos(velYawRef.current);
            const prevX = posRef.current.x;
            const prevZ = posRef.current.z;
            const stepDist = speed * dt;
            const rawX = prevX + fx * stepDist;
            const rawZ = prevZ + fz * stepDist;
            const radius = spec.vehicleClass === 'bus' || spec.vehicleClass === 'truck'
                ? 2.45
                : spec.vehicleClass === 'bicycle'
                    ? 0.95
                    : 1.75;
            let [rx, rz, collided] = resolveWorldMovement(rawX, rawZ, radius, posRef.current.y);
            for (const otherId in store.vehicles) {
                const other = store.vehicles[otherId];
                if (other.id === spec.id)
                    continue;
                const dx = rx - other.position[0];
                const dz = rz - other.position[2];
                const dist = Math.hypot(dx, dz);
                const minDist = radius + 1.8;
                if (dist > 0.001 && dist < minDist) {
                    const push = minDist - dist;
                    rx += (dx / dist) * push;
                    rz += (dz / dist) * push;
                    collided = true;
                }
            }
            let hitTrafficHard = false;
            for (let tIdx = 0; tIdx < liveTrafficPoses.length; tIdx++) {
                const tr = liveTrafficPoses[tIdx];
                if (!tr.active)
                    continue;
                if (Math.abs(tr.y - posRef.current.y) > 3.5)
                    continue;
                const dx = rx - tr.x;
                const dz = rz - tr.z;
                const dist = Math.hypot(dx, dz);
                const minDist = radius + tr.radius;
                if (dist > 0.001 && dist < minDist) {
                    const nx = dx / dist;
                    const nz = dz / dist;
                    const push = minDist - dist;
                    rx += nx * push * 0.65;
                    rz += nz * push * 0.65;
                    tr.bumpVx = -nx * Math.max(4, Math.abs(speed) * 0.45);
                    tr.bumpVz = -nz * Math.max(4, Math.abs(speed) * 0.45);
                    tr.bumpTimer = 0.6;
                    collided = true;
                    if (Math.abs(speed) > 15 && spec.vehicleClass !== 'police' && spec.vehicleClass !== 'ambulance') {
                        hitTrafficHard = true;
                    }
                }
            }
            if (hitTrafficHard && crashCooldownRef.current <= 0) {
                store.reportCrime('RECKLESS COLLISION', 1);
            }
            let stuntPedHits = 0;
            if (Math.abs(speed) > 3 && crashCooldownRef.current <= 0) {
                const hits = launchPedestriansHitBy(rx, rz, radius, fx, fz, speed);
                stuntPedHits = hits;
                if (hits > 0) {
                    audioEngine.playCrash(Math.min(1, 0.45 + hits * 0.2));
                    crashCooldownRef.current = 0.35;
                    speed *= 0.82;
                    if (Math.abs(speed) > 4.2 && spec.vehicleClass !== 'ambulance') {
                        store.reportCrime('PEDESTRIAN HIT-AND-RUN', hits > 1 ? 2 : 1);
                    }
                }
            }
            if (collided) {
                const pushX = rx - rawX;
                const pushZ = rz - rawZ;
                const pushLen = Math.hypot(pushX, pushZ);
                if (pushLen > 0.0005) {
                    const nx = pushX / pushLen;
                    const nz = pushZ / pushLen;
                    const vx = fx * speed;
                    const vz = fz * speed;
                    const vDotN = vx * nx + vz * nz;
                    if (vDotN < 0) {
                        const impactStrength = Math.min(1, -vDotN / 22);
                        if (impactStrength > 0.18 && crashCooldownRef.current <= 0) {
                            services.recordImpact(spec.id, impactStrength);
                            audioEngine.playCrash(impactStrength);
                            crashCooldownRef.current = 0.35;
                            suspVelRef.current += impactStrength * 1.4;
                        }
                        const bounce = -vDotN > 14 ? 0.14 : 0.02;
                        const slideVx = vx - (1 + bounce) * vDotN * nx;
                        const slideVz = vz - (1 + bounce) * vDotN * nz;
                        speed = (slideVx * fx + slideVz * fz) * 0.96;
                    }
                }
            }
            const frontY = getSurfaceHeight(rx + fx * 1.35, rz + fz * 1.35, posRef.current.y);
            const rearY = getSurfaceHeight(rx - fx * 1.35, rz - fz * 1.35, posRef.current.y);
            const centerY = getSurfaceHeight(rx, rz, posRef.current.y);
            const targetGroundY = Math.max(centerY, (frontY + rearY) * 0.5);
            const springForce = (targetGroundY - suspYRef.current) * 165;
            const dampForce = -suspVelRef.current * 20;
            suspVelRef.current += (springForce + dampForce) * dt;
            suspYRef.current += suspVelRef.current * dt;
            const ry = Math.max(targetGroundY - 0.08, suspYRef.current);
            posRef.current.set(rx, ry, rz);
            speedRef.current = speed;
            animRef.current.wheelSpin += speed * dt * 2.4;
            animRef.current.braking = handbrake || throttle < 0;
            const slopePitch = Math.atan2(rearY - frontY, 2.7);
            const targetRoll = spec.vehicleClass === 'motorcycle' || spec.vehicleClass === 'bicycle'
                ? -steerSmoothRef.current * lowSpeedGrip * 0.44
                : steerSmoothRef.current * lowSpeedGrip * Math.min(0.085, absSpd * 0.0028);
            const accelPitch = throttle < 0 || handbrake ? 0.032 : throttle > 0 ? -0.022 : 0;
            const rotBlend = 1 - Math.exp(-9 * dt);
            animRef.current.rollAngle += (targetRoll - animRef.current.rollAngle) * rotBlend;
            animRef.current.pitchAngle += (slopePitch + accelPitch - animRef.current.pitchAngle) * rotBlend;
            liveActiveVehicle.activeId = spec.id;
            liveActiveVehicle.position.copy(posRef.current);
            liveActiveVehicle.yaw = yawRef.current;
            liveActiveVehicle.speed = speed;
            liveActiveVehicle.steerAngle = animRef.current.steerAngle;
            liveActiveVehicle.drifting = isDrifting;
            tickStunt({ dt, speedKmh: Math.abs(speed) * 3.6, drifting: isDrifting, pedHits: stuntPedHits });
            syncTimerRef.current += dt;
            if (syncTimerRef.current > 0.08) {
                syncTimerRef.current = 0;
                store.updateVehiclePose(spec.id, [rx, ry, rz], yawRef.current, speed, animRef.current.steerAngle);
            }
        }
        else {
            if (!isActive)
                endStuntRun();
            animRef.current.braking = false;
            animRef.current.turnSignal = isActive ? store.turnSignal : 'off';
            if (smokeGroupRef.current)
                smokeGroupRef.current.visible = false;
        }
        if (groupRef.current) {
            groupRef.current.position.copy(posRef.current);
            groupRef.current.rotation.y = yawRef.current;
        }
    });
    const headlightsActive = occupied && headlights;
    useEffect(() => {
        if (spotRef.current)
            spotRef.current.target = spotTarget;
    }, [spotTarget, headlightsActive]);
    if (!initialSpec)
        return null;
    return (<group ref={groupRef}>
      <VehicleBodyMesh vehicleClass={vehicleClass} color={color} vehicleId={vehicleId} dirt={dirtLevel} headlightsOn={headlightsActive} simplified={simplified} animRef={animRef}/>
      <group ref={smokeGroupRef} visible={false} position={[0, 0.28, -1.75]}>
        {[-0.82, 0.82].map((sx, idx) => (<mesh key={idx} position={[sx, 0, -0.35]}>
            <sphereGeometry args={[0.42, 8, 8]}/>
            <meshBasicMaterial color="#e2e8f0" transparent opacity={0.42}/>
          </mesh>))}
      </group>
      <primitive object={spotTarget}/>
      {headlightsActive && (<spotLight ref={spotRef} position={[0, 1.15, 2.2]} angle={0.62} penumbra={0.58} distance={62} decay={1.2} intensity={52} color="#fff5dc"/>)}
    </group>);
});
export function VehicleController() {
    const vehicleIds = useGameStore(useShallow((s) => Object.keys(s.vehicles)));
    const introPlaying = useGameStore((s) => s.introPlaying);
    const activeVehicleId = useGameStore((s) => s.activeVehicleId);
    return (<group>
      {vehicleIds.map((id) => (<DrivableVehicleEntity key={id} vehicleId={id} simplified={introPlaying || activeVehicleId !== id}/>))}
    </group>);
}
