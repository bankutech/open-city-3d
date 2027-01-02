import { PlazaArcade } from './PlazaArcade';
import { WindowRelief } from './WindowRelief';
import { updateExterior, shadowRange, lookAhead } from '../rendering/exterior';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ALL_CITY_PLACES, type CityPlace } from '../config/cityPlaces';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { createConfiguredGltfLoader } from '../assets/configuredGltfLoader';
import { useGameStore } from '../store/useGameStore';
import {
    clearActiveBlenderLocations,
    setBlenderLocationActive,
} from './blenderCityStore';
import fitOverridesRaw from './blenderFitOverrides.json';

interface FitOverride {
    sx: number;
    sy: number;
    sz: number;
    rotOffset: number;
    highRatio: boolean;
}

const FIT_OVERRIDES = fitOverridesRaw as Record<string, FitOverride>;

export interface BlenderManifestEntry {
    id: string;
    name: string;
    kind: 'location' | 'interior' | 'kit';
    source: string;
    status: string;
    file?: string;
    url: string;
    meshes?: number;
    sizeKB?: number;
    dims?: [number, number, number];
    minY?: number;
}

interface BlenderManifest {
    totalRegistered: number;
    okCount: number;
    failCount: number;
    entries: BlenderManifestEntry[];
}

interface PlacedLocation {
    entry: BlenderManifestEntry;
    place: CityPlace;
    position: [number, number, number];
    yaw: number;
    scale: [number, number, number];
    yOffset: number;
}

export function computeSafeUniformScale(
    lotSize: readonly [number, number, number],
    blenderDims: readonly [number, number, number] | undefined,
): number {
    if (!blenderDims || blenderDims[0] <= 0.1 || blenderDims[2] <= 0.1) return 1;
    const sx = lotSize[0] / blenderDims[0];
    const sz = lotSize[2] / blenderDims[2];
    const raw = Math.min(sx, sz);
    return Math.max(0.45, Math.min(1.85, Number.isFinite(raw) ? raw : 1));
}

function computeEntranceYaw(place: CityPlace): number {
    const dx = place.entrance[0] - place.position[0];
    const dz = place.entrance[1] - place.position[2];
    if (Math.hypot(dx, dz) < 0.5) return 0;
    return Math.atan2(dx, dz);
}

/**
 * Pure, testable reference-counted template cache keyed strictly by URL.
 * Guarantees a template's shared GPU geometry/materials are NEVER disposed
 * while any live clone holds a reference or a load is in flight.
 */
export class RefCountedTemplateCache<T> {
    private readonly entries = new Map<string, { value: T; refCount: number; lastUsed: number }>();
    private readonly inflight = new Set<string>();
    private readonly failedUntil = new Map<string, number>();

    constructor(
        private readonly maxTemplates: number,
        private readonly disposeValue: (value: T) => void,
    ) {}

    has(url: string): boolean {
        return this.entries.has(url);
    }

    isInflight(url: string): boolean {
        return this.inflight.has(url);
    }

    getInflightCount(): number {
        return this.inflight.size;
    }

    canAttempt(url: string, now = Date.now()): boolean {
        if (this.inflight.has(url)) return false;
        const until = this.failedUntil.get(url);
        return until === undefined || now >= until;
    }

    markInflight(url: string): void {
        this.inflight.add(url);
    }

    clearInflight(url: string): void {
        this.inflight.delete(url);
    }

    markFailed(url: string, cooldownMs = 15_000, now = Date.now()): void {
        this.inflight.delete(url);
        this.failedUntil.set(url, now + cooldownMs);
    }

    acquire(url: string, value?: T, now = Date.now()): T | null {
        const existing = this.entries.get(url);
        if (existing) {
            existing.refCount += 1;
            existing.lastUsed = now;
            return existing.value;
        }
        if (value === undefined) return null;
        this.failedUntil.delete(url);
        this.inflight.delete(url);
        this.entries.set(url, { value, refCount: 1, lastUsed: now });
        this.evict(now);
        return value;
    }

    release(url: string, now = Date.now()): void {
        const existing = this.entries.get(url);
        if (!existing) return;
        existing.refCount = Math.max(0, existing.refCount - 1);
        existing.lastUsed = now;
        this.evict(now);
    }

    getRefCount(url: string): number {
        return this.entries.get(url)?.refCount ?? 0;
    }

    getSize(): number {
        return this.entries.size;
    }

    evict(_now = Date.now()): number {
        if (this.entries.size <= this.maxTemplates) return 0;
        let evicted = 0;
        const candidates = [...this.entries.entries()]
            .filter(([url, e]) => e.refCount === 0 && !this.inflight.has(url))
            .sort((a, b) => a[1].lastUsed - b[1].lastUsed);
        for (const [url, entry] of candidates) {
            if (this.entries.size <= this.maxTemplates) break;
            this.disposeValue(entry.value);
            this.entries.delete(url);
            evicted += 1;
        }
        return evicted;
    }

    clear(): void {
        for (const entry of this.entries.values()) {
            this.disposeValue(entry.value);
        }
        this.entries.clear();
        this.inflight.clear();
        this.failedUntil.clear();
    }
}

const MAX_CACHE_TEMPLATES = 24;
const MAX_CONCURRENT_LOADS = 2;

function disposeObjectResources(root: THREE.Object3D) {
    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        if (obj.geometry) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
            if (!m) continue;
            if (m instanceof THREE.MeshStandardMaterial) {
                m.map?.dispose();
                m.normalMap?.dispose();
                m.roughnessMap?.dispose();
                m.metalnessMap?.dispose();
            }
            m.dispose();
        }
    });
}

const templateCache = new RefCountedTemplateCache<THREE.Group>(
    MAX_CACHE_TEMPLATES,
    disposeObjectResources,
);

function loadLocationTemplate(url: string, renderer: THREE.WebGLRenderer): Promise<THREE.Group | null> {
    if (templateCache.has(url)) {
        return Promise.resolve(templateCache.acquire(url));
    }
    if (!templateCache.canAttempt(url)) {
        return Promise.resolve(null);
    }

    templateCache.markInflight(url);
    const loader = createConfiguredGltfLoader(renderer);
    return new Promise<THREE.Group | null>((resolve) => {
        loader.load(
            url,
            (gltf) => {
                gltf.scene.traverse((obj) => {
                    if (!(obj instanceof THREE.Mesh)) return;
                    obj.castShadow = false;
                    obj.receiveShadow = true;
                    const mat = obj.material;
                    if (mat instanceof THREE.MeshStandardMaterial) {
                        if (mat.map) mat.map.anisotropy = 4;
                        if (mat.alphaTest > 0) mat.side = THREE.DoubleSide;
                    }
                });
                const acquired = templateCache.acquire(url, gltf.scene);
                templateCache.clearInflight(url);
                resolve(acquired);
            },
            undefined,
            () => {
                templateCache.markFailed(url);
                resolve(null);
            },
        );
    });
}

const RADIUS_BY_QUALITY = {
    LOW: 110,
    MEDIUM: 170,
    HIGH: 230,
    ULTRA: 300,
} as const;

interface MountedEntry {
    url: string;
    group: THREE.Group;
}

/**
 * District/distance-based streamer for the exported Blender 300-location GLB library.
 * - Uses RefCountedTemplateCache keyed strictly by URL (never disposes live templates).
 * - Clears pending IDs cleanly on failed/cancelled loads with cooldown retry.
 * - Signals `blenderCityStore` once mounted so legacy visual shells hide cleanly
 *   while preserving proximity prompts, doorways, and collisions.
 */
export function BlenderCityReplacement() {
    const gl = useThree((s) => s.gl);
    const quality = useGameStore((s) => s.quality);
    const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
    const [manifest, setManifest] = useState<BlenderManifest | null>(null);
    const [mounted, setMounted] = useState<Map<string, MountedEntry>>(() => new Map());
    const mountedRef = useRef<Map<string, MountedEntry>>(new Map());
    const pendingIdsRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        let cancelled = false;
        void fetch('/models/blender/manifest.json')
            .then((r) => (r.ok ? r.json() : null))
            .then((data: BlenderManifest | null) => {
                if (!cancelled && data?.entries) setManifest(data);
            })
            .catch(() => {
                // Safe no-op: legacy shells remain visible if manifest unavailable
            });
        return () => {
            cancelled = true;
            for (const entry of mountedRef.current.values()) {
                templateCache.release(entry.url);
            }
            mountedRef.current.clear();
            pendingIdsRef.current.clear();
            clearActiveBlenderLocations();
        };
    }, []);

    const placedLocations = useMemo<PlacedLocation[]>(() => {
        if (!manifest) return [];
        const byId = new Map<string, CityPlace>();
        for (const p of ALL_CITY_PLACES) byId.set(p.id, p);

        const out: PlacedLocation[] = [];
        for (const entry of manifest.entries) {
            if (entry.kind !== 'location' || entry.status !== 'OK') continue;
            const place = byId.get(entry.id);
            if (!place) continue;
            const fit = FIT_OVERRIDES[entry.id];
            const uniformFallback = computeSafeUniformScale(place.size, entry.dims);
            const sx = fit ? fit.sx : uniformFallback;
            const sy = fit ? fit.sy : uniformFallback;
            const sz = fit ? fit.sz : uniformFallback;
            const rotOffset = fit ? fit.rotOffset : 0;
            const minY = entry.minY ?? 0;
            out.push({
                entry,
                place,
                position: [place.position[0], SIDEWALK_HEIGHT, place.position[2]],
                yaw: computeEntranceYaw(place) + rotOffset,
                scale: [sx, sy, sz],
                yOffset: -minY * sy,
            });
        }
        return out;
    }, [manifest]);

    const byIdMap = useMemo(() => {
        const m = new Map<string, PlacedLocation>();
        for (const p of placedLocations) m.set(p.entry.id, p);
        return m;
    }, [placedLocations]);

    useEffect(() => {
        if (placedLocations.length === 0) return;
        let cancelled = false;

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
            const loadRadius = RADIUS_BY_QUALITY[state.quality] ?? 200;
            const unloadRadius = loadRadius + 80;

            const toLoad: Array<{ loc: PlacedLocation; dist: number }> = [];
            let dirty = false;

            for (const loc of placedLocations) {
                const dist = Math.hypot(loc.place.position[0] - px, loc.place.position[2] - pz);
                const id = loc.entry.id;
                const current = mountedRef.current.get(id);
                if (current) updateExterior(current.group, dist < shadows, state.timeOfDay, state.wetness);
                const ahead = Math.hypot(loc.position[0] - px - dx, loc.position[2] - pz - dz);
                const priority = Math.min(dist, ahead + 12);

                if (current && dist > unloadRadius) {
                    mountedRef.current.delete(id);
                    templateCache.release(current.url);
                    setBlenderLocationActive(id, false);
                    dirty = true;
                    continue;
                }

                if (!current && !pendingIdsRef.current.has(id) && priority <= loadRadius) {
                    if (templateCache.canAttempt(loc.entry.url) || templateCache.has(loc.entry.url)) {
                        toLoad.push({ loc, dist: priority });
                    }
                }
            }

            if (dirty) {
                setMounted(new Map(mountedRef.current));
            }

            // Prioritise the landmark the player is approaching over nearby background lots.
            const loadPriority = ({ loc, dist }: { loc: PlacedLocation; dist: number }) =>
                loc.place.source === 'landmark' && dist < 80 ? dist - 100 : dist;
            toLoad.sort((a, b) => loadPriority(a) - loadPriority(b));
            const slots = Math.max(0, MAX_CONCURRENT_LOADS - templateCache.getInflightCount());
            for (const { loc } of toLoad.slice(0, slots)) {
                const id = loc.entry.id;
                const url = loc.entry.url;
                pendingIdsRef.current.add(id);

                void loadLocationTemplate(url, gl).then((tpl) => {
                    pendingIdsRef.current.delete(id);
                    if (!tpl) return;

                    // Guard against stale/cancelled or now far-away completions
                    if (cancelled || mountedRef.current.has(id)) {
                        templateCache.release(url);
                        return;
                    }
                    const latest = useGameStore.getState();
                    const latestRadius = (RADIUS_BY_QUALITY[latest.quality] ?? 200) + 80;
                    const distNow = Math.hypot(
                        loc.place.position[0] - latest.playerPos[0],
                        loc.place.position[2] - latest.playerPos[2],
                    );
                    if (distNow > latestRadius) {
                        templateCache.release(url);
                        return;
                    }

                    // Each location ID owns a unique URL; reuse cached template group directly
                    // to eliminate redundant Object3D clone allocations across stream-out/return loops.
                    updateExterior(tpl, distNow < shadowRange(latest.quality, latest.shadowsEnabled), latest.timeOfDay, latest.wetness);
                    mountedRef.current.set(id, { url, group: tpl });
                    setBlenderLocationActive(id, true);
                    setMounted(new Map(mountedRef.current));
                });
            }
        };

        tick();
        const timer = window.setInterval(tick, 320);
        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [placedLocations, gl]);

    if (mounted.size === 0) return null;

    return (
        <group name="freecity.blender-city-replacement">
            <PlazaArcade />
            {[...mounted.entries()].map(([id, entry]) => {
                const loc = byIdMap.get(id);
                if (!loc) return null;
                return (
                    <group
                        key={id}
                        name={`blender.loc.${id}`}
                        position={loc.position}
                        rotation={[0, loc.yaw, 0]}
                    >
                        <WindowRelief group={entry.group} id={id} position={loc.position} scale={loc.scale} yOffset={loc.yOffset} />
                        <primitive
                            object={entry.group}
                            scale={loc.scale}
                            position={[0, loc.yOffset, 0]}
                            castShadow={shadowsEnabled && quality !== 'LOW'}
                            receiveShadow
                        />
                    </group>
                );
            })}
        </group>
    );
}
