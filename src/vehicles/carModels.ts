import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { VehicleClass } from '../config/cityLayout';

export type CarModelFile =
    | 'executive-sedan.glb'
    | 'sport-sedan.glb'
    | 'luxury-limousine.glb'
    | 'boxy-off-roader.glb'
    | 'luxury-suv.glb'
    | 'rear-engine-sports-coupe.glb'
    | 'grand-tourer.glb'
    | 'muscle-coupe.glb'
    | 'hot-hatchback.glb'
    | 'retro-city-car.glb'
    | 'electric-fastback.glb'
    | 'mid-engine-supercar.glb';

export interface CarModelEntry {
    file: CarModelFile;
    label: string;
}

export const ALL_CAR_MODEL_FILES: readonly CarModelFile[] = [
    'executive-sedan.glb',
    'sport-sedan.glb',
    'luxury-limousine.glb',
    'boxy-off-roader.glb',
    'luxury-suv.glb',
    'rear-engine-sports-coupe.glb',
    'grand-tourer.glb',
    'muscle-coupe.glb',
    'hot-hatchback.glb',
    'retro-city-car.glb',
    'electric-fastback.glb',
    'mid-engine-supercar.glb',
];

export const CAR_MODEL_BY_CLASS: Partial<Record<VehicleClass, CarModelEntry>> = {
    sedan: { file: 'executive-sedan.glb', label: 'Executive Sedan' },
    suv: { file: 'luxury-suv.glb', label: 'Luxury SUV' },
    sports: { file: 'mid-engine-supercar.glb', label: 'Mid-Engine Supercar' },
    drift: { file: 'rear-engine-sports-coupe.glb', label: 'Rear-Engine Sports Coupe' },
    police: { file: 'sport-sedan.glb', label: 'Sport Sedan Interceptor' },
};

export const CAR_MODEL_VARIANTS_BY_CLASS: Partial<Record<VehicleClass, readonly CarModelFile[]>> = {
    sedan: [
        'executive-sedan.glb',
        'sport-sedan.glb',
        'electric-fastback.glb',
        'hot-hatchback.glb',
        'retro-city-car.glb',
        'luxury-limousine.glb',
    ],
    suv: ['luxury-suv.glb', 'boxy-off-roader.glb'],
    sports: ['mid-engine-supercar.glb', 'grand-tourer.glb'],
    drift: ['rear-engine-sports-coupe.glb', 'muscle-coupe.glb'],
    police: ['sport-sedan.glb'],
};

export const CAR_MODEL_BY_VEHICLE_ID: Readonly<Record<string, CarModelFile>> = {
    'car-downtown-apex': 'mid-engine-supercar.glb',
    'car-downtown-viceroy': 'executive-sedan.glb',
    'car-downtown-police': 'sport-sedan.glb',
    'car-tech-suv': 'boxy-off-roader.glb',
    'car-ent-sports': 'grand-tourer.glb',
    'car-waterfront-cruiser': 'grand-tourer.glb',
    'car-suburbs-suv': 'luxury-suv.glb',
    'car-raceway-drift-1': 'rear-engine-sports-coupe.glb',
    'car-raceway-drift-2': 'muscle-coupe.glb',
    'car-downtown-drift': 'rear-engine-sports-coupe.glb',
    'meridian-viceroy-lwb': 'executive-sedan.glb',
    'meridian-consul-chauffeur': 'luxury-limousine.glb',
    'meridian-sovereign-suv': 'luxury-suv.glb',
    'meridian-terrane-sport': 'boxy-off-roader.glb',
    'meridian-apex-gt': 'mid-engine-supercar.glb',
    'meridian-corsa-spyder': 'grand-tourer.glb',
    'meridian-lumen-e': 'electric-fastback.glb',
    'meridian-lumen-e-suv': 'hot-hatchback.glb',
    'meridian-noir-edition': 'muscle-coupe.glb',
    'meridian-tempest-rs': 'rear-engine-sports-coupe.glb',
    'service-taxi': 'executive-sedan.glb',
    'service-ev-charger': 'electric-fastback.glb',
};

function fileToUrl(file: CarModelFile): string {
    const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
    return `${base}models/cars/${file}`;
}

export function carModelUrl(vehicleClass: VehicleClass): string | null {
    const entry = CAR_MODEL_BY_CLASS[vehicleClass];
    return entry ? fileToUrl(entry.file) : null;
}

export function resolveCarModelUrl(
    vehicleClass: VehicleClass,
    options?: {
        vehicleId?: string;
        variantIndex?: number;
        modelFile?: CarModelFile;
    },
): string | null {
    if (options?.modelFile)
        return fileToUrl(options.modelFile);
    if (options?.vehicleId && CAR_MODEL_BY_VEHICLE_ID[options.vehicleId]) {
        return fileToUrl(CAR_MODEL_BY_VEHICLE_ID[options.vehicleId]);
    }
    const variants = CAR_MODEL_VARIANTS_BY_CLASS[vehicleClass];
    if (variants && variants.length > 0 && options?.variantIndex !== undefined) {
        const idx = Math.abs(Math.trunc(options.variantIndex)) % variants.length;
        return fileToUrl(variants[idx]);
    }
    return carModelUrl(vehicleClass);
}

const gltfLoader = new GLTFLoader();
const templateCache = new Map<string, Promise<THREE.Group | null>>();
const resolvedTemplates = new Map<string, THREE.Group | null>();
const MAX_CONCURRENT_GLB_LOADS = 2;
let activeGlbLoads = 0;
const loadWaitQueue: Array<() => void> = [];

function acquireGlbLoadSlot(): Promise<void> {
    if (activeGlbLoads < MAX_CONCURRENT_GLB_LOADS) {
        activeGlbLoads += 1;
        return Promise.resolve();
    }
    return new Promise((resolve) => {
        loadWaitQueue.push(() => {
            activeGlbLoads += 1;
            resolve();
        });
    });
}

function releaseGlbLoadSlot(): void {
    activeGlbLoads = Math.max(0, activeGlbLoads - 1);
    const next = loadWaitQueue.shift();
    if (next)
        setTimeout(next, 16);
}

export function loadCarTemplate(url: string): Promise<THREE.Group | null> {
    let pending = templateCache.get(url);
    if (!pending) {
        pending = acquireGlbLoadSlot()
            .then(() => gltfLoader.loadAsync(url))
            .then((gltf) => {
            const scene = gltf.scene as THREE.Group;
            resolvedTemplates.set(url, scene);
            return scene;
        })
            .catch((err: unknown) => {
            console.warn(`[carModels] Could not load ${url}; using procedural body.`, err);
            resolvedTemplates.set(url, null);
            return null;
        })
            .finally(() => {
            releaseGlbLoadSlot();
        });
        templateCache.set(url, pending);
    }
    return pending;
}

export function useCarTemplate(url: string | null): THREE.Group | null {
    const [loaded, setLoaded] = useState<{
        url: string;
        group: THREE.Group | null;
    } | null>(() => (url && resolvedTemplates.has(url) ? { url, group: resolvedTemplates.get(url) ?? null } : null));
    useEffect(() => {
        if (!url)
            return;
        if (resolvedTemplates.has(url)) {
            setLoaded({ url, group: resolvedTemplates.get(url) ?? null });
            return;
        }
        let alive = true;
        loadCarTemplate(url).then((group) => {
            if (alive)
                setLoaded({ url, group });
        });
        return () => {
            alive = false;
        };
    }, [url]);
    if (!url)
        return null;
    if (resolvedTemplates.has(url))
        return resolvedTemplates.get(url) ?? null;
    if (!loaded || loaded.url !== url)
        return null;
    return loaded.group;
}

export interface CarWheelRig {
    node: THREE.Object3D;
    facing: number;
    spinSign: 1 | -1;
    steers: boolean;
}

export interface CarInstanceBounds {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
}

export interface CarInstance {
    root: THREE.Object3D;
    wheels: CarWheelRig[];
    steeringWheel: {
        node: THREE.Object3D;
        base: THREE.Quaternion;
    } | null;
    headlightMats: THREE.MeshStandardMaterial[];
    taillightMats: THREE.MeshStandardMaterial[];
    amberMats: THREE.MeshStandardMaterial[];
    ownedMaterials: THREE.Material[];
    bounds: CarInstanceBounds;
}

const WHEEL_ORDER = ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'] as const;

export function instantiateCarModel(
    template: THREE.Object3D,
    paint: THREE.Color,
    dirtFrac: number,
    castShadow: boolean,
): CarInstance {
    const root = template.clone(true);
    const ownedMaterials: THREE.Material[] = [];
    const paintClones = new Map<string, THREE.Material>();
    const lightClones = new Map<string, THREE.MeshStandardMaterial>();
    const headlightMats: THREE.MeshStandardMaterial[] = [];
    const taillightMats: THREE.MeshStandardMaterial[] = [];
    const amberMats: THREE.MeshStandardMaterial[] = [];
    const dirtColor = new THREE.Color('#6b5a43');
    const paintTint = paint.clone().lerp(dirtColor, Math.min(0.62, dirtFrac * 0.62));
    const accentTint = paint.clone().offsetHSL(0, 0, paint.getHSL({ h: 0, s: 0, l: 0 }).l < 0.25 ? 0.22 : -0.18).lerp(dirtColor, Math.min(0.55, dirtFrac * 0.55));
    let paintOrder = 0;

    root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh)
            return;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = castShadow;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const next = materials.map((mat) => {
            if (mat.name.startsWith('Paint')) {
                let clone = paintClones.get(mat.uuid);
                if (!clone) {
                    clone = mat.clone();
                    paintClones.set(mat.uuid, clone);
                    ownedMaterials.push(clone);
                    const isPrimary = paintOrder === 0;
                    paintOrder++;
                    const std = clone as THREE.MeshStandardMaterial;
                    std.color.copy(isPrimary ? paintTint : accentTint);
                    std.roughness = 0.16 + dirtFrac * 0.66;
                    if ('clearcoat' in std) {
                        const physical = std as THREE.MeshPhysicalMaterial;
                        physical.clearcoat = castShadow ? Math.max(0, 1 - dirtFrac * 0.9) : 0;
                        physical.clearcoatRoughness = 0.05 + dirtFrac * 0.6;
                    }
                }
                return clone;
            }
            if (mat.name === 'LED' || mat.name === 'Projector' || mat.name === 'Bulb' || mat.name === 'LED_Red' || mat.name === 'Lamp_Red' || mat.name === 'Lamp_Amber') {
                let lClone = lightClones.get(mat.uuid);
                if (!lClone) {
                    lClone = mat.clone() as THREE.MeshStandardMaterial;
                    lightClones.set(mat.uuid, lClone);
                    ownedMaterials.push(lClone);
                    if (mat.name === 'LED_Red' || mat.name === 'Lamp_Red') {
                        taillightMats.push(lClone);
                    }
                    else if (mat.name === 'Lamp_Amber') {
                        amberMats.push(lClone);
                    }
                    else {
                        headlightMats.push(lClone);
                    }
                }
                return lClone;
            }
            return mat;
        });
        mesh.material = Array.isArray(mesh.material) ? next : next[0];
    });

    const box = new THREE.Box3().setFromObject(root);
    const bounds: CarInstanceBounds = Number.isFinite(box.min.x) && !box.isEmpty()
        ? {
            minX: box.min.x,
            maxX: box.max.x,
            minY: box.min.y,
            maxY: box.max.y,
            minZ: box.min.z,
            maxZ: box.max.z,
        }
        : { minX: -1.0, maxX: 1.0, minY: 0, maxY: 1.6, minZ: -2.2, maxZ: 2.2 };

    const wheels: CarWheelRig[] = [];
    for (const name of WHEEL_ORDER) {
        const node = root.getObjectByName(name);
        if (!node)
            continue;
        node.rotation.reorder('YXZ');
        wheels.push({
            node,
            facing: node.rotation.y,
            spinSign: name.endsWith('R') ? -1 : 1,
            steers: name.startsWith('Wheel_F'),
        });
    }

    const steerNode = root.getObjectByName('Steering_Wheel');
    const steeringWheel = steerNode ? { node: steerNode, base: steerNode.quaternion.clone() } : null;

    return { root, wheels, steeringWheel, headlightMats, taillightMats, amberMats, ownedMaterials, bounds };
}

const AXIS_Z = new THREE.Vector3(0, 0, 1);
const tmpQuat = new THREE.Quaternion();

export function animateCarModel(
    instance: CarInstance,
    wheelSpin: number,
    steerAngle: number,
): void {
    for (const w of instance.wheels) {
        w.node.rotation.set(w.spinSign * wheelSpin, w.facing + (w.steers ? steerAngle : 0), 0);
    }
    if (instance.steeringWheel) {
        tmpQuat.setFromAxisAngle(AXIS_Z, -steerAngle * 2.5);
        instance.steeringWheel.node.quaternion.copy(instance.steeringWheel.base).multiply(tmpQuat);
    }
}
