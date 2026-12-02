import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import { getSurfaceHeight } from '../config/cityLayout';
import { resolveWorldMovement } from '../physics/cityCollision';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { liveEmergencySirens } from './liveMotion';
import { choosePursuitHeading } from './policeSteering';
import { VehicleBodyMesh, type VehicleLiveAnim } from './VehicleModels';
interface CruiserState {
    x: number;
    z: number;
    yaw: number;
    speed: number;
}
interface OfficerState {
    x: number;
    z: number;
    yaw: number;
    stride: number;
}
function PoliceOfficerMesh({ groupRef, legLRef, legRRef, armLRef, armRRef, }: {
    groupRef: (el: THREE.Group | null) => void;
    legLRef: (el: THREE.Mesh | null) => void;
    legRRef: (el: THREE.Mesh | null) => void;
    armLRef: (el: THREE.Mesh | null) => void;
    armRRef: (el: THREE.Mesh | null) => void;
}) {
    return (<group ref={groupRef}>
      <mesh ref={legLRef} position={[-0.14, 0.42, 0]} castShadow>
        <boxGeometry args={[0.18, 0.84, 0.2]}/>
        <meshStandardMaterial color="#0f172a" roughness={0.75}/>
      </mesh>
      <mesh ref={legRRef} position={[0.14, 0.42, 0]} castShadow>
        <boxGeometry args={[0.18, 0.84, 0.2]}/>
        <meshStandardMaterial color="#0f172a" roughness={0.75}/>
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[0.52, 0.66, 0.3]}/>
        <meshStandardMaterial color="#1e3a8a" roughness={0.62}/>
      </mesh>
      <mesh position={[0.14, 1.24, 0.16]}>
        <boxGeometry args={[0.1, 0.12, 0.03]}/>
        <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.25}/>
      </mesh>
      <mesh ref={armLRef} position={[-0.36, 1.12, 0]} castShadow>
        <boxGeometry args={[0.15, 0.58, 0.16]}/>
        <meshStandardMaterial color="#1e3a8a" roughness={0.65}/>
      </mesh>
      <mesh ref={armRRef} position={[0.36, 1.12, 0]} castShadow>
        <boxGeometry args={[0.15, 0.58, 0.16]}/>
        <meshStandardMaterial color="#1e3a8a" roughness={0.65}/>
      </mesh>
      <mesh position={[0, 1.66, 0]} castShadow>
        <boxGeometry args={[0.3, 0.32, 0.3]}/>
        <meshStandardMaterial color="#f1c27d" roughness={0.7}/>
      </mesh>
      <mesh position={[0, 1.86, 0.04]} castShadow>
        <boxGeometry args={[0.34, 0.12, 0.38]}/>
        <meshStandardMaterial color="#0f172a" roughness={0.5}/>
      </mesh>
    </group>);
}
export function PolicePursuitSystem() {
    const policePursuitActive = useGameStore((s) => s.policePursuitActive);
    const cruiserRefs = useRef<(THREE.Group | null)[]>([]);
    const officerRefs = useRef<(THREE.Group | null)[]>([]);
    const legLRefs = useRef<(THREE.Mesh | null)[]>([]);
    const legRRefs = useRef<(THREE.Mesh | null)[]>([]);
    const armLRefs = useRef<(THREE.Mesh | null)[]>([]);
    const armRRefs = useRef<(THREE.Mesh | null)[]>([]);
    const cruisers = useRef<CruiserState[]>([]);
    const officers = useRef<OfficerState[]>([]);
    const cruiserAnims = useRef<VehicleLiveAnim[]>([
        { steerAngle: 0, wheelSpin: 0, rollAngle: 0, pitchAngle: 0, braking: false },
        { steerAngle: 0, wheelSpin: 0, rollAngle: 0, pitchAngle: 0, braking: false },
    ]);
    const arrestChargeRef = useRef(0);
    const sirenTimerRef = useRef(0);
    const resistEscalatedRef = useRef(false);
    useEffect(() => {
        if (!policePursuitActive) {
            arrestChargeRef.current = 0;
            resistEscalatedRef.current = false;
            liveEmergencySirens.length = 0;
            return;
        }
        const { playerPos } = useGameStore.getState();
        const [px, , pz] = playerPos;
        const cSpawns: [
            number,
            number
        ][] = [
            [px + 42, pz - 24],
            [px - 44, pz + 32],
        ];
        cruisers.current = cSpawns.map(([sx, sz]) => {
            const [rx, rz] = resolveWorldMovement(sx, sz, 1.9, playerPos[1]);
            return { x: rx, z: rz, yaw: Math.atan2(px - rx, pz - rz), speed: 0 };
        });
        const oSpawns: [
            number,
            number
        ][] = [
            [px + 22, pz + 16],
            [px - 24, pz - 18],
            [px + 6, pz - 28],
        ];
        officers.current = oSpawns.map(([sx, sz]) => {
            const [rx, rz] = resolveWorldMovement(sx, sz, 0.5, playerPos[1]);
            return { x: rx, z: rz, yaw: Math.atan2(px - rx, pz - rz), stride: 0 };
        });
        arrestChargeRef.current = 0;
        sirenTimerRef.current = 0;
        resistEscalatedRef.current = false;
        audioEngine.playSirenPulse();
        return () => {
            liveEmergencySirens.length = 0;
        };
    }, [policePursuitActive]);
    useFrame((_, rawDelta) => {
        const store = useGameStore.getState();
        if (!store.policePursuitActive || store.isPaused || store.isMapOpen || store.activeInteriorId)
            return;
        const dt = clampDelta(rawDelta);
        const [px, py, pz] = store.playerPos;
        const playerSpeed = store.activeVehicleId ? store.vehicleSpeedKmh / 3.6 : store.playerSpeed;
        const wanted = Math.max(1, store.wantedLevel);
        const cruiserMaxSpeed = wanted >= 3 ? 30 : 24;
        const officerMaxSpeed = wanted >= 3 ? 8.3 : 7.4;
        sirenTimerRef.current += dt;
        if (sirenTimerRef.current >= 3.0) {
            sirenTimerRef.current = 0;
            audioEngine.playSirenPulse();
        }
        let nearestDist = Infinity;
        liveEmergencySirens.length = 0;
        cruisers.current.forEach((c, i) => {
            const dx = px - c.x;
            const dz = pz - c.z;
            const dist = Math.hypot(dx, dz);
            nearestDist = Math.min(nearestDist, dist);
            const cy = getSurfaceHeight(c.x, c.z, py);
            const targetYaw = choosePursuitHeading(c.x, c.z, px, pz, cy, c.yaw, (nx, nz, probeY) => resolveWorldMovement(nx, nz, 1.85, probeY)[2]);
            let yawDiff = targetYaw - c.yaw;
            while (yawDiff > Math.PI)
                yawDiff -= Math.PI * 2;
            while (yawDiff < -Math.PI)
                yawDiff += Math.PI * 2;
            c.yaw += yawDiff * Math.min(1, dt * 5.2);
            const desiredSpeed = dist > 9.5 ? cruiserMaxSpeed : dist > 5.0 ? cruiserMaxSpeed * 0.45 : 0;
            c.speed += (desiredSpeed - c.speed) * Math.min(1, dt * 4.2);
            const step = c.speed * dt;
            const [rx, rz, blocked] = resolveWorldMovement(c.x + Math.sin(c.yaw) * step, c.z + Math.cos(c.yaw) * step, 1.75, cy);
            if (blocked && dist > 12) {
                c.yaw += (i % 2 === 0 ? 1 : -1) * 1.15 * dt * 4;
            }
            c.x = rx;
            c.z = rz;
            const ny = getSurfaceHeight(rx, rz, cy);
            liveEmergencySirens.push({ x: rx, y: ny, z: rz });
            const anim = cruiserAnims.current[i];
            if (anim) {
                anim.steerAngle = Math.max(-0.4, Math.min(0.4, yawDiff * 0.5));
                anim.wheelSpin += c.speed * dt * 2.4;
                anim.braking = desiredSpeed === 0;
            }
            const g = cruiserRefs.current[i];
            if (g) {
                g.position.set(rx, ny, rz);
                g.rotation.y = c.yaw;
            }
        });
        officers.current.forEach((o, i) => {
            const dx = px - o.x;
            const dz = pz - o.z;
            const dist = Math.hypot(dx, dz);
            nearestDist = Math.min(nearestDist, dist);
            if (dist > 44 && cruisers.current[i % cruisers.current.length]) {
                const home = cruisers.current[i % cruisers.current.length];
                o.x = home.x + (i === 0 ? -2.2 : 2.2);
                o.z = home.z - 1.5;
            }
            else {
                const targetYaw = Math.atan2(dx, dz);
                o.yaw = targetYaw;
                const speed = dist > 1.8 ? officerMaxSpeed : 0;
                const [rx, rz] = resolveWorldMovement(o.x + Math.sin(o.yaw) * speed * dt, o.z + Math.cos(o.yaw) * speed * dt, 0.45, py);
                o.x = rx;
                o.z = rz;
                o.stride += speed * dt * 2.6;
            }
            const oy = getSurfaceHeight(o.x, o.z, py);
            const og = officerRefs.current[i];
            if (og) {
                og.position.set(o.x, oy, o.z);
                og.rotation.y = o.yaw;
            }
            const swing = Math.sin(o.stride) * 0.52;
            if (legLRefs.current[i])
                legLRefs.current[i]!.rotation.x = swing;
            if (legRRefs.current[i])
                legRRefs.current[i]!.rotation.x = -swing;
            if (armLRefs.current[i])
                armLRefs.current[i]!.rotation.x = -swing * 0.7;
            if (armRRefs.current[i])
                armRRefs.current[i]!.rotation.x = swing * 0.7;
        });
        if (!resistEscalatedRef.current && nearestDist < 36 && playerSpeed > 8.5) {
            resistEscalatedRef.current = true;
            store.escalateWanted();
        }
        const canArrest = nearestDist <= 3.3 &&
            ((!store.activeVehicleId && playerSpeed < 4.5) || (Boolean(store.activeVehicleId) && playerSpeed < 2.2));
        if (canArrest) {
            arrestChargeRef.current += dt;
            if (arrestChargeRef.current >= 0.35 && store.pursuitAlert !== 'POLICE ARRESTING — ESCAPE OR HOLD STILL!') {
                store.setPursuitAlert('POLICE ARRESTING — ESCAPE OR HOLD STILL!');
            }
            if (arrestChargeRef.current >= 1.2) {
                arrestChargeRef.current = 0;
                store.arrestPlayer();
                return;
            }
        }
        else {
            arrestChargeRef.current = Math.max(0, arrestChargeRef.current - dt * 0.8);
        }
        if (nearestDist > 135) {
            store.tickWantedEvade(dt);
        }
        else if (store.pursuitAlert && !canArrest && store.evadeSecondsRemaining < 17.5) {
            store.setPursuitAlert('SUSPECT LOCATED · UNITS PURSUING!');
        }
    });
    if (!policePursuitActive)
        return null;
    return (<group>
      {[0, 1].map((idx) => (<group key={`pursuit-cruiser-${idx}`} ref={(el) => {
                cruiserRefs.current[idx] = el;
            }}>
          <VehicleBodyMesh vehicleClass="police" color="#111827" headlightsOn simplified={false} animRef={{ current: cruiserAnims.current[idx] }}/>
        </group>))}
      {[0, 1, 2].map((idx) => (<PoliceOfficerMesh key={`pursuit-officer-${idx}`} groupRef={(el) => {
                officerRefs.current[idx] = el;
            }} legLRef={(el) => {
                legLRefs.current[idx] = el;
            }} legRRef={(el) => {
                legRRefs.current[idx] = el;
            }} armLRef={(el) => {
                armLRefs.current[idx] = el;
            }} armRRef={(el) => {
                armRRefs.current[idx] = el;
            }}/>))}
    </group>);
}
