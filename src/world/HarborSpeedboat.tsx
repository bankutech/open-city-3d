import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WATER_START_Z } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { liveBoatPose } from '../vehicles/liveMotion';
import { clampDelta } from '../utils/frameDelta';
const PIERS_X = [100, 180, 260];
export function clampHarborWaterPos(nx: number, nz: number): [
    number,
    number
] {
    let x = Math.max(-620, Math.min(620, nx));
    let z = Math.max(WATER_START_Z + 9, Math.min(1220, nz));
    if (z < 660) {
        for (const px of PIERS_X) {
            if (Math.abs(x - px) < 7.5 && z < 658) {
                if (Math.abs(x - px) >= Math.abs(658 - z)) {
                    x = x >= px ? px + 7.5 : px - 7.5;
                }
                else {
                    z = 658;
                }
            }
        }
    }
    const dxBay = x + 300;
    const dzBay = z - 820;
    const dBay = Math.hypot(dxBay, dzBay);
    if (dBay < 112) {
        if (dBay > 0.001) {
            x = -300 + (dxBay / dBay) * 112;
            z = 820 + (dzBay / dBay) * 112;
        }
        else {
            x = -300;
            z = 820 - 112;
        }
    }
    if (z > 895 && Math.abs(x + 300) < 22) {
        x = x >= -300 ? -278 : -322;
    }
    for (const [sx, sz, sr] of [
        [640, 965, 42],
        [-535, 990, 38],
    ] as const) {
        const dx = x - sx;
        const dz = z - sz;
        const dist = Math.hypot(dx, dz);
        if (dist < sr) {
            if (dist > 0.001) {
                x = sx + (dx / dist) * sr;
                z = sz + (dz / dist) * sr;
            }
            else {
                x = sx;
                z = sz - sr;
            }
        }
    }
    return [x, z];
}
export function HarborSpeedboat() {
    const boatRef = useRef<THREE.Group>(null);
    const wakeRef = useRef<THREE.Mesh>(null);
    const ringRef = useRef<THREE.Mesh>(null);
    const keysRef = useRef<Set<string>>(new Set());
    useEffect(() => {
        const onDown = (e: KeyboardEvent) => keysRef.current.add(e.code);
        const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
        const onBlur = () => keysRef.current.clear();
        window.addEventListener('keydown', onDown);
        window.addEventListener('keyup', onUp);
        window.addEventListener('blur', onBlur);
        return () => {
            window.removeEventListener('keydown', onDown);
            window.removeEventListener('keyup', onUp);
            window.removeEventListener('blur', onBlur);
        };
    }, []);
    useFrame((state, rawDelta) => {
        const dt = clampDelta(rawDelta);
        const store = useGameStore.getState();
        const bob = Math.sin(state.clock.elapsedTime * 2.1) * 0.08;
        if (store.boatingActive && !store.isPaused && !store.isMapOpen) {
            const keys = keysRef.current;
            let throttle = 0;
            let steer = 0;
            if (keys.has('KeyW') || keys.has('ArrowUp'))
                throttle += 1;
            if (keys.has('KeyS') || keys.has('ArrowDown'))
                throttle -= 0.7;
            if (keys.has('KeyA') || keys.has('ArrowLeft'))
                steer += 1;
            if (keys.has('KeyD') || keys.has('ArrowRight'))
                steer -= 1;
            throttle -= store.touchMove[1];
            steer -= store.touchMove[0];
            const boosting = keys.has('ShiftLeft') || keys.has('ShiftRight') || store.touchSprint;
            const topSpeed = boosting ? 36 : 24;
            const targetSpd = throttle * topSpeed;
            liveBoatPose.speed += (targetSpd - liveBoatPose.speed) * Math.min(1, dt * 2.8);
            const turnStrength = Math.min(1, Math.abs(liveBoatPose.speed) / 6 + 0.35);
            liveBoatPose.yaw += steer * 1.45 * turnStrength * dt;
            const fx = Math.sin(liveBoatPose.yaw);
            const fz = Math.cos(liveBoatPose.yaw);
            const [nx, nz] = clampHarborWaterPos(liveBoatPose.x + fx * liveBoatPose.speed * dt, liveBoatPose.z + fz * liveBoatPose.speed * dt);
            liveBoatPose.x = nx;
            liveBoatPose.z = nz;
        }
        else {
            liveBoatPose.speed *= Math.max(0, 1 - dt * 2.4);
        }
        if (boatRef.current) {
            boatRef.current.position.set(liveBoatPose.x, 0.28 + bob, liveBoatPose.z);
            boatRef.current.rotation.y = liveBoatPose.yaw;
            boatRef.current.rotation.x = -Math.min(0.12, Math.max(-0.06, liveBoatPose.speed * 0.004));
        }
        if (wakeRef.current) {
            const speedRatio = Math.min(1, Math.abs(liveBoatPose.speed) / 22);
            wakeRef.current.visible = speedRatio > 0.08;
            wakeRef.current.scale.set(0.8 + speedRatio * 0.9, 1, 0.6 + speedRatio * 1.6);
            const m = wakeRef.current.material as THREE.MeshBasicMaterial;
            m.opacity = 0.2 + speedRatio * 0.45;
        }
        if (ringRef.current) {
            ringRef.current.visible = !store.boatingActive && !store.introPlaying;
        }
    });
    return (<group>
      
      <mesh ref={ringRef} position={[180, 0.72, 650]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.6, 2.0, 28]}/>
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.85} side={THREE.DoubleSide}/>
      </mesh>

      
      <group ref={boatRef} position={[180, 0.28, 666]} rotation={[0, Math.PI, 0]}>
        
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[3.4, 1.15, 9.6]}/>
          <meshStandardMaterial color="#f8fafc" roughness={0.25} metalness={0.18}/>
        </mesh>
        
        <mesh position={[0, 0.45, 6.2]} rotation={[Math.PI / 2, 0, Math.PI / 4]} scale={[1, 0.42, 1]} castShadow>
          <coneGeometry args={[2.35, 3.2, 4]}/>
          <meshStandardMaterial color="#f8fafc" roughness={0.25} metalness={0.18}/>
        </mesh>
        
        <mesh position={[0, 0.78, 0]}>
          <boxGeometry args={[3.48, 0.22, 9.4]}/>
          <meshStandardMaterial color="#06b6d4" emissive="#22d3ee" emissiveIntensity={0.35} roughness={0.3}/>
        </mesh>
        
        <mesh position={[0, 1.35, 0.5]} castShadow>
          <boxGeometry args={[2.5, 0.85, 3.8]}/>
          <meshPhysicalMaterial color="#0f172a" roughness={0.1} metalness={0.35} clearcoat={0.8}/>
        </mesh>
        <mesh position={[0, 1.05, -2.5]}>
          <boxGeometry args={[2.7, 0.25, 3.2]}/>
          <meshStandardMaterial color="#9c7248" roughness={0.75}/>
        </mesh>
        
        {[-0.65, 0.65].map((ox) => (<mesh key={ox} position={[ox, 0.55, -4.95]}>
            <boxGeometry args={[0.55, 0.9, 0.65]}/>
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.35}/>
          </mesh>))}
        
        <mesh ref={wakeRef} position={[0, 0.08, -7.2]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <coneGeometry args={[2.1, 6.5, 16, 1, true]}/>
          <meshBasicMaterial color="#e0f2fe" transparent opacity={0.45} depthWrite={false} side={THREE.DoubleSide}/>
        </mesh>
      </group>
    </group>);
}
