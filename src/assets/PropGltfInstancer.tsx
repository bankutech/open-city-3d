import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createConfiguredGltfLoader } from './configuredGltfLoader';
import { useGameStore } from '../store/useGameStore';

export interface PropTransform {
    x: number;
    y: number;
    z: number;
    rotY?: number;
    scale?: number;
}

interface PropSubMesh {
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
}

const propCache = new Map<string, Promise<PropSubMesh[] | null>>();

function loadPropTemplate(url: string, targetHeight: number, renderer: THREE.WebGLRenderer): Promise<PropSubMesh[] | null> {
    const key = `${url}|${targetHeight}`;
    const existing = propCache.get(key);
    if (existing) return existing;

    const loader = createConfiguredGltfLoader(renderer);
    const promise = new Promise<PropSubMesh[] | null>((resolve) => {
        loader.load(
            url,
            (gltf) => {
                gltf.scene.updateMatrixWorld(true);
                const box = new THREE.Box3().setFromObject(gltf.scene);
                const size = new THREE.Vector3();
                box.getSize(size);
                if (!Number.isFinite(size.y) || size.y <= 0.01) {
                    resolve(null);
                    return;
                }
                const normScale = targetHeight / size.y;
                const yShift = Number.isFinite(box.min.y) ? -box.min.y * normScale : 0;

                const parts: PropSubMesh[] = [];
                gltf.scene.traverse((obj) => {
                    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
                    const geo = obj.geometry.clone();
                    geo.applyMatrix4(obj.matrixWorld);
                    geo.scale(normScale, normScale, normScale);
                    geo.translate(0, yShift, 0);
                    const rawMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
                    const mat = rawMat ? rawMat.clone() : new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.72 });
                    if (mat instanceof THREE.MeshStandardMaterial) {
                        if (mat.map) mat.map.anisotropy = 4;
                        if (mat.alphaTest > 0) {
                            mat.side = THREE.DoubleSide;
                        }
                        if (mat.metalness > 0.35 || mat.roughness < 0.35) {
                            mat.envMapIntensity = Math.max(mat.envMapIntensity, 1.15);
                        }
                    }
                    parts.push({ geometry: geo, material: mat });
                });
                resolve(parts.length > 0 ? parts : null);
            },
            undefined,
            () => resolve(null),
        );
    });
    propCache.set(key, promise);
    return promise;
}

export interface PropGltfInstancerProps {
    name: string;
    url: string;
    targetHeight: number;
    instances: readonly PropTransform[];
}

/**
 * Reusable GPU-instanced GLB street-furniture loader with Meshopt/KTX2 decoding,
 * automatic real-world height normalization, ground seating (min.y = 0),
 * shadows, and bounding-sphere frustum culling.
 */
export function PropGltfInstancer({ name, url, targetHeight, instances }: PropGltfInstancerProps) {
    const gl = useThree((s) => s.gl);
    const quality = useGameStore((s) => s.quality);
    const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
    const [parts, setParts] = useState<PropSubMesh[] | null>(null);
    const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);

    useEffect(() => {
        let cancelled = false;
        void loadPropTemplate(url, targetHeight, gl).then((loaded) => {
            if (!cancelled && loaded) setParts(loaded);
        });
        return () => {
            cancelled = true;
        };
    }, [url, targetHeight, gl]);

    const matrices = useMemo(() => {
        const dummy = new THREE.Object3D();
        return instances.map((it) => {
            dummy.position.set(it.x, it.y, it.z);
            dummy.rotation.set(0, it.rotY ?? 0, 0);
            dummy.scale.setScalar(it.scale ?? 1);
            dummy.updateMatrix();
            return dummy.matrix.clone();
        });
    }, [instances]);

    useLayoutEffect(() => {
        if (!parts) return;
        for (let p = 0; p < parts.length; p++) {
            const mesh = meshRefs.current[p];
            if (!mesh) continue;
            for (let i = 0; i < matrices.length; i++) {
                mesh.setMatrixAt(i, matrices[i]);
            }
            mesh.count = quality === 'LOW' ? Math.max(1, Math.floor(matrices.length * 0.5)) : matrices.length;
            mesh.instanceMatrix.needsUpdate = true;
            mesh.computeBoundingBox();
            mesh.computeBoundingSphere();
        }
    }, [parts, matrices, quality]);

    if (!parts || matrices.length === 0) return null;

    return (
        <group name={name}>
            {parts.map((part, idx) => (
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
