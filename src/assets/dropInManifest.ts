export type DropInCategory = 'character' | 'tree' | 'hero-building' | 'vehicle' | 'prop';

export type AssetLoadStatus = 'available' | 'missing' | 'pending-review';

export interface AssetLodConfig {
    near: number;
    mid: number;
    far: number;
    maxTriangles: number;
}

export interface AssetCollisionConfig {
    kind: 'aabb' | 'capsule' | 'cylinder' | 'none';
    /** Approximate dimensions in metres: [radius, height] or [w, h, d]. */
    size: readonly number[];
}

export interface DropInAssetEntry {
    id: string;
    name: string;
    category: DropInCategory;
    /** Public URL relative to Vite root (served from public/). */
    url: string;
    /** Target real-world height/footprint in metres. */
    expectedHeightMeters: number;
    expectedFootprintMeters?: readonly [number, number];
    /** Existing city building/facility ID this asset maps to (if applicable). */
    targetBuildingId?: string;
    lod: AssetLodConfig;
    collision: AssetCollisionConfig;
    requiredClips?: readonly string[];
    materialMode: 'pbr' | 'alpha-cutout-foliage' | 'clearcoat-vehicle';
    license: string;
    attribution: string;
    status: AssetLoadStatus;
}

/**
 * Centralized manifest for FreeCity's drop-in GLB asset replacement pipeline.
 *
 * Status honesty rule:
 * - 'available': verified binary .glb exists in public/models/
 * - 'missing':   expected drop-in slot not yet supplied; procedural fallback active
 */
export const DROP_IN_ASSETS: readonly DropInAssetEntry[] = [
    // --- Hero Buildings (present on disk in public/models/) ---
    {
        id: 'hero-airport-terminal',
        name: 'Western Airport Terminal',
        category: 'hero-building',
        url: '/models/airport/airport-terminal.glb',
        expectedHeightMeters: 18,
        expectedFootprintMeters: [92, 42],
        targetBuildingId: 'airport-terminal',
        lod: { near: 90, mid: 240, far: 600, maxTriangles: 80000 },
        collision: { kind: 'aabb', size: [92, 18, 42] },
        materialMode: 'pbr',
        license: 'Project-owned (pre-existing repository asset)',
        attribution: 'Open City 3D repository',
        status: 'available',
    },
    {
        id: 'hero-commercial-mall',
        name: 'Grand Meridian Commercial Mall',
        category: 'hero-building',
        url: '/models/buildings/grand_mall_atrium.glb',
        expectedHeightMeters: 17.15,
        expectedFootprintMeters: [28.7, 28.04],
        targetBuildingId: 'fac-grand-meridian-complex',
        lod: { near: 70, mid: 180, far: 480, maxTriangles: 50000 },
        collision: { kind: 'aabb', size: [28.7, 17.15, 28.04] },
        materialMode: 'pbr',
        license: 'Project-owned (repository Blender GLB)',
        attribution: 'Open City 3D repository',
        status: 'available',
    },
    {
        id: 'hero-landmark-observatory',
        name: 'Waterfront Observatory Landmark',
        category: 'hero-building',
        url: '/models/waterfront_observatory.glb',
        expectedHeightMeters: 19.6,
        expectedFootprintMeters: [28.0, 20.7],
        targetBuildingId: 'waterfront-observatory',
        lod: { near: 80, mid: 210, far: 520, maxTriangles: 50000 },
        collision: { kind: 'aabb', size: [28.0, 19.6, 20.7] },
        materialMode: 'pbr',
        license: 'Project-owned (repository Blender GLB)',
        attribution: 'Open City 3D repository',
        status: 'available',
    },
    {
        id: 'hero-office-tower',
        name: 'Modern Office Building',
        category: 'hero-building',
        url: '/models/modern_office_building.glb',
        expectedHeightMeters: 19.69,
        expectedFootprintMeters: [18.4, 15.55],
        targetBuildingId: 'office--480--240',
        lod: { near: 70, mid: 190, far: 500, maxTriangles: 50000 },
        collision: { kind: 'aabb', size: [18.4, 19.69, 15.55] },
        materialMode: 'pbr',
        license: 'Project-owned (repository Blender GLB)',
        attribution: 'Open City 3D repository',
        status: 'available',
    },
    {
        id: 'hero-civic-facility',
        name: 'Civic Classical Palace',
        category: 'hero-building',
        url: '/models/buildings/civic_classical_palace.glb',
        expectedHeightMeters: 19.3,
        expectedFootprintMeters: [26.0, 22.1],
        targetBuildingId: 'fac-municipal-corp',
        lod: { near: 75, mid: 200, far: 500, maxTriangles: 50000 },
        collision: { kind: 'aabb', size: [26.0, 19.3, 22.1] },
        materialMode: 'pbr',
        license: 'Project-owned (repository Blender GLB)',
        attribution: 'Open City 3D repository',
        status: 'available',
    },

    // --- Rigged Humanoid Characters (drop-in slots; fallback active until supplied) ---
    {
        id: 'char-player-default',
        name: 'Istra — Echo of Glasshouse (Rigged Player Avatar)',
        category: 'character',
        url: '/models/characters/player.glb',
        expectedHeightMeters: 1.76,
        lod: { near: 20, mid: 55, far: 120, maxTriangles: 200000 },
        collision: { kind: 'capsule', size: [0.32, 1.76] },
        requiredClips: ['idle', 'walk', 'run'],
        materialMode: 'pbr',
        license: 'User-supplied asset (istra-echo-of-glasshouse-animated.glb)',
        attribution: 'Supplied by repository owner',
        status: 'available',
    },
    {
        id: 'char-npc-civilian-a',
        name: 'Casual Walker (CC0 Rigged Pedestrian)',
        category: 'character',
        url: '/models/characters/civilian_a.glb',
        expectedHeightMeters: 1.74,
        lod: { near: 18, mid: 48, far: 110, maxTriangles: 32000 },
        collision: { kind: 'capsule', size: [0.3, 1.74] },
        requiredClips: ['idle', 'walk'],
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/casual-walker',
        status: 'available',
    },

    // --- Branching Botanical Trees (downloaded CC0 GLBs from tevy.dev) ---
    {
        id: 'tree-oak',
        name: 'Plane Tree — Urban Broadleaf (CC0)',
        category: 'tree',
        url: '/models/trees/oak_tree.glb',
        expectedHeightMeters: 10.5,
        lod: { near: 40, mid: 120, far: 300, maxTriangles: 40000 },
        collision: { kind: 'cylinder', size: [0.45, 3.2] },
        materialMode: 'alpha-cutout-foliage',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/plane-tree',
        status: 'available',
    },
    {
        id: 'tree-palm',
        name: 'Mature Italian Cypress — Coastal Substitution (CC0)',
        category: 'tree',
        url: '/models/trees/palm_tree.glb',
        expectedHeightMeters: 12.0,
        lod: { near: 45, mid: 130, far: 320, maxTriangles: 32000 },
        collision: { kind: 'cylinder', size: [0.38, 4.5] },
        materialMode: 'alpha-cutout-foliage',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/italian-cypress-mature',
        status: 'available',
    },
    {
        id: 'tree-pine',
        name: 'Scots Pine (CC0)',
        category: 'tree',
        url: '/models/trees/pine_tree.glb',
        expectedHeightMeters: 12.5,
        lod: { near: 40, mid: 120, far: 300, maxTriangles: 52000 },
        collision: { kind: 'cylinder', size: [0.4, 3.6] },
        materialMode: 'alpha-cutout-foliage',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/scots-pine',
        status: 'available',
    },

    // --- Additional CC0 Rigged NPCs (tevy.dev) ---
    {
        id: 'char-npc-dog-walker',
        name: 'Dog Walker (CC0 Rigged NPC)',
        category: 'character',
        url: '/models/characters/dog_walker.glb',
        expectedHeightMeters: 1.74,
        lod: { near: 18, mid: 48, far: 110, maxTriangles: 32000 },
        collision: { kind: 'capsule', size: [0.3, 1.74] },
        requiredClips: ['idle', 'walk'],
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/dog-walker',
        status: 'available',
    },
    {
        id: 'char-npc-road-worker',
        name: 'Road Worker (CC0 Rigged NPC)',
        category: 'character',
        url: '/models/characters/road_worker.glb',
        expectedHeightMeters: 1.78,
        lod: { near: 18, mid: 48, far: 110, maxTriangles: 32000 },
        collision: { kind: 'capsule', size: [0.32, 1.78] },
        requiredClips: ['idle', 'walk'],
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/road-worker',
        status: 'available',
    },
    {
        id: 'char-npc-cyclist',
        name: 'Cyclist (CC0 Rigged NPC)',
        category: 'character',
        url: '/models/characters/cyclist.glb',
        expectedHeightMeters: 1.75,
        lod: { near: 18, mid: 48, far: 110, maxTriangles: 32000 },
        collision: { kind: 'capsule', size: [0.3, 1.75] },
        requiredClips: ['idle', 'walk'],
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/cyclist',
        status: 'available',
    },

    // --- Additional CC0 Hero Buildings & Kiosks (tevy.dev) ---
    {
        id: 'hero-apartment-block',
        name: 'Apartment Block (CC0)',
        category: 'hero-building',
        url: '/models/buildings/apartment_block.glb',
        expectedHeightMeters: 18.0,
        lod: { near: 70, mid: 180, far: 480, maxTriangles: 60000 },
        collision: { kind: 'aabb', size: [22, 18, 16] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/apartment-block',
        status: 'available',
    },
    {
        id: 'hero-corner-shop-block',
        name: 'Corner Shop Block (CC0)',
        category: 'hero-building',
        url: '/models/buildings/corner_shop_block.glb',
        expectedHeightMeters: 11.5,
        lod: { near: 60, mid: 160, far: 420, maxTriangles: 20000 },
        collision: { kind: 'aabb', size: [18, 11.5, 16] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/corner-shop-block',
        status: 'available',
    },
    {
        id: 'hero-police-station-cc0',
        name: 'Police Station (CC0)',
        category: 'hero-building',
        url: '/models/buildings/police_station_cc0.glb',
        expectedHeightMeters: 11.0,
        lod: { near: 65, mid: 170, far: 440, maxTriangles: 24000 },
        collision: { kind: 'aabb', size: [22, 11, 18] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/police-station',
        status: 'available',
    },
    {
        id: 'prop-atm-kiosk',
        name: 'ATM Kiosk (CC0)',
        category: 'prop',
        url: '/models/buildings/atm_kiosk.glb',
        expectedHeightMeters: 2.8,
        lod: { near: 30, mid: 90, far: 220, maxTriangles: 10000 },
        collision: { kind: 'aabb', size: [2.2, 2.8, 2.0] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/atm-kiosk',
        status: 'available',
    },

    // --- Priority 1 CC0 Service & Emergency Vehicles (tevy.dev) ---
    {
        id: 'veh-city-bus',
        name: 'City Bus (CC0)',
        category: 'vehicle',
        url: '/models/vehicles/city_bus.glb',
        expectedHeightMeters: 3.15,
        lod: { near: 45, mid: 120, far: 280, maxTriangles: 45000 },
        collision: { kind: 'aabb', size: [2.55, 3.15, 11.8] },
        materialMode: 'clearcoat-vehicle',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/city-bus',
        status: 'available',
    },
    {
        id: 'veh-delivery-van',
        name: 'Delivery Van (CC0)',
        category: 'vehicle',
        url: '/models/vehicles/delivery_van.glb',
        expectedHeightMeters: 2.35,
        lod: { near: 40, mid: 110, far: 260, maxTriangles: 40000 },
        collision: { kind: 'aabb', size: [2.1, 2.35, 5.4] },
        materialMode: 'clearcoat-vehicle',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/delivery-van',
        status: 'available',
    },
    {
        id: 'veh-yellow-taxi',
        name: 'Yellow Taxi (CC0)',
        category: 'vehicle',
        url: '/models/vehicles/yellow_taxi.glb',
        expectedHeightMeters: 1.52,
        lod: { near: 40, mid: 110, far: 260, maxTriangles: 45000 },
        collision: { kind: 'aabb', size: [1.85, 1.52, 4.6] },
        materialMode: 'clearcoat-vehicle',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/yellow-taxi',
        status: 'available',
    },
    {
        id: 'veh-police-car',
        name: 'Police Car (CC0)',
        category: 'vehicle',
        url: '/models/vehicles/police_car.glb',
        expectedHeightMeters: 1.58,
        lod: { near: 40, mid: 110, far: 260, maxTriangles: 55000 },
        collision: { kind: 'aabb', size: [1.9, 1.58, 4.8] },
        materialMode: 'clearcoat-vehicle',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/police-car',
        status: 'available',
    },
    {
        id: 'veh-ambulance',
        name: 'Ambulance (CC0)',
        category: 'vehicle',
        url: '/models/vehicles/ambulance.glb',
        expectedHeightMeters: 2.65,
        lod: { near: 40, mid: 110, far: 260, maxTriangles: 45000 },
        collision: { kind: 'aabb', size: [2.25, 2.65, 6.2] },
        materialMode: 'clearcoat-vehicle',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/ambulance',
        status: 'available',
    },
    {
        id: 'veh-fire-engine',
        name: 'Fire Engine (CC0)',
        category: 'vehicle',
        url: '/models/vehicles/fire_engine.glb',
        expectedHeightMeters: 3.2,
        lod: { near: 45, mid: 120, far: 280, maxTriangles: 75000 },
        collision: { kind: 'aabb', size: [2.5, 3.2, 8.8] },
        materialMode: 'clearcoat-vehicle',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/fire-engine',
        status: 'available',
    },

    // --- Priority 1 CC0 Street & Traffic Infrastructure (tevy.dev) ---
    {
        id: 'prop-traffic-light',
        name: 'Traffic Light (CC0)',
        category: 'prop',
        url: '/models/props/traffic_light.glb',
        expectedHeightMeters: 5.6,
        lod: { near: 35, mid: 100, far: 240, maxTriangles: 8000 },
        collision: { kind: 'cylinder', size: [0.22, 5.6] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/traffic-light',
        status: 'available',
    },
    {
        id: 'prop-walk-signal',
        name: 'Walk Signal (CC0)',
        category: 'prop',
        url: '/models/props/walk_signal.glb',
        expectedHeightMeters: 3.2,
        lod: { near: 30, mid: 90, far: 220, maxTriangles: 6000 },
        collision: { kind: 'cylinder', size: [0.16, 3.2] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/walk-signal',
        status: 'available',
    },
    {
        id: 'prop-fire-hydrant',
        name: 'Fire Hydrant (CC0)',
        category: 'prop',
        url: '/models/props/fire_hydrant.glb',
        expectedHeightMeters: 0.82,
        lod: { near: 25, mid: 70, far: 160, maxTriangles: 8000 },
        collision: { kind: 'cylinder', size: [0.25, 0.82] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/fire-hydrant',
        status: 'available',
    },
    {
        id: 'prop-stop-sign',
        name: 'Stop Sign (CC0)',
        category: 'prop',
        url: '/models/props/stop_sign.glb',
        expectedHeightMeters: 2.5,
        lod: { near: 30, mid: 90, far: 210, maxTriangles: 6000 },
        collision: { kind: 'cylinder', size: [0.12, 2.5] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/stop-sign',
        status: 'available',
    },
    {
        id: 'prop-speed-limit-sign',
        name: 'Speed Limit Sign (CC0)',
        category: 'prop',
        url: '/models/props/speed_limit_sign.glb',
        expectedHeightMeters: 2.6,
        lod: { near: 30, mid: 90, far: 210, maxTriangles: 6000 },
        collision: { kind: 'cylinder', size: [0.12, 2.6] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/speed-limit-sign',
        status: 'available',
    },
    {
        id: 'prop-junction-cabinet',
        name: 'Junction Utility Cabinet (CC0)',
        category: 'prop',
        url: '/models/props/junction_cabinet.glb',
        expectedHeightMeters: 1.45,
        lod: { near: 25, mid: 80, far: 180, maxTriangles: 4000 },
        collision: { kind: 'aabb', size: [1.1, 1.45, 0.55] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/junction-cabinet',
        status: 'available',
    },
    {
        id: 'prop-parking-meter',
        name: 'Parking Meter (CC0)',
        category: 'prop',
        url: '/models/props/parking_meter.glb',
        expectedHeightMeters: 1.45,
        lod: { near: 25, mid: 70, far: 160, maxTriangles: 20000 },
        collision: { kind: 'cylinder', size: [0.14, 1.45] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/parking-meter',
        status: 'available',
    },
    {
        id: 'prop-road-barrier',
        name: 'Road Barrier (CC0)',
        category: 'prop',
        url: '/models/props/road_barrier.glb',
        expectedHeightMeters: 1.0,
        lod: { near: 30, mid: 90, far: 210, maxTriangles: 4000 },
        collision: { kind: 'aabb', size: [2.4, 1.0, 0.65] },
        materialMode: 'pbr',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/road-barrier',
        status: 'available',
    },

    // --- Priority 3 CC0 Urban Vegetation (tevy.dev) ---
    {
        id: 'tree-clipped-hedge',
        name: 'Clipped Hedge (CC0)',
        category: 'tree',
        url: '/models/trees/clipped_hedge.glb',
        expectedHeightMeters: 1.05,
        lod: { near: 30, mid: 90, far: 220, maxTriangles: 6000 },
        collision: { kind: 'aabb', size: [2.2, 1.05, 0.8] },
        materialMode: 'alpha-cutout-foliage',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/clipped-hedge-straight',
        status: 'available',
    },
    {
        id: 'tree-juniper-shrub',
        name: 'Juniper Shrub (CC0)',
        category: 'tree',
        url: '/models/trees/juniper_shrub.glb',
        expectedHeightMeters: 1.15,
        lod: { near: 30, mid: 90, far: 220, maxTriangles: 20000 },
        collision: { kind: 'cylinder', size: [0.8, 1.15] },
        materialMode: 'alpha-cutout-foliage',
        license: 'CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)',
        attribution: 'tevy.dev — https://tevy.dev/models/juniper-shrub',
        status: 'available',
    },
];

export function getDropInAsset(id: string): DropInAssetEntry | undefined {
    return DROP_IN_ASSETS.find((entry) => entry.id === id);
}

export function getMissingDropInAssets(): DropInAssetEntry[] {
    return DROP_IN_ASSETS.filter((entry) => entry.status === 'missing');
}

export function getAvailableDropInAssets(): DropInAssetEntry[] {
    return DROP_IN_ASSETS.filter((entry) => entry.status === 'available');
}
