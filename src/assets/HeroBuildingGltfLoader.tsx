import { useEffect, useState, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createConfiguredGltfLoader } from './configuredGltfLoader';
import type { DropInAssetEntry } from './dropInManifest';
import { validateLoadedModel, type AssetValidationReport } from './assetValidator';

export interface HeroBuildingGltfLoaderProps {
    entry: DropInAssetEntry;
    position: [number, number, number];
    rotationY?: number;
    onValidated?: (report: AssetValidationReport) => void;
    /** Rendered whenever the GLB is absent, loading, or fails validation. */
    fallback?: ReactNode;
}

interface CachedHeroBuilding {
    scene: THREE.Group;
    scale: number;
    yOffset: number;
    report: AssetValidationReport;
}

const heroCache = new Map<string, Promise<CachedHeroBuilding | null>>();

function loadHeroTemplate(entry: DropInAssetEntry, renderer: THREE.WebGLRenderer): Promise<CachedHeroBuilding | null> {
    const existing = heroCache.get(entry.url);
    if (existing) return existing;

    const loader = createConfiguredGltfLoader(renderer);
    const promise = new Promise<CachedHeroBuilding | null>((resolve) => {
        loader.load(
            entry.url,
            (gltf) => {
                const report = validateLoadedModel(entry, gltf.scene);
                if (!report.valid) {
                    resolve(null);
                    return;
                }
                const box = new THREE.Box3().setFromObject(gltf.scene);
                const size = new THREE.Vector3();
                box.getSize(size);
                const scale = size.y > 0.01 ? entry.expectedHeightMeters / size.y : 1;
                const yOffset = -box.min.y * scale;
                gltf.scene.traverse((obj) => {
                    if (!(obj instanceof THREE.Mesh)) return;
                    const mat = obj.material as THREE.MeshStandardMaterial | undefined;
                    if (mat?.map) mat.map.anisotropy = 4;
                    obj.castShadow = true;
                    obj.receiveShadow = true;
                });
                resolve({ scene: gltf.scene, scale, yOffset, report });
            },
            undefined,
            () => resolve(null),
        );
    });
    heroCache.set(entry.url, promise);
    return promise;
}

/**
 * Drop-in hero building GLB loader with real-world height normalization,
 * ground seating (min.y = 0), validation, shared caching, and safe fallback.
 */
export function HeroBuildingGltfLoader({
    entry,
    position,
    rotationY = 0,
    onValidated,
    fallback = null,
}: HeroBuildingGltfLoaderProps) {
    const gl = useThree((s) => s.gl);
    const [instance, setInstance] = useState<{
        group: THREE.Group;
        scale: number;
        yOffset: number;
    } | null>(null);

    useEffect(() => {
        let cancelled = false;
        void loadHeroTemplate(entry, gl).then((tpl) => {
            if (cancelled || !tpl) return;
            onValidated?.(tpl.report);
            setInstance({
                group: tpl.scene.clone(true),
                scale: tpl.scale,
                yOffset: tpl.yOffset,
            });
        });
        return () => {
            cancelled = true;
        };
    }, [entry, gl, onValidated]);

    if (!instance) return <>{fallback}</>;

    return (
        <group
            name={`freecity.hero-building.${entry.id}`}
            position={[position[0], position[1], position[2]]}
            rotation={[0, rotationY, 0]}
        >
            <primitive object={instance.group} scale={instance.scale} position={[0, instance.yOffset, 0]} />
        </group>
    );
}
