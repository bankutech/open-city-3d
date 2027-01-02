import { updateExterior, shadowRange, lookAhead } from '../rendering/exterior';
import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createConfiguredGltfLoader } from '../assets/configuredGltfLoader';
import { registerExternalColliders, type BoxCollider } from '../physics/cityCollision';
import { useGameStore } from '../store/useGameStore';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { MERIDIAN_SLICE_ORIGIN } from './MeridianHighStreetSlice';

interface DistributedAsset {
    id: string;
    url: string;
    position: [number, number, number];
    rotationY: number;
    scale: number;
    /** Optional AABB half-extents [hx, h, hz] registered in cityCollision.ts */
    collider?: [number, number, number];
}

const [MX, , MZ] = MERIDIAN_SLICE_ORIGIN;

/**
 * Real city-wide placements (NO exhibition apron) for:
 *  - All 6 exported Blender environment kits (355–360)
 *  - Meridian Boulevard street/landscaping layer
 *  - All 7 extra Blender catalog structures (281–287) on clear perimeter lots
 *    with solid AABB colliders registered once into cityCollision.ts.
 *
 * Vehicles (288–308) and NPCs (309–314) are documented in
 * docs/assets/BLENDER_RUNTIME_PROVENANCE.md: static unrigged exports are not
 * substituted for live rigged/wheeled CC0 gameplay actors.
 */
export const DISTRIBUTED_BLENDER_ASSETS: readonly DistributedAsset[] = [
    // --- 6 Environment Kits (355–360) ---
    {
        id: 'kit-355-junction',
        url: '/models/blender/kits/355_detailed_four_way_road_junction.glb',
        position: [MX - 52, 0.02, MZ],
        rotationY: 0,
        scale: 1,
    },
    {
        id: 'kit-356-trees-west',
        url: '/models/blender/kits/356_organic_leaf_canopy_tree_variants.glb',
        position: [MX - 32, SIDEWALK_HEIGHT, MZ + 13],
        rotationY: 0,
        scale: 1,
    },
    {
        id: 'kit-356-trees-plaza',
        url: '/models/blender/kits/356_organic_leaf_canopy_tree_variants.glb',
        position: [-34, SIDEWALK_HEIGHT, 44],
        rotationY: Math.PI / 3,
        scale: 0.95,
    },
    {
        id: 'kit-357-storefronts',
        url: '/models/blender/kits/357_street_storefront_and_shopfront_modules.glb',
        position: [MX + 54, SIDEWALK_HEIGHT, MZ - 12],
        rotationY: 0,
        scale: 1,
        collider: [6, 4.5, 4],
    },
    {
        id: 'kit-358-stair-elevator-core',
        url: '/models/blender/kits/358_multi_floor_stair_and_elevator_core.glb',
        position: [MX + 66, SIDEWALK_HEIGHT, MZ - 12],
        rotationY: 0,
        scale: 1,
        collider: [3.2, 8.5, 3.2],
    },
    {
        id: 'kit-359-utilities-hs',
        url: '/models/blender/kits/359_utility_cabinets_street_lamps_and_drainage.glb',
        position: [MX - 12, SIDEWALK_HEIGHT, MZ + 10.5],
        rotationY: 0,
        scale: 1,
    },
    {
        id: 'kit-359-utilities-plaza',
        url: '/models/blender/kits/359_utility_cabinets_street_lamps_and_drainage.glb',
        position: [-41, SIDEWALK_HEIGHT, 50.5],
        rotationY: Math.PI,
        scale: 1,
    },
    {
        id: 'kit-360-retail-props',
        url: '/models/blender/kits/360_furnished_retail_and_office_prop_kit.glb',
        position: [MX + 20, SIDEWALK_HEIGHT, MZ + 12.6],
        rotationY: Math.PI,
        scale: 1,
    },

    // --- Meridian Boulevard Street & Landscaping Layer ---
    {
        id: 'district-meridian-boulevard-street',
        url: '/models/blender/districts/meridian_boulevard_street.glb',
        position: [MX, 0.01, MZ + 26],
        rotationY: 0,
        scale: 0.55,
    },

    // --- 7 Extra Blender Catalog Structures (281–287) with Solid Colliders ---
    {
        id: 'cat-281-airport-terminal',
        url: '/models/blender/catalog/281_airport_terminal.glb',
        position: [-580, SIDEWALK_HEIGHT, -260],
        rotationY: Math.PI / 2,
        scale: 0.85,
        collider: [18, 12, 12],
    },
    {
        id: 'cat-282-apartment-block',
        url: '/models/blender/catalog/282_apartment_block.glb',
        position: [-202, SIDEWALK_HEIGHT, -580],
        rotationY: 0,
        scale: 0.9,
        collider: [9, 14, 7],
    },
    {
        id: 'cat-283-corner-shop',
        url: '/models/blender/catalog/283_corner_shop_block.glb',
        position: [-184, SIDEWALK_HEIGHT, -580],
        rotationY: 0,
        scale: 0.95,
        collider: [7, 8, 6],
    },
    {
        id: 'cat-284-modern-office',
        url: '/models/blender/catalog/284_modern_office_building.glb',
        position: [72, SIDEWALK_HEIGHT, -578],
        rotationY: Math.PI,
        scale: 0.9,
        collider: [8, 16, 7],
    },
    {
        id: 'cat-285-police-station',
        url: '/models/blender/catalog/285_police_station.glb',
        position: [186, SIDEWALK_HEIGHT, -576],
        rotationY: Math.PI,
        scale: 0.95,
        collider: [9, 9, 7],
    },
    {
        id: 'cat-286-waterfront-observatory',
        url: '/models/blender/catalog/286_waterfront_observatory.glb',
        position: [420, SIDEWALK_HEIGHT, 495],
        rotationY: 0,
        scale: 0.95,
        collider: [10, 14, 8],
    },
    {
        id: 'cat-287-atm-kiosk',
        url: '/models/blender/catalog/287_atm_kiosk.glb',
        position: [-38, SIDEWALK_HEIGHT, 48.2],
        rotationY: 0,
        scale: 1,
        collider: [1.1, 2.6, 1.0],
    },
];

const cache = new Map<string, Promise<THREE.Group | null>>();

function loadAsset(url: string, renderer: THREE.WebGLRenderer): Promise<THREE.Group | null> {
    const existing = cache.get(url);
    if (existing) return existing;
    const loader = createConfiguredGltfLoader(renderer);
    const promise = new Promise<THREE.Group | null>((resolve) => {
        loader.load(
            url,
            (gltf) => {
                gltf.scene.traverse((o) => {
                    if (!(o instanceof THREE.Mesh)) return;
                    o.receiveShadow = true;
                    o.castShadow = false;
                    const m = o.material;
                    if (m instanceof THREE.MeshStandardMaterial && m.map) {
                        m.map.anisotropy = 2;
                    }
                });
                resolve(gltf.scene);
            },
            undefined,
            () => {
                cache.delete(url);
                resolve(null);
            },
        );
    });
    cache.set(url, promise);
    return promise;
}

const STREAM_RADIUS = {
    LOW: 130,
    MEDIUM: 190,
    HIGH: 260,
    ULTRA: 340,
} as const;

export function BlenderExtendedAssets() {
    const gl = useThree((s) => s.gl);
    const quality = useGameStore((s) => s.quality);
    const [mounted, setMounted] = useState<Array<{ spec: DistributedAsset; group: THREE.Group }>>([]);

    // Register solid collision boxes once (idempotent)
    useEffect(() => {
        const boxes: BoxCollider[] = [];
        for (const a of DISTRIBUTED_BLENDER_ASSETS) {
            if (!a.collider) continue;
            const [hx, h, hz] = a.collider;
            boxes.push({
                id: `dist-blender-${a.id}`,
                minX: a.position[0] - hx,
                maxX: a.position[0] + hx,
                minZ: a.position[2] - hz,
                maxZ: a.position[2] + hz,
                maxY: a.position[1] + h,
                blocksCamera: h >= 5,
            });
        }
        registerExternalColliders(boxes);
    }, []);

    useEffect(() => {
        let cancelled = false;
        const activeIds = new Set<string>();
        const groups = new Map<string, THREE.Group>();

        let previous: [number, number, number] | undefined;
        const tick = () => {
            if (cancelled) return;
            const state = useGameStore.getState();
            const [px, , pz] = state.playerPos;
            const now = performance.now();
            const [dx, dz] = previous
                ? lookAhead(px - previous[0], pz - previous[1], (now - previous[2]) / 1000)
                : [0, 0];
            previous = [px, pz, now];
            const shadows = shadowRange(state.quality, state.shadowsEnabled);
            const r = STREAM_RADIUS[state.quality] ?? 190;
            const unloadR = r + 60;
            let changed = false;

            for (const spec of DISTRIBUTED_BLENDER_ASSETS) {
                const dist = Math.hypot(spec.position[0] - px, spec.position[2] - pz);
                if (dist > unloadR && activeIds.has(spec.id)) {
                    activeIds.delete(spec.id);
                    groups.delete(spec.id);
                    changed = true;
                    continue;
                }
                const loaded = groups.get(spec.id);
                if (loaded) updateExterior(loaded, dist < shadows, state.timeOfDay, state.wetness);
                const ahead = Math.hypot(spec.position[0] - px - dx, spec.position[2] - pz - dz);
                if (dist <= unloadR && Math.min(dist, ahead) <= r && !activeIds.has(spec.id)) {
                    activeIds.add(spec.id);
                    void loadAsset(spec.url, gl).then((tpl) => {
                        if (cancelled || !tpl || !activeIds.has(spec.id)) return;
                        // Reuse cached group directly when unique; clone only if another active slot holds this URL
                        const sharedElsewhere = DISTRIBUTED_BLENDER_ASSETS.some(
                            (other) => other.id !== spec.id && other.url === spec.url && groups.has(other.id),
                        );
                        groups.set(spec.id, sharedElsewhere ? tpl.clone(true) : tpl);
                        setMounted(
                            DISTRIBUTED_BLENDER_ASSETS
                                .filter((s) => groups.has(s.id))
                                .map((s) => ({ spec: s, group: groups.get(s.id)! })),
                        );
                    });
                }
            }

            if (changed) {
                setMounted(
                    DISTRIBUTED_BLENDER_ASSETS
                        .filter((s) => groups.has(s.id))
                        .map((s) => ({ spec: s, group: groups.get(s.id)! })),
                );
            }
        };

        tick();
        const timer = window.setInterval(tick, 420);
        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [gl, quality]);

    if (mounted.length === 0) return null;

    return (
        <group name="freecity.blender-distributed-kits">
            {mounted.map(({ spec, group }) => (
                <primitive
                    key={spec.id}
                    object={group}
                    position={spec.position}
                    rotation={[0, spec.rotationY, 0]}
                    scale={spec.scale}
                />
            ))}
        </group>
    );
}
