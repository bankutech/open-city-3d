import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createConfiguredGltfLoader } from '../assets/configuredGltfLoader';
import { registerExternalColliders, type BoxCollider } from '../physics/cityCollision';
import { useGameStore } from '../store/useGameStore';
import { SignBoard } from './SignBoard';
import { mergeStaticGroupByMaterial } from './mergeStaticByMaterial';

/**
 * Stable world placement for the Meridian High Street vertical slice.
 * Placed cleanly inside the playable world bounds (WORLD_MIN = -620) on the
 * open north apron between x = -190..-40, north of North Freight Rd (z = -540),
 * so players can walk or drive straight into it with no invisible boundary.
 */
export const MERIDIAN_SLICE_ORIGIN: readonly [number, number, number] = [-120, 0, -580];

const SLICE_CHUNKS = [
    { id: 'street_surfaces', url: '/models/showcase/street_surfaces.glb', castShadow: false, minQuality: 'LOW' },
    { id: 'storefronts_shells', url: '/models/showcase/storefronts_shells.glb', castShadow: true, minQuality: 'LOW' },
    { id: 'storefronts_furniture', url: '/models/showcase/storefronts_furniture.glb', castShadow: false, minQuality: 'LOW' },
    { id: 'upper_facades', url: '/models/showcase/upper_facades.glb', castShadow: true, minQuality: 'LOW' },
    { id: 'facade_details', url: '/models/showcase/facade_details.glb', castShadow: false, minQuality: 'MEDIUM' },
    { id: 'storefronts_stock', url: '/models/showcase/storefronts_stock.glb', castShadow: false, minQuality: 'HIGH' },
] as const;

const QUALITY_RANK = { LOW: 0, MEDIUM: 1, HIGH: 2, ULTRA: 3 } as const;

const NORTH_SHOP_SIGNS = [
    { text: 'HARBOR KITCHEN', x: -25.0, color: '#fde68a', bg: '#7f1d1d' },
    { text: 'CITY GROCERY', x: -12.8, color: '#bbf7d0', bg: '#14532d' },
    { text: 'CORNER COFFEE', x: -0.6, color: '#fed7aa', bg: '#451a03' },
    { text: 'MIDNIGHT LOUNGE', x: 11.6, color: '#ddd6fe', bg: '#2e1065' },
    { text: 'MERIDIAN BOOKS', x: 23.8, color: '#bae6fd', bg: '#0c4a6e' },
    { text: 'MERIDIAN MARKET', x: 36.0, color: '#fef08a', bg: '#3f6212' },
] as const;
const SOUTH_SHOP_SIGNS = [
    { text: 'ARTISAN OPTICS', x: -28.0, color: '#e0f2fe', bg: '#0f172a' },
    { text: 'STUDIO ATELIER', x: -15.6, color: '#fef3c7', bg: '#3f3f46' },
    { text: 'BOARDWALK CAFE', x: -3.2, color: '#fed7aa', bg: '#431407' },
    { text: 'APEX STATIONERY', x: 9.2, color: '#dcfce7', bg: '#14532d' },
    { text: 'MERIDIAN PHARMACY', x: 21.6, color: '#cffafe', bg: '#155e75' },
    { text: 'SOUTH PLAZA BAKERY', x: 34.0, color: '#fef08a', bg: '#7c2d12' },
] as const;

/** Detailed recessed glazing + awning fronts for the two east-end south bays
 *  that exported with flat beige ground-floor shells. */
const SOUTH_STOREFRONT_PATCHES = [
    { id: 'pharmacy', x: 21.6, trim: '#0e7490', awning: '#0891b2' },
    { id: 'bakery', x: 34.0, trim: '#7c2d12', awning: '#b45309' },
] as const;
interface LoadedChunk {
    id: string;
    group: THREE.Group;
    castShadow: boolean;
}

const chunkCache = new Map<string, Promise<THREE.Group | null>>();

function loadShowcaseChunk(url: string, renderer: THREE.WebGLRenderer): Promise<THREE.Group | null> {
    const existing = chunkCache.get(url);
    if (existing) return existing;

    const loader = createConfiguredGltfLoader(renderer);
    const promise = new Promise<THREE.Group | null>((resolve) => {
        loader.load(
            url,
            (gltf) => {
                gltf.scene.traverse((obj) => {
                    if (!(obj instanceof THREE.Mesh)) return;
                    const low = obj.name.toLowerCase();
                    const isSurface = url.includes('street_surfaces');
                    obj.receiveShadow = true;
                    if (isSurface) obj.castShadow = false;
                    const mat = obj.material;
                    if (mat instanceof THREE.MeshStandardMaterial) {
                        if (mat.map) mat.map.anisotropy = 4;
                        // Eliminate z-fighting on road markings/drains and soften blotchy puddle patches
                        if (isSurface && /line|mark|cross|puddle|patch|stain|grate|center|zebra/.test(low)) {
                            mat.polygonOffset = true;
                            mat.polygonOffsetFactor = -1;
                            mat.polygonOffsetUnits = -1;
                        }
                        if (isSurface && /puddle|wet|damp|blotch|stain/.test(low)) {
                            mat.roughness = Math.max(mat.roughness, 0.28);
                            mat.metalness = Math.min(mat.metalness, 0.25);
                            if (mat.transparent) mat.opacity = Math.min(mat.opacity, 0.35);
                        }
                    }
                });
                const { group: merged } = mergeStaticGroupByMaterial(gltf.scene, {
                    castShadow: !url.includes('street_surfaces') && !url.includes('facade_details'),
                    receiveShadow: true,
                });
                resolve(merged);
            },
            undefined,
            () => resolve(null),
        );
    });
    chunkCache.set(url, promise);
    return promise;
}

/**
 * Streamable Meridian High Street photoreal showcase slice exported from
 * FreeCity_Meridian_HighStreet_PHOTOREAL.blend.
 *
 * Loads split GLB chunks only when the player approaches within 220m
 * (or during high-detail inspection), protecting Adreno X1-45 memory.
 */
export function MeridianHighStreetSlice() {
    const gl = useThree((s) => s.gl);
    const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
    const quality = useGameStore((s) => s.quality);
    const [active, setActive] = useState(false);
    const [chunks, setChunks] = useState<LoadedChunk[]>([]);

    useEffect(() => {
        const check = () => {
            const p = useGameStore.getState().playerPos;
            const dx = p[0] - MERIDIAN_SLICE_ORIGIN[0];
            const dz = p[2] - MERIDIAN_SLICE_ORIGIN[2];
            const dist = Math.hypot(dx, dz);
            setActive((prev) => (prev ? dist < 280 : dist < 220));
        };
        check();
        const timer = window.setInterval(check, 500);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!active) {
            setChunks([]);
            return;
        }
        let cancelled = false;
        void fetch('/models/showcase/collision_proxies.json')
            .then((r) => (r.ok ? r.json() : null))
            .then((data: { proxies?: Array<{ name: string; min: [number, number, number]; max: [number, number, number] }> } | null) => {
                if (cancelled || !data?.proxies) return;
                const [ox, , oz] = MERIDIAN_SLICE_ORIGIN;
                const boxes: BoxCollider[] = data.proxies.map((p, idx) => ({
                    id: `meridian-slice-proxy-${idx}-${p.name}`,
                    minX: ox + p.min[0],
                    maxX: ox + p.max[0],
                    minZ: oz + p.min[2],
                    maxZ: oz + p.max[2],
                    maxY: p.max[1],
                    blocksCamera: p.max[1] >= 3.2,
                }));
                registerExternalColliders(boxes);
            })
            .catch(() => {
                // Non-fatal: slice visual fallback still loads safely
            });
        const qRank = QUALITY_RANK[quality] ?? 1;
        const activeChunks = SLICE_CHUNKS.filter((c) => qRank >= QUALITY_RANK[c.minQuality]);
        void Promise.all(
            activeChunks.map(async (c): Promise<LoadedChunk | null> => {
                const scene = await loadShowcaseChunk(c.url, gl);
                if (!scene) return null;
                // Reuse cached scene directly (single showcase origin) to prevent heap churn
                return { id: c.id, group: scene, castShadow: c.castShadow };
            }),
        ).then((loaded) => {
            if (cancelled) return;
            setChunks(loaded.filter((x): x is LoadedChunk => x !== null));
        });
        return () => {
            cancelled = true;
        };
    }, [active, gl, quality]);

    if (!active || chunks.length === 0) return null;

    return (
        <group
            name="freecity.meridian-highstreet-slice"
            position={[MERIDIAN_SLICE_ORIGIN[0], MERIDIAN_SLICE_ORIGIN[1], MERIDIAN_SLICE_ORIGIN[2]]}
        >
            {chunks.map((chunk) => (
                <primitive
                    key={chunk.id}
                    object={chunk.group}
                    castShadow={shadowsEnabled && quality !== 'LOW' && chunk.castShadow}
                    receiveShadow
                />
            ))}
            {NORTH_SHOP_SIGNS.map((s) => (
                <SignBoard
                    key={s.text}
                    text={s.text}
                    position={[s.x, 3.85, -10.35]}
                    rotation={[0, 0, 0]}
                    width={4.6}
                    height={0.72}
                    color={s.color}
                    bgColor={s.bg}
                    emissiveIntensity={0.28}
                />
            ))}
            {SOUTH_SHOP_SIGNS.map((s) => (
                <SignBoard
                    key={s.text}
                    text={s.text}
                    position={[s.x, 3.85, 10.12]}
                    rotation={[0, Math.PI, 0]}
                    width={4.6}
                    height={0.72}
                    color={s.color}
                    bgColor={s.bg}
                    emissiveIntensity={0.28}
                />
            ))}
            {SOUTH_STOREFRONT_PATCHES.map((bay) => (
                <group key={bay.id} name={`freecity.south-storefront.${bay.id}`} position={[bay.x, 0.2, 10.18]}>
                    {/* Dark recessed interior depth backing with warm evening glow */}
                    <mesh position={[0, 1.65, 0.08]}>
                        <planeGeometry args={[10.4, 3.1]} />
                        <meshStandardMaterial color="#1f2937" emissive="#fbbf24" emissiveIntensity={0.14} roughness={0.85} />
                    </mesh>
                    {/* Transparent shopfront glazing */}
                    <mesh position={[0, 1.65, -0.02]}>
                        <planeGeometry args={[10.2, 2.9]} />
                        <meshPhysicalMaterial color="#a5f3fc" roughness={0.12} metalness={0.15} transparent opacity={0.32} />
                    </mesh>
                    {/* Timber/metal mullions & framed central entrance door */}
                    {[-5.1, -2.5, -0.85, 0.85, 2.5, 5.1].map((mx) => (
                        <mesh key={mx} position={[mx, 1.65, -0.06]}>
                            <boxGeometry args={[0.14, 3.15, 0.14]} />
                            <meshStandardMaterial color={bay.trim} roughness={0.45} metalness={0.35} />
                        </mesh>
                    ))}
                    <mesh position={[0, 0.18, -0.08]}>
                        <boxGeometry args={[10.4, 0.36, 0.2]} />
                        <meshStandardMaterial color={bay.trim} roughness={0.55} />
                    </mesh>
                    <mesh position={[0, 3.22, -0.08]}>
                        <boxGeometry args={[10.5, 0.22, 0.24]} />
                        <meshStandardMaterial color={bay.trim} roughness={0.45} />
                    </mesh>
                    {/* Angled canvas awning */}
                    <mesh position={[0, 2.92, -0.62]} rotation={[0.28, 0, 0]}>
                        <boxGeometry args={[10.4, 0.08, 1.15]} />
                        <meshStandardMaterial color={bay.awning} roughness={0.78} />
                    </mesh>
                </group>
            ))}
        </group>
    );
}
