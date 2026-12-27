import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FacilityArchKind, PlaceSubType } from '../config/cityCatalog';
import { liveAtmosphere } from './AtmosphereSystem';

export type BuildingGlbKey =
    | 'modern-office'
    | 'waterfront-observatory'
    | 'dining-bistro'
    | 'boutique-retail'
    | 'theatre-cinema'
    | 'grand-mall'
    | 'medical-hospital'
    | 'civic-classical'
    | 'hotel-midrise'
    | 'suburban-villa'
    | 'industrial-warehouse'
    | 'transit-station'
    | 'skyline-tower'
    | 'supermarket-pavilion';

export interface BuildingGlbSpec {
    id: BuildingGlbKey;
    url: string;
    size: [number, number, number];
    minZ: number;
    maxZ: number;
    coreH: number;
    canopyY: number;
    maxTris: number;
}

export const BUILDING_GLB_SPECS: Record<BuildingGlbKey, BuildingGlbSpec> = {
    'modern-office': {
        id: 'modern-office',
        url: '/models/modern_office_building.glb',
        size: [18.4, 19.69, 15.55],
        minZ: -7.2,
        maxZ: 8.35,
        coreH: 18.6,
        canopyY: 4.1,
        maxTris: 50000,
    },
    'waterfront-observatory': {
        id: 'waterfront-observatory',
        url: '/models/waterfront_observatory.glb',
        size: [28.0, 19.6, 20.7],
        minZ: -10.0,
        maxZ: 10.7,
        coreH: 17.5,
        canopyY: 5.0,
        maxTris: 50000,
    },
    'dining-bistro': {
        id: 'dining-bistro',
        url: '/models/buildings/dining_bistro_corner.glb',
        size: [20.3, 11.51, 18.95],
        minZ: -8.15,
        maxZ: 10.8,
        coreH: 10.1,
        canopyY: 4.5,
        maxTris: 50000,
    },
    'boutique-retail': {
        id: 'boutique-retail',
        url: '/models/buildings/boutique_retail_shop.glb',
        size: [20.25, 12.51, 19.215],
        minZ: -8.125,
        maxZ: 11.09,
        coreH: 11.1,
        canopyY: 5.05,
        maxTris: 50000,
    },
    'theatre-cinema': {
        id: 'theatre-cinema',
        url: '/models/buildings/theatre_cinema_hall.glb',
        size: [24.6, 15.375, 27.7],
        minZ: -12.3,
        maxZ: 15.4,
        coreH: 15.375,
        canopyY: 5.85,
        maxTris: 50000,
    },
    'grand-mall': {
        id: 'grand-mall',
        url: '/models/buildings/grand_mall_atrium.glb',
        size: [28.7, 17.15, 28.04],
        minZ: -12.35,
        maxZ: 15.69,
        coreH: 14.4,
        canopyY: 5.05,
        maxTris: 50000,
    },
    'medical-hospital': {
        id: 'medical-hospital',
        url: '/models/buildings/medical_hospital_clinic.glb',
        size: [26.5, 20.1, 27.25],
        minZ: -11.25,
        maxZ: 16.0,
        coreH: 18.75,
        canopyY: 4.88,
        maxTris: 50000,
    },
    'civic-classical': {
        id: 'civic-classical',
        url: '/models/buildings/civic_classical_palace.glb',
        size: [26.0, 19.3, 22.1],
        minZ: -11.0,
        maxZ: 11.1,
        coreH: 14.7,
        canopyY: 4.55,
        maxTris: 50000,
    },
    'hotel-midrise': {
        id: 'hotel-midrise',
        url: '/models/buildings/hotel_residential_midrise.glb',
        size: [24.0, 24.5, 22.6],
        minZ: -10.0,
        maxZ: 12.6,
        coreH: 23.15,
        canopyY: 4.85,
        maxTris: 50000,
    },
    'suburban-villa': {
        id: 'suburban-villa',
        url: '/models/buildings/suburban_modern_villa.glb',
        size: [18.0, 10.15, 18.1],
        minZ: -8.0,
        maxZ: 10.1,
        coreH: 10.15,
        canopyY: 4.1,
        maxTris: 50000,
    },
    'industrial-warehouse': {
        id: 'industrial-warehouse',
        url: '/models/buildings/industrial_warehouse_hall.glb',
        size: [26.3, 13.35, 24.35],
        minZ: -11.15,
        maxZ: 13.2,
        coreH: 13.35,
        canopyY: 4.65,
        maxTris: 50000,
    },
    'transit-station': {
        id: 'transit-station',
        url: '/models/buildings/transit_civic_station.glb',
        size: [26.0, 11.039, 22.4],
        minZ: -10.0,
        maxZ: 12.4,
        coreH: 9.8,
        canopyY: 4.8,
        maxTris: 50000,
    },
    'skyline-tower': {
        id: 'skyline-tower',
        url: '/models/buildings/skyline_corporate_tower.glb',
        size: [24.38, 43.995, 27.59],
        minZ: -12.19,
        maxZ: 15.4,
        coreH: 40.7,
        canopyY: 5.0,
        maxTris: 50000,
    },
    'supermarket-pavilion': {
        id: 'supermarket-pavilion',
        url: '/models/buildings/supermarket_pavilion.glb',
        size: [32.5, 10.69, 27.25],
        minZ: -12.25,
        maxZ: 15.0,
        coreH: 10.0,
        canopyY: 5.15,
        maxTris: 50000,
    },
};

export const HERO_BUILDING_GLB_SPECS = Object.values(BUILDING_GLB_SPECS);

export const HERO_PROP_GLB_SPECS = [
    {
        id: 'modern-bus-shelter',
        url: '/models/modern_bus_shelter.glb',
        maxTris: 15000,
    },
    {
        id: 'ev-charging-kiosk',
        url: '/models/ev_charging_kiosk.glb',
        maxTris: 15000,
    },
] as const;

export const ALL_CITY_GLB_SPECS = [...HERO_BUILDING_GLB_SPECS, ...HERO_PROP_GLB_SPECS] as const;

export function resolveFacilityBuildingModelKey(archKind: FacilityArchKind, subType: PlaceSubType, width: number, height: number): BuildingGlbKey | null {
    switch (archKind) {
        case 'dining-bistro':
            return 'dining-bistro';
        case 'retail-shop':
            return subType === 'supermarket' || subType === 'departmental-store' ? 'supermarket-pavilion' : 'boutique-retail';
        case 'local-market':
            return 'boutique-retail';
        case 'theatre-hall':
        case 'cinema-marquee':
        case 'club-lounge':
            return 'theatre-cinema';
        case 'mall-atrium':
        case 'convention-hall':
            return subType === 'supermarket' || subType === 'departmental-store' ? 'supermarket-pavilion' : 'grand-mall';
        case 'hospital-tower':
        case 'clinic-pavilion':
            return 'medical-hospital';
        case 'civic-colonnade':
        case 'bank-classical':
        case 'library-rotunda':
        case 'museum-heritage':
        case 'academic-hall':
            return 'civic-classical';
        case 'apartment-midrise':
        case 'hotel-tower':
        case 'coastal-resort':
        case 'gated-enclave':
            return 'hotel-midrise';
        case 'suburban-villa':
        case 'spa-pavilion':
            return 'suburban-villa';
        case 'industrial-factory':
        case 'auto-service':
        case 'fire-hall':
            return 'industrial-warehouse';
        case 'rail-station':
        case 'transit-bay':
        case 'police-fort':
        case 'airport-hub':
            return 'transit-station';
        case 'it-campus':
            return 'skyline-tower';
        case 'highrise-tower':
            return 'skyline-tower';
        case 'corporate-glass':
            return height >= 24 || width >= 36 ? 'skyline-tower' : 'modern-office';
        case 'viewpoint-deck':
            return 'waterfront-observatory';
        case 'street-kiosk':
            if (subType === 'street-shop' || subType === 'street-food' || subType === 'juice-shop' || subType === 'tea-stall') {
                return width >= 10 ? 'dining-bistro' : 'boutique-retail';
            }
            return null;
        default:
            return null;
    }
}

export interface FittedBuildingMetrics {
    scale: [number, number, number];
    offsetZ: number;
    signY: number;
    signZ: number;
}

export function getFittedBuildingMetrics(modelKey: BuildingGlbKey, targetW: number, targetH: number, targetD: number): FittedBuildingMetrics {
    const spec = BUILDING_GLB_SPECS[modelKey];
    const sx = Math.max(0.25, targetW / spec.size[0]);
    const sy = Math.max(0.25, targetH / spec.size[1]);
    const sz = Math.max(0.25, targetD / spec.size[2]);
    const offsetZ = -((spec.minZ + spec.maxZ) * 0.5) * sz;
    const canopyTopY = spec.canopyY * sy;
    const wallFrontZ = (-spec.minZ) * sz + offsetZ;
    const canopyFrontZ = spec.maxZ * sz + offsetZ;
    const useUpperWall = targetH >= canopyTopY + 2.8 && targetH >= 11;
    return {
        scale: [sx, sy, sz],
        offsetZ,
        signY: useUpperWall ? Math.min(targetH - 1.35, canopyTopY + 1.55) : Math.min(targetH - 0.85, canopyTopY + 0.75),
        signZ: (useUpperWall ? wallFrontZ : canopyFrontZ) + 0.16,
    };
}

interface CachedTemplate {
    scene: THREE.Group;
    warmEmissives: THREE.MeshStandardMaterial[];
    cyanEmissives: THREE.MeshStandardMaterial[];
    beaconEmissives: THREE.MeshStandardMaterial[];
    curtainGlass: THREE.MeshStandardMaterial[];
    baseBeaconIntensity: number;
}

const loader = new GLTFLoader();
const templatePromises = new Map<string, Promise<CachedTemplate>>();
const templateResolved = new Map<string, CachedTemplate>();
let lastGlobalTemplateSync = -1;

function nameMatchesStructure(name: string): boolean {
    if (!name)
        return true;
    return !name.includes('Glass') && !name.includes('LED') && !name.includes('Cable');
}

function normalizeGeoForMerge(src: THREE.BufferGeometry, worldMatrix: THREE.Matrix4, wantUv: boolean): THREE.BufferGeometry {
    let g = src.index ? src.toNonIndexed() : src.clone();
    g.applyMatrix4(worldMatrix);
    if (!g.attributes.normal) {
        g.computeVertexNormals();
    }
    if (wantUv && !g.attributes.uv) {
        const count = g.attributes.position.count;
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const attr of Object.keys(g.attributes)) {
        if (attr !== 'position' && attr !== 'normal' && !(wantUv && attr === 'uv')) {
            g.deleteAttribute(attr);
        }
    }
    return g;
}

function configureTemplateMaterials(root: THREE.Group): CachedTemplate {
    const seenMats = new Set<THREE.Material>();
    const warmEmissives: THREE.MeshStandardMaterial[] = [];
    const cyanEmissives: THREE.MeshStandardMaterial[] = [];
    const beaconEmissives: THREE.MeshStandardMaterial[] = [];
    const curtainGlass: THREE.MeshStandardMaterial[] = [];

    root.updateMatrixWorld(true);
    const mergeBuckets = new Map<string, {
        mat: THREE.Material;
        cast: boolean;
        recv: boolean;
        wantUv: boolean;
        entries: { geo: THREE.BufferGeometry; matWorld: THREE.Matrix4 }[];
    }>();
    const unmergedNodes: THREE.Mesh[] = [];

    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh))
            return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        let isGlassOrEmissive = false;
        for (const m of mats) {
            if (!m)
                continue;
            const name = m.name || '';
            if (name.includes('Glass') || name.includes('LED') || name.includes('Beacon') || name.includes('ScreenUI') || name.includes('AmberBar') || name.includes('CrossRed')) {
                isGlassOrEmissive = true;
            }
            if (seenMats.has(m))
                continue;
            seenMats.add(m);
            if (!(m instanceof THREE.MeshStandardMaterial))
                continue;

            if (name.includes('CurtainGlass')) {
                m.envMapIntensity = Math.max(m.envMapIntensity, 1.35);
                curtainGlass.push(m);
            }
            else if (name.includes('Beacon')) {
                beaconEmissives.push(m);
            }
            else if (name.includes('CyanLED') || name.includes('EmeraldLED') || name.includes('ScreenUI') || name.includes('CrossRed')) {
                cyanEmissives.push(m);
            }
            else if (name.includes('WarmLED') || name.includes('AmberBar')) {
                warmEmissives.push(m);
            }
            else if (m.metalness >= 0.45) {
                m.envMapIntensity = Math.max(m.envMapIntensity, 1.15);
            }
            if (m.map) {
                m.map.anisotropy = 4;
            }
        }
        const geo = obj.geometry;
        if (geo && !geo.boundingBox)
            geo.computeBoundingBox();
        const bb = geo?.boundingBox;
        const maxExtent = bb ? Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) : 4;
        const recv = !isGlassOrEmissive;
        const cast = !isGlassOrEmissive && nameMatchesStructure(obj.name) && maxExtent >= 0.9;
        obj.receiveShadow = recv;
        obj.castShadow = cast;
        if (!Array.isArray(obj.material) && obj.material && geo?.attributes?.position) {
            const mat = obj.material;
            const wantUv = Boolean((mat as THREE.MeshStandardMaterial).map || (mat as THREE.MeshStandardMaterial).normalMap || (mat as THREE.MeshStandardMaterial).roughnessMap || (mat as THREE.MeshStandardMaterial).emissiveMap) && Boolean(geo.attributes.uv);
            const key = `${mat.uuid}|${cast ? 1 : 0}|${recv ? 1 : 0}|${wantUv ? 1 : 0}`;
            let b = mergeBuckets.get(key);
            if (!b) {
                b = { mat, cast, recv, wantUv, entries: [] };
                mergeBuckets.set(key, b);
            }
            b.entries.push({ geo, matWorld: obj.matrixWorld.clone() });
        }
        else {
            unmergedNodes.push(obj);
        }
    });

    if (mergeBuckets.size > 0 && unmergedNodes.length === 0) {
        const mergedGroup = new THREE.Group();
        mergedGroup.name = root.name;
        for (const bucket of mergeBuckets.values()) {
            const normGeos = bucket.entries.map((e) => normalizeGeoForMerge(e.geo, e.matWorld, bucket.wantUv));
            const merged = normGeos.length === 1 ? normGeos[0] : mergeGeometries(normGeos, false);
            if (normGeos.length > 1) {
                normGeos.forEach((g) => g.dispose());
            }
            if (merged) {
                const m = new THREE.Mesh(merged, bucket.mat);
                m.castShadow = bucket.cast;
                m.receiveShadow = bucket.recv;
                mergedGroup.add(m);
            }
        }
        for (const bucket of mergeBuckets.values()) {
            for (const e of bucket.entries)
                e.geo.dispose();
        }
        const baseBeaconIntensity = beaconEmissives[0]?.emissiveIntensity ?? 1.8;
        return {
            scene: mergedGroup,
            warmEmissives,
            cyanEmissives,
            beaconEmissives,
            curtainGlass,
            baseBeaconIntensity,
        };
    }

    const baseBeaconIntensity = beaconEmissives[0]?.emissiveIntensity ?? 1.8;
    return {
        scene: root,
        warmEmissives,
        cyanEmissives,
        beaconEmissives,
        curtainGlass,
        baseBeaconIntensity,
    };
}

function loadGltfTemplate(url: string): Promise<CachedTemplate> {
    const cached = templatePromises.get(url);
    if (cached)
        return cached;
    const promise = new Promise<CachedTemplate>((resolve, reject) => {
        loader.load(url, (gltf) => {
            const tpl = configureTemplateMaterials(gltf.scene);
            templateResolved.set(url, tpl);
            resolve(tpl);
        }, undefined, (err) => {
            reject(err);
        });
    });
    templatePromises.set(url, promise);
    return promise;
}

function useGltfTemplateInstance(url: string): {
    instance: THREE.Group | null;
    template: CachedTemplate | null;
} {
    const [template, setTemplate] = useState<CachedTemplate | null>(() => templateResolved.get(url) ?? null);

    useEffect(() => {
        let active = true;
        const already = templateResolved.get(url);
        if (already) {
            setTemplate(already);
            return () => {
                active = false;
            };
        }
        loadGltfTemplate(url)
            .then((tpl) => {
            if (active)
                setTemplate(tpl);
        })
            .catch(() => {
        });
        return () => {
            active = false;
        };
    }, [url]);

    const instance = useMemo(() => (template ? template.scene.clone(true) : null), [template]);
    return { instance, template };
}

function syncTemplateAtmosphere(tpl: CachedTemplate, elapsed: number) {
    const night = liveAtmosphere.nightFactor;
    const warmLevel = 0.35 + night * 1.65;
    for (const m of tpl.warmEmissives) {
        m.emissiveIntensity = warmLevel;
    }
    const cyanLevel = 0.55 + night * 1.45;
    for (const m of tpl.cyanEmissives) {
        m.emissiveIntensity = cyanLevel;
    }
    const pulse = 0.65 + 0.35 * Math.sin(elapsed * 2.6);
    const beaconLevel = Math.max(0.4, night * tpl.baseBeaconIntensity * 1.35) * pulse;
    for (const m of tpl.beaconEmissives) {
        m.emissiveIntensity = beaconLevel;
    }
    for (const m of tpl.curtainGlass) {
        m.emissive.set('#fde68a');
        m.emissiveIntensity = 0.08 + night * 0.52;
    }
}

export function syncAllBuildingGltfAtmosphere(elapsed: number): void {
    if (elapsed - lastGlobalTemplateSync < 0.25)
        return;
    lastGlobalTemplateSync = elapsed;
    for (const tpl of templateResolved.values()) {
        syncTemplateAtmosphere(tpl, elapsed);
    }
}

interface CityGltfInstanceProps {
    url: string;
    position?: [number, number, number];
    rotation?: [number, number, number];
    scale?: number | [number, number, number];
}

function CityGltfAsset({ url, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }: CityGltfInstanceProps) {
    const { instance } = useGltfTemplateInstance(url);

    if (!instance)
        return null;

    return (<group position={position} rotation={rotation} scale={scale} dispose={null}>
      <primitive object={instance} dispose={null}/>
    </group>);
}

export function FittedBuildingGltfModel({ modelKey, targetW, targetH, targetD, position = [0, 0, 0], rotationY = 0, }: {
    modelKey: BuildingGlbKey;
    targetW: number;
    targetH: number;
    targetD: number;
    position?: [number, number, number];
    rotationY?: number;
}) {
    const spec = BUILDING_GLB_SPECS[modelKey];
    const metrics = useMemo(() => getFittedBuildingMetrics(modelKey, targetW, targetH, targetD), [modelKey, targetW, targetH, targetD]);
    return (<group position={position} rotation={[0, rotationY, 0]} dispose={null}>
      <CityGltfAsset url={spec.url} position={[0, 0, metrics.offsetZ]} scale={metrics.scale}/>
    </group>);
}

export function ModernOfficeBuildingModel({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1.22, }: {
    position?: [number, number, number];
    rotation?: [number, number, number];
    scale?: number;
}) {
    return (<CityGltfAsset url="/models/modern_office_building.glb" position={position} rotation={rotation} scale={scale}/>);
}

export function WaterfrontObservatoryModel({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 0.88, }: {
    position?: [number, number, number];
    rotation?: [number, number, number];
    scale?: number;
}) {
    return (<CityGltfAsset url="/models/waterfront_observatory.glb" position={position} rotation={rotation} scale={scale}/>);
}

export function ModernBusShelterModel({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, }: {
    position?: [number, number, number];
    rotation?: [number, number, number];
    scale?: number;
}) {
    return (<CityGltfAsset url="/models/modern_bus_shelter.glb" position={position} rotation={rotation} scale={scale}/>);
}

export function EvChargingKioskModel({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 0.84, }: {
    position?: [number, number, number];
    rotation?: [number, number, number];
    scale?: number;
}) {
    return (<CityGltfAsset url="/models/ev_charging_kiosk.glb" position={position} rotation={rotation} scale={scale}/>);
}
export function AirCargoTerminalModel({ targetW, targetH, targetD }: {
    targetW: number;
    targetH: number;
    targetD: number;
}) {
    const sx = Math.max(0.25, targetW / 42);
    const sy = Math.max(0.25, targetH / 16);
    const sz = Math.max(0.25, targetD / 60);
    return (<group scale={[sx, sy, sz]}>
      <CityGltfAsset url="/models/buildings/air_cargo_terminal.glb" position={[0, 0, 0]} scale={1}/>
    </group>);
}
