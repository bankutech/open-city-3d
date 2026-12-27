import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createConfiguredGltfLoader } from './configuredGltfLoader';
import type { DropInAssetEntry } from './dropInManifest';
import { validateLoadedModel, type AssetValidationReport } from './assetValidator';
import { applyVegetationShader, type VegetationUniforms } from '../rendering/vegetationShader';
import { getRenderingProfile } from '../rendering/renderingConfig';
import { useGameStore } from '../store/useGameStore';
import { liveAtmosphere } from '../world/AtmosphereSystem';

export interface TreeTransform {
    x: number;
    y: number;
    z: number;
    rotY: number;
    scale: number;
}

export interface TreeGltfInstancerProps {
    entry: DropInAssetEntry;
    instances: readonly TreeTransform[];
    onValidated?: (report: AssetValidationReport) => void;
    fallback?: ReactNode;
}

interface TreeSubMesh {
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
    isFoliage: boolean;
    vegUniforms?: VegetationUniforms;
}

interface CachedTree {
    parts: TreeSubMesh[];
    report: AssetValidationReport;
}

const treeCache = new Map<string, Promise<CachedTree | null>>();

function loadTreeTemplate(entry: DropInAssetEntry, enableVegShader: boolean, renderer: THREE.WebGLRenderer): Promise<CachedTree | null> {
    const key = `${entry.url}|${enableVegShader ? 1 : 0}`;
    const existing = treeCache.get(key);
    if (existing) return existing;

    const loader = createConfiguredGltfLoader(renderer);
    const promise = new Promise<CachedTree | null>((resolve) => {
        loader.load(
            entry.url,
            (gltf) => {
                gltf.scene.updateMatrixWorld(true);
                const report = validateLoadedModel(entry, gltf.scene);
                if (!report.valid) {
                    console.warn('[TreeGltfInstancer] Validation rejected model:', entry.url, report.errors);
                    resolve(null);
                    return;
                }
                const box = new THREE.Box3().setFromObject(gltf.scene);
                const size = new THREE.Vector3();
                box.getSize(size);
                const normScale = size.y > 0.01 ? entry.expectedHeightMeters / size.y : 1;
                const yShift = Number.isFinite(box.min.y) ? -box.min.y * normScale : 0;

                const parts: TreeSubMesh[] = [];
                gltf.scene.updateMatrixWorld(true);
                gltf.scene.traverse((obj) => {
                    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
                    const geo = obj.geometry.clone();
                    geo.applyMatrix4(obj.matrixWorld);
                    geo.scale(normScale, normScale, normScale);
                    geo.translate(0, yShift, 0);

                    const rawMat = (Array.isArray(obj.material) ? obj.material[0] : obj.material) as THREE.MeshStandardMaterial;
                    const matName = `${obj.name} ${rawMat?.name ?? ''}`.toLowerCase();
                    const isFoliage =
                        matName.includes('leaf') ||
                        matName.includes('foliage') ||
                        matName.includes('frond') ||
                        matName.includes('canopy') ||
                        rawMat?.alphaTest > 0 ||
                        rawMat?.transparent;

                    const mat = rawMat ? rawMat.clone() : new THREE.MeshStandardMaterial({ color: isFoliage ? '#3c7a44' : '#5c4632' });
                    let vegUniforms: VegetationUniforms | undefined;
                    if (isFoliage) {
                        mat.alphaTest = Math.max(mat.alphaTest || 0, 0.42);
                        mat.side = THREE.DoubleSide;
                        if (enableVegShader) {
                            vegUniforms = applyVegetationShader(mat, {
                                windStrength: 0.12,
                                translucency: 0.38,
                            });
                        }
                    }
                    parts.push({ geometry: geo, material: mat, isFoliage, vegUniforms });
                });
                resolve({ parts, report });
            },
            undefined,
            () => resolve(null),
        );
    });
    treeCache.set(key, promise);
    return promise;
}

/**
 * GPU-instanced GLB tree renderer supporting branching trunks, alpha-cutout
 * leaf cards, backlit translucency, wind sway, frustum culling, and LOD count
 * scaling by graphics preset. Falls back gracefully if the GLB is absent.
 */
export function TreeGltfInstancer({ entry, instances, onValidated, fallback = null }: TreeGltfInstancerProps) {
    const gl = useThree((s) => s.gl);
    const quality = useGameStore((s) => s.quality);
    const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
    const profile = getRenderingProfile(quality);
    const [loaded, setLoaded] = useState<CachedTree | null>(null);
    const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);

    useEffect(() => {
        let cancelled = false;
        void loadTreeTemplate(entry, profile.leafTranslucency, gl).then((tpl) => {
            if (cancelled || !tpl) return;
            onValidated?.(tpl.report);
            setLoaded(tpl);
        });
        return () => {
            cancelled = true;
        };
    }, [entry, profile.leafTranslucency, gl, onValidated]);

    const matrices = useMemo(() => {
        const dummy = new THREE.Object3D();
        return instances.map((t) => {
            dummy.position.set(t.x, t.y, t.z);
            dummy.rotation.set(0, t.rotY, 0);
            dummy.scale.setScalar(t.scale);
            dummy.updateMatrix();
            return dummy.matrix.clone();
        });
    }, [instances]);

    useLayoutEffect(() => {
        if (!loaded) return;
        const count =
            quality === 'LOW'
                ? Math.max(1, Math.floor(matrices.length * 0.4))
                : quality === 'MEDIUM'
                    ? Math.max(1, Math.floor(matrices.length * 0.7))
                    : matrices.length;
        for (let p = 0; p < loaded.parts.length; p++) {
            const mesh = meshRefs.current[p];
            if (!mesh) continue;
            for (let i = 0; i < matrices.length; i++) {
                mesh.setMatrixAt(i, matrices[i]);
            }
            mesh.count = count;
            mesh.instanceMatrix.needsUpdate = true;
            mesh.computeBoundingBox();
            mesh.computeBoundingSphere();
        }
    }, [loaded, matrices, quality]);

    useFrame((state) => {
        if (!loaded) return;
        for (const part of loaded.parts) {
            if (!part.vegUniforms) continue;
            part.vegUniforms.uTime.value = state.clock.elapsedTime;
            part.vegUniforms.uSunDir.value.copy(liveAtmosphere.sunDir);
            part.vegUniforms.uSunColor.value.copy(liveAtmosphere.sunColor);
        }
    });

    if (!loaded || matrices.length === 0) return <>{fallback}</>;

    return (
        <group name={`freecity.tree-instancer.${entry.id}`}>
            {loaded.parts.map((part, idx) => (
                <instancedMesh
                    key={idx}
                    ref={(el) => {
                        meshRefs.current[idx] = el;
                    }}
                    args={[part.geometry, part.material, matrices.length]}
                    castShadow={shadowsEnabled && quality !== 'LOW'}
                    receiveShadow
                />
            ))}
        </group>
    );
}
