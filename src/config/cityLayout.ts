import {BASE_ROAD_WIDTH,CORE_STREET_CORRIDOR_WIDTH,streetWidth} from '../world/streetHierarchy';
import { circuitCentreline } from '../freecity/raceCircuit';
import { hasCivicLotOnBlock } from './civicLots';
import { BUILDING_DESTINATIONS, type DistrictId } from './destinations';
export const BLOCK_STEP = 120;
export const BLOCK_COORDS = [-480, -360, -240, -120, 0, 120, 240, 360, 480] as const;
export const ROAD_COORDS = [-540, -420, -300, -180, -60, 60, 180, 300, 420, 540] as const;
export const ROAD_WIDTH = BASE_ROAD_WIDTH;
export const STREET_CORRIDOR_WIDTH = CORE_STREET_CORRIDOR_WIDTH;
export const SIDEWALK_OUTER = 49;
export const PARCEL_HALF = 44;
export const SIDEWALK_HEIGHT = 0.2;
export const WORLD_MIN = -620;
export const WORLD_MAX = 620;
export const BEACH_START_Z = 528;
export const WATER_START_Z = 556;
export const BAYVIEW_ISLAND_CENTER: [
    number,
    number
] = [-300, 820];
export const BAYVIEW_ISLAND_RADIUS = 96;
export const HIGHWAY_Z = -180;
export const ARCH_CAUSEWAY_X = -300;
export const ARCH_CAUSEWAY_START_Z = 430;
export const ARCH_DECK_LAND_Z = 742;
export const ARCH_CAUSEWAY_END_Z = 760;
export const ARCH_RAIL_CLEAR_HALF = 7.8;
export function archCausewayHeight(z: number): number {
    const s = Math.max(0, Math.min(1, (z - ARCH_CAUSEWAY_START_Z) / (ARCH_DECK_LAND_Z - ARCH_CAUSEWAY_START_Z)));
    return 0.16 + 1.24 * s + 7.2 * Math.sin(Math.PI * s);
}
export const HIGHWAY_HEIGHT = 8.8;
export interface DistrictMeta {
    id: DistrictId;
    name: string;
    subtitle: string;
    mapColor: string;
}
export const DISTRICT_INFO: Record<DistrictId, DistrictMeta> = {
    downtown: {
        id: 'downtown',
        name: 'Downtown Core',
        subtitle: 'Corporate Financial Skyline & Central Plaza',
        mapColor: '#3b4e6b',
    },
    technology: {
        id: 'technology',
        name: 'Tech Corridor',
        subtitle: 'AI Labs, Innovation Campuses & Data Hubs',
        mapColor: '#245e6b',
    },
    residential: {
        id: 'residential',
        name: 'Midtown',
        subtitle: 'Brick Apartments, Corner Cafes & Green Streets',
        mapColor: '#5c4f44',
    },
    entertainment: {
        id: 'entertainment',
        name: 'Neon Mile & Arts',
        subtitle: 'Studios, Cinema Palace, Esports & Soundstages',
        mapColor: '#693c5e',
    },
    waterfront: {
        id: 'waterfront',
        name: 'Oceanfront & Marina',
        subtitle: 'Coastal Boardwalk, Resort Hotels & Bayview Causeway',
        mapColor: '#256b7d',
    },
    university: {
        id: 'university',
        name: 'Open University',
        subtitle: 'Academic Quad, Sandstone Library & Research Halls',
        mapColor: '#6b5a34',
    },
    industrial: {
        id: 'industrial',
        name: 'Harbor Industrial',
        subtitle: 'Container Yards, Warehouses & Freight Docks',
        mapColor: '#484d54',
    },
    suburbs: {
        id: 'suburbs',
        name: 'Palmwood Suburbs',
        subtitle: 'Detached Homes, Parks & Quiet Neighborhoods',
        mapColor: '#3b5741',
    },
};
export const NORTH_SOUTH_NAMES = new Map<number, string>([
    [-540, 'Westside Pkwy'],
    [-420, 'Cypress Ave'],
    [-300, 'Bayview Causeway'],
    [-180, 'Artisan Blvd'],
    [-60, 'West Meridian Ave'],
    [60, 'East Meridian Ave'],
    [180, 'Neon Mile Ave'],
    [300, 'Innovation Way'],
    [420, 'Campus Pkwy'],
    [540, 'East Perimeter Rd'],
]);
export const EAST_WEST_NAMES = new Map<number, string>([
    [-540, 'North Freight Rd'],
    [-420, 'Harbor Line St'],
    [-300, 'Foundry Blvd'],
    [-180, 'HWY 1 · Coast Line'],
    [-60, 'North Central St'],
    [60, 'Plaza Grand Blvd'],
    [180, 'Marquee Blvd'],
    [300, 'Academic Row'],
    [420, 'Ocean Drive'],
    [540, 'Boardwalk Access'],
]);
export function getDistrictAt(x: number, z: number): DistrictId {
    if (z > 425)
        return 'waterfront';
    const bx = Math.round(x / BLOCK_STEP) * BLOCK_STEP;
    const bz = Math.round(z / BLOCK_STEP) * BLOCK_STEP;
    if (bz >= 480)
        return 'waterfront';
    if ((bx >= 240 && bz === 360) || (bx >= 360 && bz >= 240 && bz <= 360))
        return 'university';
    if (bx >= -240 && bx <= 240 && bz >= 240 && bz <= 360)
        return 'entertainment';
    if (bx >= 240 && bz >= -120 && bz <= 120)
        return 'technology';
    if (bx >= -120 && bz <= -240)
        return 'industrial';
    if (bx <= -240 && bz <= -240)
        return 'suburbs';
    if (bx <= -240 && bz >= -120 && bz <= 360)
        return 'residential';
    return 'downtown';
}
export function getStreetLabelAt(x: number, z: number): string {
    if (x <= -575) {
        return x < -746 ? 'Mega-Airport Runways' : 'Mega-Airport Terminal Dr';
    }
    if (z > 550 && Math.abs(x - BAYVIEW_ISLAND_CENTER[0]) < 140) {
        return z > 720 ? 'Bayview Key Overlook' : 'Bayview Causeway Bridge';
    }
    let nearestX: number = ROAD_COORDS[0];
    let bestDx = Infinity;
    for (const rx of ROAD_COORDS) {
        const d = Math.abs(x - rx);
        if (d < bestDx) {
            bestDx = d;
            nearestX = rx;
        }
    }
    let nearestZ: number = ROAD_COORDS[0];
    let bestDz = Infinity;
    for (const rz of ROAD_COORDS) {
        const d = Math.abs(z - rz);
        if (d < bestDz) {
            bestDz = d;
            nearestZ = rz;
        }
    }
    const ns = NORTH_SOUTH_NAMES.get(nearestX) ?? 'City Avenue';
    const ew = EAST_WEST_NAMES.get(nearestZ) ?? 'Cross Street';
    if (bestDx < 18 && bestDz < 18)
        return `${ns} & ${ew}`;
    if (bestDx < 18)
        return ns;
    if (bestDz < 18)
        return ew;
    for (const dest of BUILDING_DESTINATIONS) {
        const dist = Math.hypot(x - dest.position[0], z - dest.position[2]);
        if (dist < 62)
            return `${dest.name} Plaza`;
    }
    return `Near ${ew}`;
}
export function hasLandmarkOnBlock(bx: number, bz: number): boolean {
    return (BUILDING_DESTINATIONS.some((d) => Math.abs(d.position[0] - bx) < 55 && Math.abs(d.position[2] - bz) < 55) || hasCivicLotOnBlock(bx, bz));
}
export const WEST_AIRPORT_BOUNDS = {
    minX: -1180,
    maxX: -576,
    minZ: -520,
    maxZ: 400,
} as const;
export const WEST_AIRPORT_BRIDGES = [-300, -180, 0, 180] as const;
export function getSurfaceHeight(x: number, z: number, currentY = 0): number {
    if (x >= 540 && x <= 616 && Math.abs(z) <= 9.2) {
        return 0.04;
    }
    if (x >= 608 && x <= 782 && z >= -152 && z <= 212) {
        return 0.06;
    }
    if (x >= -584 && x <= -540 && WEST_AIRPORT_BRIDGES.some((bz) => Math.abs(z - bz) <= 9.2)) {
        return 0.27;
    }
    if (x >= WEST_AIRPORT_BOUNDS.minX &&
        x <= WEST_AIRPORT_BOUNDS.maxX &&
        z >= WEST_AIRPORT_BOUNDS.minZ &&
        z <= WEST_AIRPORT_BOUNDS.maxZ) {
        if (x >= -746 && x <= -676 && z >= -145 && z <= 38) {
            return 0.095;
        }
        if (Math.abs(x + 1060) <= 20 || Math.abs(x + 930) <= 20) {
            return 0.072;
        }
        return 0.055;
    }
    if (Math.abs(z - HIGHWAY_Z) <= 8.2) {
        if (x >= 548 && x <= 608) {
            const t = (x - 548) / 60;
            if (currentY >= 0.4 || t < 0.35) {
                return 0.04 + t * (2.2 - 0.04);
            }
        }
        else if (x > 608 && x <= 910 && currentY >= 0.9) {
            return 2.2;
        }
        if (x >= -410 && x <= -310) {
            const t = (x + 410) / 100;
            if (currentY >= 1.2 || t < 0.35) {
                return 0.04 + t * (HIGHWAY_HEIGHT - 0.04);
            }
        }
        else if (x >= 310 && x <= 410) {
            const t = (410 - x) / 100;
            if (currentY >= 1.2 || t < 0.35) {
                return 0.04 + t * (HIGHWAY_HEIGHT - 0.04);
            }
        }
        else if (Math.abs(x) < 310 && currentY >= 3.2) {
            return HIGHWAY_HEIGHT;
        }
    }
    if (Math.abs(x - ARCH_CAUSEWAY_X) <= 12 && z >= ARCH_CAUSEWAY_START_Z && z < ARCH_DECK_LAND_Z) {
        return archCausewayHeight(z);
    }
    const dIsland = Math.hypot(x - BAYVIEW_ISLAND_CENTER[0], z - BAYVIEW_ISLAND_CENTER[1]);
    if (dIsland <= BAYVIEW_ISLAND_RADIUS) {
        const edgeT = Math.max(0, Math.min(1, (BAYVIEW_ISLAND_RADIUS - dIsland) / 18));
        return edgeT * 1.4;
    }
    if (z > 431) {
        if (z < 528)
            return 0.16;
        const beachT = Math.max(0, Math.min(1, (z - 528) / (WATER_START_Z - 528)));
        return 0.16 * (1 - beachT) - beachT * 0.4;
    }
    const inGridBounds = x >= -548 && x <= 548 && z >= -548 && z <= 428;
    const onRoadX = z >= -548 && z <= 428 && ROAD_COORDS.some((rx) => Math.abs(x - rx) <= streetWidth('north-south',rx) / 2);
    const onRoadZ = x >= -548 && x <= 548 && z <= 428 && ROAD_COORDS.some((rz) => Math.abs(z - rz) <= streetWidth('east-west',rz) / 2);
    if (onRoadX || onRoadZ) {
        return 0.04;
    }
    if (inGridBounds || (x >= -530 && x <= 530 && z >= -530 && z <= 410)) {
        return SIDEWALK_HEIGHT;
    }
    return 0.0;
}
export type VehicleClass = 'sports' | 'sedan' | 'suv' | 'motorcycle' | 'bicycle' | 'bus' | 'truck' | 'police' | 'drift' | 'ambulance';
export interface ParkedVehicleSpec {
    id: string;
    name: string;
    vehicleClass: VehicleClass;
    color: string;
    position: [
        number,
        number,
        number
    ];
    yaw: number;
}
export const INITIAL_PARKED_VEHICLES: ParkedVehicleSpec[] = [
    {
        id: 'car-downtown-apex',
        name: 'Apex GT Coupe',
        vehicleClass: 'sports',
        color: '#d93829',
        position: [-26, 0.04, 54.0],
        yaw: Math.PI / 2,
    },
    {
        id: 'car-downtown-viceroy',
        name: 'Viceroy Executive',
        vehicleClass: 'sedan',
        color: '#64748b',
        position: [28, 0.04, 54.0],
        yaw: -Math.PI / 2,
    },
    {
        id: 'car-downtown-police',
        name: 'OCPD Interceptor',
        vehicleClass: 'police',
        color: '#111827',
        position: [-54.0, 0.04, -22],
        yaw: 0,
    },
    {
        id: 'car-tech-suv',
        name: 'Ridgeback 4x4',
        vehicleClass: 'suv',
        color: '#2c5364',
        position: [306.0, 0.04, 24],
        yaw: 0,
    },
    {
        id: 'car-ent-bike',
        name: 'Strider R1 Superbike',
        vehicleClass: 'motorcycle',
        color: '#eab308',
        position: [-102, 0.04, 186.0],
        yaw: -Math.PI / 2,
    },
    {
        id: 'car-ent-sports',
        name: 'Solaris V8 Spyder',
        vehicleClass: 'sports',
        color: '#0ea5e9',
        position: [120, 0.04, 186.0],
        yaw: Math.PI / 2,
    },
    {
        id: 'car-uni-bus',
        name: 'Transit Coach',
        vehicleClass: 'bus',
        color: '#2563eb',
        position: [360, 0.04, 294.0],
        yaw: Math.PI / 2,
    },
    {
        id: 'car-ind-truck',
        name: 'Hauler 600 Freight',
        vehicleClass: 'truck',
        color: '#b45309',
        position: [120, 0.04, -306.0],
        yaw: -Math.PI / 2,
    },
    {
        id: 'car-waterfront-cruiser',
        name: 'Viceroy Coastal',
        vehicleClass: 'sports',
        color: '#f8fafc',
        position: [-270, 0.04, 414.0],
        yaw: Math.PI / 2,
    },
    {
        id: 'car-suburbs-suv',
        name: 'Ridgeback Touring',
        vehicleClass: 'suv',
        color: '#3f6212',
        position: [-360, 0.04, -294.0],
        yaw: Math.PI / 2,
    },
    {
        id: 'car-raceway-drift-1',
        name: 'Kuroi RX-7 Drift Spec',
        vehicleClass: 'drift',
        color: '#f97316',
        position: [645, 0.06, -80],
        yaw: Math.PI,
    },
    {
        id: 'car-raceway-drift-2',
        name: 'Apex S15 Drift Pro',
        vehicleClass: 'drift',
        color: '#06b6d4',
        position: [659, 0.06, -80],
        yaw: Math.PI,
    },
    {
        id: 'car-downtown-drift',
        name: 'Solaris Drift Coupe',
        vehicleClass: 'drift',
        color: '#a855f7',
        position: [54, 0.04, 148],
        yaw: 0,
    },
    {
        id: 'car-raceway-bike',
        name: 'Apex GP-1000 Superbike',
        vehicleClass: 'motorcycle',
        color: '#ef4444',
        position: [646, 0.06, -40],
        yaw: Math.PI,
    },
    {
        id: 'car-palmwood-bike',
        name: 'Valkyrie 900R Moto',
        vehicleClass: 'motorcycle',
        color: '#22d3ee',
        position: [-206, 0.04, -294],
        yaw: Math.PI / 2,
    },
    {
        id: 'car-downtown-cycle',
        name: 'Trail Cycle',
        vehicleClass: 'bicycle',
        color: '#10b981',
        position: [-74, 0.04, 54],
        yaw: Math.PI / 2,
    },
    {
        id: 'car-uni-cycle',
        name: 'Campus Cruiser Cycle',
        vehicleClass: 'bicycle',
        color: '#f59e0b',
        position: [294, 0.04, 326],
        yaw: 0,
    },
    {
        id: 'car-raceway-cycle',
        name: 'Aero Track Cycle',
        vehicleClass: 'bicycle',
        color: '#ec4899',
        position: [658, 0.06, -40],
        yaw: Math.PI,
    },
    {
        id: 'car-hospital-van-1',
        name: 'FreeCity Medivac Van',
        vehicleClass: 'ambulance',
        color: '#ffffff',
        position: [-450, 0.04, -424],
        yaw: Math.PI / 2,
    },
    {
        id: 'car-hospital-van-2',
        name: 'Apex Trauma Hospital Van',
        vehicleClass: 'ambulance',
        color: '#ffffff',
        position: [-54, 0.04, -120],
        yaw: 0,
    },
    {
        id: 'car-raceway-ambulance',
        name: 'Trackside Medical Van',
        vehicleClass: 'ambulance',
        color: '#ffffff',
        position: [700, 0.06, 100],
        yaw: Math.PI,
    },
];
export const RACEWAY_CENTER: readonly [
    number,
    number
] = [695, 30];
export const RACEWAY_PENINSULA_BOUNDS = {
    minX: 608,
    maxX: 782,
    minZ: -152,
    maxZ: 212,
} as const;
export const RACEWAY_ACCESS_LINK = {
    minX: 540,
    maxX: 616,
    minZ: -9,
    maxZ: 9,
} as const;
export const RACEWAY_CONTROL_POINTS: readonly [
    number,
    number
][] = [
    [638, 128],
    [638, 25],
    [638, -74],
    [656, -124],
    [712, -128],
    [756, -92],
    [744, -18],
    [728, 36],
    [756, 102],
    [746, 168],
    [694, 186],
    [646, 164],
];
export function getRacewayLoopPoints(_subdivisions = 12): [
    number,
    number
][] {
    return circuitCentreline(3) as [number, number][];
}
export const OPEN_CITY_COAST_CTRL: readonly [
    number,
    number
][] = [
    [-550, -420],
    [-545, -565],
    [-420, -610],
    [-180, -622],
    [80, -618],
    [360, -605],
    [575, -565],
    [612, -380],
    [596, -180],
    [618, 40],
    [598, 280],
    [582, 470],
    [440, 560],
    [260, 548],
    [90, 544],
    [-120, 560],
    [-320, 565],
    [-505, 545],
    [-552, 420],
    [-554, 180],
    [-550, -80],
    [-554, -260],
];
export function sampleSmoothCoastline(pts: readonly [
    number,
    number
][] = OPEN_CITY_COAST_CTRL, subdivisions = 4): [
    number,
    number
][] {
    const n = pts.length;
    const out: [
        number,
        number
    ][] = [];
    for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n];
        const p1 = pts[i];
        const p2 = pts[(i + 1) % n];
        const p3 = pts[(i + 2) % n];
        for (let s = 0; s < subdivisions; s++) {
            const t = s / subdivisions;
            const t2 = t * t;
            const t3 = t2 * t;
            const x = 0.5 *
                (2 * p1[0] +
                    (-p0[0] + p2[0]) * t +
                    (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
                    (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
            const z = 0.5 *
                (2 * p1[1] +
                    (-p0[1] + p2[1]) * t +
                    (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
                    (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
            out.push([x, z]);
        }
    }
    return out;
}
export const OFFSHORE_ISLETS: readonly {
    x: number;
    z: number;
    r: number;
}[] = [
    { x: 470, z: 855, r: 54 },
    { x: 295, z: 915, r: 34 },
    { x: -10, z: 895, r: 22 },
];

