import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROAD_COORDS, ROAD_WIDTH, SIDEWALK_HEIGHT } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import type { GraphicsQuality } from '../store/slices/types';
import { liveAtmosphere } from './AtmosphereSystem';
import { getSurfaceDetail } from './pbrDetail';
import { getRenderingProfile } from '../rendering/renderingConfig';
import { applyVegetationShader } from '../rendering/vegetationShader';

export interface ScatterInstance {
    x: number;
    y: number;
    z: number;
    rotY: number;
    sx: number;
    sy: number;
    sz: number;
    color: string;
}

export interface ProceduralScatterLayout {
    bollards: ScatterInstance[];
    planters: ScatterInstance[];
    foliage: ScatterInstance[];
    benches: ScatterInstance[];
}

function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function getScatterCountForQuality(total: number, quality: GraphicsQuality): number {
    if (total <= 0) return 0;
    switch (quality) {
        case 'LOW':
            return Math.max(1, Math.floor(total * 0.35));
        case 'MEDIUM':
            return Math.max(1, Math.floor(total * 0.65));
        case 'HIGH':
        case 'ULTRA':
        default:
            return total;
    }
}

const PLANTER_COLORS = ['#94a0ad', '#8893a0', '#a3acb7', '#7f8996'] as const;
const FOLIAGE_COLORS = ['#2f6b3a', '#3c7a44', '#4d8242', '#285c37', '#567a3e'] as const;
const BENCH_COLORS = ['#6e462c', '#7c5033', '#5c3b27', '#84573b'] as const;
const BOLLARD_COLORS = ['#27303d', '#1f2937', '#334155'] as const;

const INTERSECTION_CLEAR = 20;

/**
 * Generates deterministic, road-aligned sidewalk scatter props across the entire
 * city grid with zero intersections/road overlap.
 */
export function buildProceduralScatterLayout(seed = 20261227): ProceduralScatterLayout {
    const rand = mulberry32(seed);
    const bollards: ScatterInstance[] = [];
    const planters: ScatterInstance[] = [];
    const foliage: ScatterInstance[] = [];
    const benches: ScatterInstance[] = [];

    const ewRoads = ROAD_COORDS.filter((z) => z <= 420);
    const halfRoad = ROAD_WIDTH * 0.5;
    const bollardOffset = halfRoad + 1.15;
    const propOffset = halfRoad + 2.25;

    for (const rx of ROAD_COORDS) {
        for (let i = 0; i < ewRoads.length - 1; i++) {
            const z0 = ewRoads[i] + INTERSECTION_CLEAR;
            const z1 = ewRoads[i + 1] - INTERSECTION_CLEAR;
            if (z1 <= z0) continue;

            for (const side of [-1, 1]) {
                // Curb-side illuminated bollards at regular spacing.
                for (let z = z0 + 4; z <= z1 - 4; z += 18) {
                    if (rand() < 0.22) continue;
                    bollards.push({
                        x: rx + side * bollardOffset,
                        y: SIDEWALK_HEIGHT,
                        z,
                        rotY: 0,
                        sx: 1,
                        sy: 0.92 + rand() * 0.16,
                        sz: 1,
                        color: BOLLARD_COLORS[Math.floor(rand() * BOLLARD_COLORS.length)],
                    });
                }

                // Concrete planters with organic coastal foliage.
                for (let z = z0 + 12; z <= z1 - 12; z += 32) {
                    if (rand() < 0.3) continue;
                    const px = rx + side * propOffset;
                    const scale = 0.88 + rand() * 0.28;
                    planters.push({
                        x: px,
                        y: SIDEWALK_HEIGHT + 0.32,
                        z,
                        rotY: 0,
                        sx: scale,
                        sy: 0.9 + rand() * 0.2,
                        sz: 1.1 + rand() * 0.25,
                        color: PLANTER_COLORS[Math.floor(rand() * PLANTER_COLORS.length)],
                    });
                    foliage.push({
                        x: px,
                        y: SIDEWALK_HEIGHT + 0.96,
                        z,
                        rotY: rand() * Math.PI * 2,
                        sx: 0.72 * scale,
                        sy: 0.62 * scale + rand() * 0.18,
                        sz: 0.72 * scale,
                        color: FOLIAGE_COLORS[Math.floor(rand() * FOLIAGE_COLORS.length)],
                    });
                }

                // Timber benches oriented toward the street.
                const benchZ = (z0 + z1) * 0.5 + (rand() - 0.5) * 16;
                if (rand() > 0.35 && benchZ > z0 + 4 && benchZ < z1 - 4) {
                    benches.push({
                        x: rx + side * propOffset,
                        y: SIDEWALK_HEIGHT + 0.28,
                        z: benchZ,
                        rotY: side > 0 ? -Math.PI / 2 : Math.PI / 2,
                        sx: 1,
                        sy: 1,
                        sz: 1,
                        color: BENCH_COLORS[Math.floor(rand() * BENCH_COLORS.length)],
                    });
                }
            }
        }
    }

    return { bollards, planters, foliage, benches };
}

function applyScatterInstances(
    mesh: THREE.InstancedMesh | null,
    items: readonly ScatterInstance[],
    yLift = 0,
): void {
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(it.x, it.y + yLift, it.z);
        dummy.rotation.set(0, it.rotY, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        color.set(it.color);
        mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
}

/**
 * Renders hundreds of district-aligned sidewalk props in just 5 instanced draw
 * calls, with proper bounding spheres for frustum culling and live LOW/MEDIUM/
 * HIGH/ULTRA density scaling.
 */
export function ProceduralInstancedProps() {
    const quality = useGameStore((s) => s.quality);
    const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
    const layout = useMemo(() => buildProceduralScatterLayout(), []);
    const metalDetail = useMemo(() => getSurfaceDetail('metal'), []);
    const concreteDetail = useMemo(() => getSurfaceDetail('concrete'), []);
    const stoneDetail = useMemo(() => getSurfaceDetail('stone'), []);

    const bollardRef = useRef<THREE.InstancedMesh>(null);
    const bollardCapRef = useRef<THREE.InstancedMesh>(null);
    const bollardCapMatRef = useRef<THREE.MeshStandardMaterial>(null);
    const planterRef = useRef<THREE.InstancedMesh>(null);
    const foliageRef = useRef<THREE.InstancedMesh>(null);
    const benchRef = useRef<THREE.InstancedMesh>(null);
    const profile = getRenderingProfile(quality);
    const foliageMatPack = useMemo(() => {
        const mat = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0.02 });
        const uniforms = applyVegetationShader(mat, {
            windStrength: 0.14,
            translucency: 0.36,
            enableSway: profile.vegetationSway,
            enableTranslucency: profile.leafTranslucency,
        });
        return { mat, uniforms };
    }, [profile.vegetationSway, profile.leafTranslucency]);
    useEffect(() => () => foliageMatPack.mat.dispose(), [foliageMatPack]);

    useLayoutEffect(() => {
        applyScatterInstances(bollardRef.current, layout.bollards, 0.42);
        applyScatterInstances(bollardCapRef.current, layout.bollards, 0.88);
        applyScatterInstances(planterRef.current, layout.planters);
        applyScatterInstances(foliageRef.current, layout.foliage);
        applyScatterInstances(benchRef.current, layout.benches);
    }, [layout]);

    useLayoutEffect(() => {
        if (bollardRef.current)
            bollardRef.current.count = getScatterCountForQuality(layout.bollards.length, quality);
        if (bollardCapRef.current)
            bollardCapRef.current.count = getScatterCountForQuality(layout.bollards.length, quality);
        if (planterRef.current)
            planterRef.current.count = getScatterCountForQuality(layout.planters.length, quality);
        if (foliageRef.current)
            foliageRef.current.count = getScatterCountForQuality(layout.foliage.length, quality);
        if (benchRef.current)
            benchRef.current.count = getScatterCountForQuality(layout.benches.length, quality);
    }, [layout, quality]);

    useFrame((state) => {
        if (bollardCapMatRef.current) {
            const night = liveAtmosphere.nightFactor;
            bollardCapMatRef.current.emissiveIntensity = 0.08 + night * 1.45;
        }
        foliageMatPack.uniforms.uTime.value = state.clock.elapsedTime;
        foliageMatPack.uniforms.uSunDir.value.copy(liveAtmosphere.sunDir);
        foliageMatPack.uniforms.uSunColor.value.copy(liveAtmosphere.sunColor);
    });

    return (
        <group name="freecity.procedural-instanced-props">
            <instancedMesh
                ref={bollardRef}
                args={[undefined, undefined, layout.bollards.length]}
                castShadow={shadowsEnabled && quality !== 'LOW'}
                receiveShadow
            >
                <cylinderGeometry args={[0.085, 0.1, 0.84, 8]} />
                <meshStandardMaterial
                    roughness={0.42}
                    metalness={0.78}
                    normalMap={metalDetail?.normalMap}
                    roughnessMap={metalDetail?.roughnessMap}
                    aoMap={metalDetail?.aoMap}
                    aoMapIntensity={metalDetail?.aoMapIntensity ?? 0.35}
                    envMapIntensity={metalDetail?.envMapIntensity ?? 1.15}
                />
            </instancedMesh>

            <instancedMesh
                ref={bollardCapRef}
                args={[undefined, undefined, layout.bollards.length]}
            >
                <cylinderGeometry args={[0.095, 0.095, 0.1, 8]} />
                <meshStandardMaterial
                    ref={bollardCapMatRef}
                    color="#fff4d6"
                    emissive="#ffcf7d"
                    emissiveIntensity={0.2}
                    roughness={0.22}
                />
            </instancedMesh>

            <instancedMesh
                ref={planterRef}
                args={[undefined, undefined, layout.planters.length]}
                castShadow={shadowsEnabled && quality !== 'LOW'}
                receiveShadow
            >
                <boxGeometry args={[1.35, 0.64, 1.35]} />
                <meshStandardMaterial
                    roughness={0.86}
                    metalness={0.05}
                    normalMap={concreteDetail?.normalMap}
                    roughnessMap={concreteDetail?.roughnessMap}
                    aoMap={concreteDetail?.aoMap}
                    aoMapIntensity={concreteDetail?.aoMapIntensity ?? 0.55}
                    envMapIntensity={concreteDetail?.envMapIntensity ?? 0.7}
                />
            </instancedMesh>

            <instancedMesh
                ref={foliageRef}
                args={[undefined, undefined, layout.foliage.length]}
                material={foliageMatPack.mat}
                castShadow={shadowsEnabled && quality === 'ULTRA'}
                receiveShadow
            >
                <sphereGeometry args={[0.68, 12, 10]} />
            </instancedMesh>

            <instancedMesh
                ref={benchRef}
                args={[undefined, undefined, layout.benches.length]}
                castShadow={shadowsEnabled && quality !== 'LOW'}
                receiveShadow
            >
                <boxGeometry args={[1.75, 0.56, 0.58]} />
                <meshStandardMaterial
                    roughness={0.74}
                    metalness={0.12}
                    normalMap={stoneDetail?.normalMap}
                    roughnessMap={stoneDetail?.roughnessMap}
                    aoMap={stoneDetail?.aoMap}
                    aoMapIntensity={stoneDetail?.aoMapIntensity ?? 0.45}
                />
            </instancedMesh>
        </group>
    );
}
