import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore, type WeatherType } from '../store/useGameStore';
import { detectSoftwareGl } from '../utils/glCaps';
import { liveAtmosphere } from './AtmosphereSystem';

export function getVolumetricIntensity(
    nightFactor: number,
    warmthFactor: number,
    weather: WeatherType,
): number {
    const hazeBoost = weather === 'fog' ? 1.45 : weather === 'storm' || weather === 'heavy-rain' ? 0.72 : weather === 'rain' ? 0.85 : 1.0;
    const base = nightFactor > 0.65
        ? (weather === 'fog' ? 0.055 : 0.02)
        : 0.045 + warmthFactor * 0.095;
    return Math.max(0, Math.min(0.18, base * hazeBoost));
}

function createShaftTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const w = 128;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const gradX = ctx.createLinearGradient(0, 0, w, 0);
    gradX.addColorStop(0.0, 'rgba(255,255,255,0)');
    gradX.addColorStop(0.32, 'rgba(255,255,255,0.42)');
    gradX.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    gradX.addColorStop(0.68, 'rgba(255,255,255,0.42)');
    gradX.addColorStop(1.0, 'rgba(255,255,255,0)');

    ctx.fillStyle = gradX;
    ctx.fillRect(0, 0, w, h);

    // Soft vertical falloff from upper source toward the ground.
    ctx.globalCompositeOperation = 'destination-in';
    const gradY = ctx.createLinearGradient(0, 0, 0, h);
    gradY.addColorStop(0.0, 'rgba(255,255,255,0)');
    gradY.addColorStop(0.22, 'rgba(255,255,255,0.9)');
    gradY.addColorStop(0.75, 'rgba(255,255,255,0.35)');
    gradY.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradY;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

const SHAFT_OFFSETS: readonly [number, number, number, number][] = [
    [-26, 26, -18, 1.0],
    [-8, 32, -24, 1.15],
    [14, 28, -16, 0.95],
    [32, 24, -22, 1.05],
    [0, 30, 10, 0.85],
];

const UP = new THREE.Vector3(0, 1, 0);
const QUAT_SCRATCH = new THREE.Quaternion();
const DIR_SCRATCH = new THREE.Vector3();

/**
 * Lightweight volumetric sun/moon shafts (crepuscular rays) using soft additive
 * billboarded planes aligned to `liveAtmosphere.sunDir`. Zero extra render passes.
 */
export function VolumetricSunShafts() {
    const quality = useGameStore((s) => s.quality);
    const weather = useGameStore((s) => s.weather);
    const isSoftGl = detectSoftwareGl();
    const groupRef = useRef<THREE.Group>(null);
    const matRef = useRef<THREE.MeshBasicMaterial>(null);
    const texture = useMemo(() => createShaftTexture(), []);

    useEffect(() => () => texture?.dispose(), [texture]);

    useFrame(() => {
        if (!groupRef.current || !matRef.current || !texture) return;
        const st = useGameStore.getState();
        if (st.activeInteriorId || st.introPlaying || st.quality === 'LOW' || isSoftGl) {
            groupRef.current.visible = false;
            return;
        }
        const h = ((st.timeOfDay % 24) + 24) % 24;
        const warmth = h >= 5 && h <= 8.5 ? 1 - Math.abs(h - 6.6) / 2.0 : h >= 16.2 && h <= 19.3 ? 1 - Math.abs(h - 17.8) / 1.8 : 0.08;
        const intensity = getVolumetricIntensity(liveAtmosphere.nightFactor, Math.max(0, warmth), weather);
        groupRef.current.visible = intensity > 0.012;
        if (!groupRef.current.visible) return;

        matRef.current.opacity = intensity;
        matRef.current.color.copy(liveAtmosphere.sunColor);

        DIR_SCRATCH.copy(liveAtmosphere.sunDir).normalize();
        QUAT_SCRATCH.setFromUnitVectors(UP, DIR_SCRATCH);
        groupRef.current.quaternion.copy(QUAT_SCRATCH);
        groupRef.current.position.set(st.playerPos[0], st.playerPos[1], st.playerPos[2]);
    });

    if (quality === 'LOW' || isSoftGl || !texture) return null;

    return (
        <group ref={groupRef} name="freecity.volumetric-sun-shafts" visible={false}>
            {SHAFT_OFFSETS.map(([x, y, z, scale], i) => (
                <mesh key={i} position={[x, y, z]} renderOrder={4}>
                    <planeGeometry args={[18 * scale, 92 * scale]} />
                    <meshBasicMaterial
                        ref={i === 0 ? matRef : undefined}
                        map={texture}
                        color="#ffe3a8"
                        transparent
                        opacity={0.08}
                        depthWrite={false}
                        blending={THREE.AdditiveBlending}
                        side={THREE.DoubleSide}
                    />
                </mesh>
            ))}
        </group>
    );
}
