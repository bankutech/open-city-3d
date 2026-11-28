import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSurfaceHeight, type VehicleClass } from '../config/cityLayout';
import { resolveWorldMovement } from '../physics/cityCollision';
import { useGameStore, type VehicleRuntimeState } from '../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { clampDelta } from '../utils/frameDelta';
import { launchPedestriansHitBy, liveActiveVehicle, liveTrafficPoses } from './liveMotion';
import { VehicleBodyMesh, type VehicleLiveAnim } from './VehicleModels';

interface VehiclePerfStats {
  accel: number;
  maxSpeed: number;
  reverseMax: number;
  turnRate: number;
}

const VEHICLE_STATS: Record<VehicleClass, VehiclePerfStats> = {
  drift: { accel: 27, maxSpeed: 46, reverseMax: 15, turnRate: 2.55 },
  sports: { accel: 24, maxSpeed: 44, reverseMax: 14, turnRate: 2.25 },
  police: { accel: 21, maxSpeed: 39, reverseMax: 13, turnRate: 2.15 },
  ambulance: { accel: 16, maxSpeed: 34, reverseMax: 11, turnRate: 1.85 },
  motorcycle: { accel: 26, maxSpeed: 41, reverseMax: 8, turnRate: 2.65 },
  bicycle: { accel: 11, maxSpeed: 16, reverseMax: 4, turnRate: 3.1 },
  sedan: { accel: 17, maxSpeed: 33, reverseMax: 11, turnRate: 1.95 },
  suv: { accel: 15, maxSpeed: 30, reverseMax: 10, turnRate: 1.8 },
  bus: { accel: 9.5, maxSpeed: 22, reverseMax: 8, turnRate: 1.35 },
  truck: { accel: 10, maxSpeed: 24, reverseMax: 8, turnRate: 1.4 },
};

function DrivableVehicleEntity({ spec, simplified }: { spec: VehicleRuntimeState; simplified: boolean }) {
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

  const posRef = useRef(new THREE.Vector3(...spec.position));
  const yawRef = useRef(spec.yaw);
  const velYawRef = useRef(spec.yaw);
  const speedRef = useRef(spec.speed);
  const steerSmoothRef = useRef(0);
  const suspYRef = useRef(spec.position[1]);
  const suspVelRef = useRef(0);
  const crashCooldownRef = useRef(0);
  const smokeGroupRef = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.copy(posRef.current);
      groupRef.current.rotation.y = yawRef.current;
    }
  }, []);

  useEffect(() => {
    if (spec.occupied) {
      posRef.current.set(...spec.position);
      yawRef.current = spec.yaw;
      velYawRef.current = spec.yaw;
      speedRef.current = spec.speed;
      liveActiveVehicle.activeId = spec.id;
      liveActiveVehicle.position.set(...spec.position);
      liveActiveVehicle.yaw = spec.yaw;
      liveActiveVehicle.speed = spec.speed;
      liveActiveVehicle.steerAngle = 0;
      liveActiveVehicle.drifting = false;
    } else if (liveActiveVehicle.activeId === spec.id) {

      posRef.current.copy(liveActiveVehicle.position);
      yawRef.current = liveActiveVehicle.yaw;
      velYawRef.current = liveActiveVehicle.yaw;
      liveActiveVehicle.activeId = null;
    }
    steerSmoothRef.current = 0;
    suspYRef.current = posRef.current.y;
    suspVelRef.current = 0;
    speedRef.current = spec.occupied ? spec.speed : 0;
  }, [spec.occupied, spec.id]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keysRef.current.add(e.code);
      if (e.code === 'KeyH' && useGameStore.getState().activeVehicleId === spec.id) {
        audioEngine.playHorn();
      }
      if (e.code === 'KeyL' && useGameStore.getState().activeVehicleId === spec.id) {
        useGameStore.getState().toggleHeadlights();
        if (spec.vehicleClass === 'police' || spec.vehicleClass === 'ambulance') {
          audioEngine.playSirenPulse();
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
  }, [spec.id]);

  useFrame((_, rawDelta) => {
    const store = useGameStore.getState();
    if (store.introPlaying) return;
    const dt = clampDelta(rawDelta);
    const isActive = store.activeVehicleId === spec.id;
    crashCooldownRef.current = Math.max(0, crashCooldownRef.current - dt);

    if (isActive && !store.isPaused && !store.isMapOpen && !store.introPlaying && !store.activeInteriorId) {
      const stats = VEHICLE_STATS[spec.vehicleClass];
      const keys = keysRef.current;

      let throttle = 0;
      let steerInput = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) throttle += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) throttle -= 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) steerInput += 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) steerInput -= 1;

      if (Math.abs(store.touchMove[1]) > 0.1) throttle -= store.touchMove[1];
      if (Math.abs(store.touchMove[0]) > 0.1) steerInput -= store.touchMove[0];

      const handbrake = keys.has('Space') || store.touchBrake;
      const nitroHeld = (keys.has('ShiftLeft') || keys.has('ShiftRight') || store.touchSprint) && throttle > 0 && !handbrake;
      const turboUnlocked = store.collectedTokens.length >= 8;
      const topSpeedLimit = nitroHeld ? stats.maxSpeed * (turboUnlocked ? 1.32 : 1.15) : stats.maxSpeed;
      const boostAccel = nitroHeld ? (turboUnlocked ? 1.48 : 1.24) : 1.0;
      let speed = speedRef.current;

      if (handbrake) {
        const brakeDrag = Math.exp((spec.vehicleClass === 'drift' ? -1.4 : -3.8) * dt);
        speed *= brakeDrag;
      } else if (throttle > 0) {
        const powerFactor = 1.0 - 0.35 * Math.pow(Math.max(0, speed) / topSpeedLimit, 2);
        const drag = speed < 0 ? 34 : stats.accel * boostAccel * powerFactor;
        speed = Math.min(topSpeedLimit, speed + throttle * drag * dt);
      } else if (throttle < 0) {
        const brakeForce = speed > 0 ? 32 : stats.accel * 0.7;
        speed = Math.max(-stats.reverseMax, speed + throttle * brakeForce * dt);
      } else {
        speed *= Math.exp(-1.1 * dt);
        if (Math.abs(speed) < 0.08) speed = 0;
      }
      animRef.current.nitroActive = spec.vehicleClass !== 'bicycle' && nitroHeld && speed > 6;

      const steerRate = 1 - Math.exp(-8.5 * dt);
      steerSmoothRef.current += (steerInput - steerSmoothRef.current) * steerRate;

      const absSpd = Math.abs(speed);
      const lowSpeedGrip = Math.min(1, absSpd / 5.2);
      const highSpeedDamp = 1 - 0.38 * Math.min(1, absSpd / stats.maxSpeed);
      const directionSign = speed >= -0.1 ? 1 : -1;
      const isDriftCar = spec.vehicleClass === 'drift';
      const isDrifting =
        (isDriftCar && absSpd > 10 && Math.abs(steerSmoothRef.current) > 0.22) ||
        (handbrake && absSpd > 7 && Math.abs(steerSmoothRef.current) > 0.22);
      const driftMult = isDrifting ? (isDriftCar ? 1.44 : 1.32) : 1.0;

      animRef.current.steerAngle = steerSmoothRef.current * 0.42;
      yawRef.current +=
        steerSmoothRef.current * stats.turnRate * lowSpeedGrip * highSpeedDamp * directionSign * driftMult * dt;

      const gripBlend = isDrifting ? (isDriftCar ? 2.6 : 4.2) : 14.0;
      let slipDiff = yawRef.current - velYawRef.current;
      while (slipDiff > Math.PI) slipDiff -= Math.PI * 2;
      while (slipDiff < -Math.PI) slipDiff += Math.PI * 2;
      const maxSlip = isDriftCar ? 0.64 : 0.46;
      if (Math.abs(slipDiff) > maxSlip) {
        velYawRef.current = yawRef.current - Math.sign(slipDiff) * maxSlip;
      } else {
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

      const radius =
        spec.vehicleClass === 'bus' || spec.vehicleClass === 'truck'
          ? 2.45
          : spec.vehicleClass === 'bicycle'
            ? 0.95
            : 1.75;
      let [rx, rz, collided] = resolveWorldMovement(rawX, rawZ, radius, posRef.current.y);

      for (const otherId in store.vehicles) {
        const other = store.vehicles[otherId];
        if (other.id === spec.id) continue;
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

      for (let tIdx = 0; tIdx < liveTrafficPoses.length; tIdx++) {
        const tr = liveTrafficPoses[tIdx];
        if (!tr.active) continue;
        if (Math.abs(tr.y - posRef.current.y) > 3.5) continue;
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
        }
      }

      if (Math.abs(speed) > 3 && crashCooldownRef.current <= 0) {
        const hits = launchPedestriansHitBy(rx, rz, radius, fx, fz, speed);
        if (hits > 0) {
          audioEngine.playCrash(Math.min(1, 0.45 + hits * 0.2));
          crashCooldownRef.current = 0.35;
          speed *= 0.82;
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
      const targetRoll =
        spec.vehicleClass === 'motorcycle' || spec.vehicleClass === 'bicycle'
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

      syncTimerRef.current += dt;
      if (syncTimerRef.current > 0.08) {
        syncTimerRef.current = 0;
        store.updateVehiclePose(spec.id, [rx, ry, rz], yawRef.current, speed, animRef.current.steerAngle);
      }
    } else {
      animRef.current.braking = false;
      if (smokeGroupRef.current) smokeGroupRef.current.visible = false;
    }

    if (groupRef.current) {
      groupRef.current.position.copy(posRef.current);
      groupRef.current.rotation.y = yawRef.current;
    }
  });

  const isNightOrWet = useGameStore((s) => s.timeOfDay >= 17.8 || s.timeOfDay <= 6.2 || s.weather !== 'clear');
  const headlightsActive = spec.occupied && (spec.headlights || isNightOrWet);

  return (
    <group ref={groupRef}>
      <VehicleBodyMesh
        vehicleClass={spec.vehicleClass}
        color={spec.color}
        headlightsOn={headlightsActive}
        simplified={simplified}
        animRef={animRef}
      />
      <group ref={smokeGroupRef} visible={false} position={[0, 0.28, -1.75]}>
        {[-0.82, 0.82].map((sx, idx) => (
          <mesh key={idx} position={[sx, 0, -0.35]}>
            <sphereGeometry args={[0.42, 8, 8]} />
            <meshBasicMaterial color="#e2e8f0" transparent opacity={0.42} />
          </mesh>
        ))}
      </group>
      {headlightsActive && (
        <spotLight
          position={[0, 1.1, 2.2]}
          angle={0.55}
          penumbra={0.65}
          distance={44}
          intensity={3.2}
          color="#fff4d6"
        />
      )}
    </group>
  );
}

export function VehicleController() {
  const vehicles = useGameStore((s) => s.vehicles);
  const introPlaying = useGameStore((s) => s.introPlaying);
  return (
    <group>
      {Object.values(vehicles).map((v) => (
        <DrivableVehicleEntity key={v.id} spec={v} simplified={introPlaying} />
      ))}
    </group>
  );
}
