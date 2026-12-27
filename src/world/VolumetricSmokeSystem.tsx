import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { detectSoftwareGl } from '../utils/glCaps';
import { liveAtmosphere } from './AtmosphereSystem';

interface SmokeEmitter {
    x: number;
    y: number;
    z: number;
    scale: number;
}

/** Real industrial coordinates from cityPlacesData.ts. */
const INDUSTRIAL_EMITTERS: readonly SmokeEmitter[] = [
    { x: 0, y: 16.5, z: -360, scale: 1.0 },
    { x: 240, y: 19.0, z: -360, scale: 1.25 },
    { x: 480, y: 14.5, z: -240, scale: 0.9 },
];

const PUFFS_PER_EMITTER = 10;
const TOTAL_PUFFS = INDUSTRIAL_EMITTERS.length * PUFFS_PER_EMITTER;

function createSmokeTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, size, size);
    const blobs = [
        [64, 64, 48, 0.36],
        [46, 56, 32, 0.28],
        [82, 58, 30, 0.26],
        [58, 44, 28, 0.22],
        [70, 80, 28, 0.2],
    ];
    for (const [cx, cy, r, a] of blobs) {
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
        g.addColorStop(0, `rgba(235, 240, 248, ${a})`);
        g.addColorStop(0.55, `rgba(210, 218, 228, ${a * 0.45})`);
        g.addColorStop(1, 'rgba(200, 208, 220, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

/**
 * Wind-driven, rising, rotating, dissipating volumetric smoke plumes anchored
 * to the real industrial sites in the north/east district.
 */
export function VolumetricSmokeSystem() {
    const quality = useGameStore((s) => s.quality);
    const isSoftGl = detectSoftwareGl();
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const matRef = useRef<THREE.MeshBasicMaterial>(null);
    const texture = useMemo(() => createSmokeTexture(), []);

    const puffs = useMemo(() => {
        return Array.from({ length: TOTAL_PUFFS }, (_, i) => {
            const emitter = INDUSTRIAL_EMITTERS[Math.floor(i / PUFFS_PER_EMITTER)];
            const idx = i % PUFFS_PER_EMITTER;
            return {
                emitter,
                age: idx / PUFFS_PER_EMITTER,
                speed: 0.08 + (idx % 3) * 0.018,
                spin: (idx % 2 === 0 ? 1 : -1) * (0.2 + (idx % 4) * 0.05),
                sway: (idx - PUFFS_PER_EMITTER * 0.5) * 0.25,
            };
        });
    }, []);

    const dummy = useMemo(() => new THREE.Object3D(), []);
    const color = useMemo(() => new THREE.Color(), []);

    useEffect(() => () => texture?.dispose(), [texture]);

    useFrame((state, rawDelta) => {
        if (!meshRef.current || !matRef.current || !texture) return;
        const st = useGameStore.getState();
        if (st.activeInteriorId || st.quality === 'LOW' || isSoftGl) {
            meshRef.current.visible = false;
            return;
        }
        meshRef.current.visible = true;
        const dt = clampDelta(rawDelta);
        const windX = st.weather === 'storm' ? 14 : st.weather === 'rain' || st.weather === 'heavy-rain' ? 9 : 4.5;
        const camQuat = state.camera.quaternion;
        const baseShade = 0.85 - liveAtmosphere.nightFactor * 0.55;
        matRef.current.color.copy(liveAtmosphere.horizon).lerp(color.setScalar(baseShade), 0.58);

        for (let i = 0; i < puffs.length; i++) {
            const p = puffs[i];
            p.age = (p.age + dt * p.speed) % 1;
            const rise = p.age * 36 * p.emitter.scale;
            const drift = p.age * windX * (0.6 + p.age * 0.9);
            const size = (2.6 + p.age * 11.5) * p.emitter.scale;
            const fadeScale = Math.sin(p.age * Math.PI);

            dummy.position.set(
                p.emitter.x + drift + Math.sin(state.clock.elapsedTime * 0.6 + p.sway) * (1.2 + p.age * 3.0),
                p.emitter.y + rise,
                p.emitter.z + p.sway * p.age,
            );
            dummy.quaternion.copy(camQuat);
            dummy.rotateZ(state.clock.elapsedTime * p.spin + p.age * 2.2);
            dummy.scale.setScalar(size * (0.35 + fadeScale * 0.65));
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(i, dummy.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    });

    if (quality === 'LOW' || isSoftGl || !texture) return null;

    return (
        <instancedMesh
            ref={meshRef}
            name="freecity.volumetric-smoke"
            args={[undefined, undefined, TOTAL_PUFFS]}
            frustumCulled={false}
            renderOrder={5}
        >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
                ref={matRef}
                map={texture}
                transparent
                opacity={0.38}
                depthWrite={false}
            />
        </instancedMesh>
    );
}
