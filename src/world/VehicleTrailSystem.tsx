import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { detectSoftwareGl } from '../utils/glCaps';
import { liveActiveVehicle } from '../vehicles/liveMotion';

const TRAIL_CAPACITY = 48;

interface TrailParticle {
    active: boolean;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    age: number;
    life: number;
    size: number;
}

/**
 * Motion-driven vehicle exhaust & wet-tire-spray particle trail using a pooled
 * ring buffer. Emits only when the active vehicle is actually moving, drifting,
 * or driving on wet asphalt — zero fake static planes.
 */
export function VehicleTrailSystem() {
    const quality = useGameStore((s) => s.quality);
    const isSoftGl = detectSoftwareGl();
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const matRef = useRef<THREE.MeshBasicMaterial>(null);
    const cursorRef = useRef(0);
    const emitAccRef = useRef(0);

    const pool = useMemo<TrailParticle[]>(() => {
        return Array.from({ length: TRAIL_CAPACITY }, () => ({
            active: false,
            x: 0,
            y: -100,
            z: 0,
            vx: 0,
            vy: 0,
            vz: 0,
            age: 1,
            life: 0.7,
            size: 0.3,
        }));
    }, []);

    const dummy = useMemo(() => new THREE.Object3D(), []);
    const zeroMat = useMemo(() => new THREE.Matrix4().makeScale(0, 0, 0), []);

    useEffect(() => {
        if (!meshRef.current) return;
        for (let i = 0; i < TRAIL_CAPACITY; i++) {
            meshRef.current.setMatrixAt(i, zeroMat);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    }, [zeroMat]);

    useFrame((state, rawDelta) => {
        if (!meshRef.current || !matRef.current) return;
        const st = useGameStore.getState();
        if (st.activeInteriorId || st.quality === 'LOW' || isSoftGl) {
            meshRef.current.visible = false;
            return;
        }
        meshRef.current.visible = true;
        const dt = clampDelta(rawDelta);

        const veh = liveActiveVehicle;
        const speedAbs = Math.abs(veh.speed);
        const wetSpray = st.wetness > 0.35;
        const shouldEmit = Boolean(veh.activeId) && speedAbs > 3.5;

        if (shouldEmit) {
            emitAccRef.current += dt * (veh.drifting ? 34 : wetSpray ? 28 : 16);
            const sinY = Math.sin(veh.yaw);
            const cosY = Math.cos(veh.yaw);
            while (emitAccRef.current >= 1) {
                emitAccRef.current -= 1;
                for (const side of [-0.72, 0.72]) {
                    const p = pool[cursorRef.current % TRAIL_CAPACITY];
                    cursorRef.current = (cursorRef.current + 1) % TRAIL_CAPACITY;
                    p.active = true;
                    p.age = 0;
                    p.life = veh.drifting ? 0.85 : wetSpray ? 0.65 : 0.45;
                    p.size = veh.drifting ? 0.55 : wetSpray ? 0.4 : 0.24;
                    // Rear axle positions behind the vehicle center.
                    const rear = -1.9;
                    p.x = veh.position.x + sinY * rear + cosY * side;
                    p.y = veh.position.y + 0.26;
                    p.z = veh.position.z + cosY * rear - sinY * side;
                    p.vx = -sinY * (1.2 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.6;
                    p.vy = 0.55 + Math.random() * 0.6;
                    p.vz = -cosY * (1.2 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.6;
                }
            }
        }
        else {
            emitAccRef.current = 0;
        }

        matRef.current.color.set(wetSpray ? '#d8e9fa' : veh.drifting ? '#e2e8f0' : '#b8c0cc');
        matRef.current.opacity = wetSpray ? 0.28 : veh.drifting ? 0.34 : 0.22;

        const camQuat = state.camera.quaternion;
        let anyActive = false;
        for (let i = 0; i < TRAIL_CAPACITY; i++) {
            const p = pool[i];
            if (!p.active) {
                meshRef.current.setMatrixAt(i, zeroMat);
                continue;
            }
            p.age += dt;
            if (p.age >= p.life) {
                p.active = false;
                meshRef.current.setMatrixAt(i, zeroMat);
                continue;
            }
            anyActive = true;
            const frac = p.age / p.life;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            const scale = p.size * (0.65 + frac * 1.65) * (1 - frac * 0.75);
            dummy.position.set(p.x, p.y, p.z);
            dummy.quaternion.copy(camQuat);
            dummy.scale.setScalar(Math.max(0.01, scale));
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(i, dummy.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
        meshRef.current.visible = anyActive || shouldEmit;
    });

    if (quality === 'LOW' || isSoftGl) return null;

    return (
        <instancedMesh
            ref={meshRef}
            name="freecity.vehicle-trails"
            args={[undefined, undefined, TRAIL_CAPACITY]}
            frustumCulled={false}
            renderOrder={4}
        >
            <circleGeometry args={[1, 10]} />
            <meshBasicMaterial ref={matRef} color="#d8e9fa" transparent opacity={0.26} depthWrite={false} />
        </instancedMesh>
    );
}
