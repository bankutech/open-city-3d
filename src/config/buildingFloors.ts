import type { CityPlace } from '../config/cityPlaces';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { LANDMARK_PROGRAMS } from '../interiors/landmarks/landmarkPrograms';
export const DREAM_HOUSE_MIN_FLOOR = 1;
export const DREAM_HOUSE_MAX_FLOOR = 144;
export const DREAM_HOUSE_FLOOR_LIST: readonly number[] = Array.from({ length: DREAM_HOUSE_MAX_FLOOR }, (_, i) => i + 1);
export function clampDreamHouseFloor(floor: number): number {
    if (!Number.isFinite(floor))
        return 1;
    return Math.max(DREAM_HOUSE_MIN_FLOOR, Math.min(DREAM_HOUSE_MAX_FLOOR, Math.round(floor)));
}
export interface DreamHouseFloorMeta {
    floor: number;
    wing: string;
    title: string;
    subtitle: string;
    accent: string;
    isHelipad?: boolean;
    isSkillLab?: boolean;
    isMainFoyer?: boolean;
}
const WING_TIERS: {
    min: number;
    max: number;
    wing: string;
    roles: string[];
    accent: string;
}[] = [
    {
        min: 2,
        max: 9,
        wing: 'AI & Robotics Wing',
        roles: ['Neural Training Lab', 'Inference Node', 'Autonomous Nav Bay', 'Vision Cluster'],
        accent: '#22d3ee',
    },
    {
        min: 10,
        max: 19,
        wing: 'Full-Stack Engineering Tiers',
        roles: ['Frontend Systems Suite', 'API Mesh Studio', 'Edge Gateway Loft', 'Query Engine Lab'],
        accent: '#38bdf8',
    },
    {
        min: 20,
        max: 24,
        wing: 'Media & Acoustic Studios',
        roles: ['Acoustics Lab', 'Spatial Render Studio', 'Broadcast Mix Room', 'Hardware Prototype Bay'],
        accent: '#a78bfa',
    },
    {
        min: 26,
        max: 49,
        wing: 'Visiting Fellows Residences',
        roles: ['Fellows Sky Suite', 'Research Reading Atrium', 'Private Study Loft', 'Lounge Conservatory'],
        accent: '#34d399',
    },
    {
        min: 50,
        max: 89,
        wing: 'Pan-City Telemetry Towers',
        roles: ['City Twin Telemetry', 'Grid Analytics Deck', 'Transit Signal Hub', 'Climate Simulation Floor'],
        accent: '#f59e0b',
    },
    {
        min: 90,
        max: 143,
        wing: 'Strato Horizon & Penthouses',
        roles: ['Strato Observatory', 'Horizon Gallery', 'Executive Sky Residence', 'Private Cloud Atrium'],
        accent: '#fb7185',
    },
];
export function getDreamHouseFloorMeta(rawFloor: number): DreamHouseFloorMeta {
    const floor = clampDreamHouseFloor(rawFloor);
    if (floor === 1) {
        return {
            floor: 1,
            wing: 'Main Foyer',
            title: '1F · Showcase Lobby & Honours',
            subtitle: 'Hologram atrium, 5 project galleries, awards & certifications',
            accent: '#ffc23a',
            isMainFoyer: true,
        };
    }
    if (floor === 25) {
        return {
            floor: 25,
            wing: 'Skill Trophy Labs',
            title: '25F · Executive Skill Museum',
            subtitle: 'Programming, Web Dev, AI/ML & Backend trophy rooms',
            accent: '#22d3ee',
            isSkillLab: true,
        };
    }
    if (floor === 30) {
        return {
            floor: 30,
            wing: 'Sky Terrace & Helipad',
            title: '30F · Sky Terrace & Helipad',
            subtitle: 'Open sky terrace, observation rail, AIR-1 helicopter pad & skyline views',
            accent: '#ffc23a',
            isHelipad: true,
        };
    }
    if (floor === 144) {
        return {
            floor: 144,
            wing: 'Pinnacle Crown Helipad',
            title: '144F · Pinnacle Sky Helipad',
            subtitle: 'Summit of the 144-floor tower · Direct helicopter launch & express return to 1F',
            accent: '#ffc23a',
            isHelipad: true,
        };
    }
    const tier = WING_TIERS.find((w) => floor >= w.min && floor <= w.max) ?? WING_TIERS[0];
    const role = tier.roles[(floor - tier.min) % tier.roles.length];
    return {
        floor,
        wing: tier.wing,
        title: `${floor}F · ${role}`,
        subtitle: `${tier.wing} · Accessible lift (1–144F) & fire stair exit to 1F`,
        accent: tier.accent,
    };
}
export interface BuildingFloorDirectory {
    buildingId: string;
    floors: number[];
    floorLabels: Record<number, string>;
    hasLift: boolean;
    hasStairs: boolean;
}
const EXACT_FLOOR_COUNTS_BY_ID: Record<string, {
    count: number;
    labels?: Record<number, string>;
}> = {
    'office--480--240': {
        count: 22,
        labels: { 1: 'Triple-Height Lobby & Turnstiles', 21: 'Executive Boardroom (21F)', 22: 'Rooftop Garden Terrace' },
    },
    'fac-meridian-corporate': { count: 24, labels: { 1: 'Corporate Lobby & Fountain', 24: 'Executive Sky-Bridge Crown' } },
    'fac-apex-financial': { count: 20, labels: { 1: 'Reception Atrium & Trading Floor', 20: 'Executive Dining & Observatory' } },
    'fac-skyline-res-tower': {
        count: 30,
        labels: { 1: 'Sky Lobby & Concierge', 3: 'Resident Gym & Yoga (3F)', 12: 'Resident Sky Lounge (12F)', 30: 'Rooftop Heated Pool' },
    },
    'fac-westside-res-tower': {
        count: 25,
        labels: { 1: 'Lobby & Concierge', 18: 'Sky Garden Terrace (18F)', 25: 'Penthouse Overlook' },
    },
    'fac-goldcrest-hotel': {
        count: 20,
        labels: { 1: 'Marble Lobby & Concierge', 2: 'Spa & Presidential Wing', 20: 'Infinity Pool Deck (20F)' },
    },
    'hotel-480--480': {
        count: 9,
        labels: { 1: 'Grand Lobby, Restaurant & Ballroom', 9: 'Rooftop Bar & Lounge' },
    },
    'fac-boardwalk-grand-hotel': { count: 12, labels: { 1: 'Oceanfront Lobby & Ballroom', 12: 'Sea-View Sun Deck' } },
    'fac-meridian-departmental': {
        count: 7,
        labels: { 1: 'Cosmetics & Food Hall', 3: 'Fashion & Fitting Floors', 5: 'Electronics & Home', 7: 'Rooftop City-View Restaurant' },
    },
    'fac-tech-parking-deck': { count: 6, labels: { 1: 'Entry Lane & EV Fast Chargers', 6: 'Top Parking Level' } },
    'parking-garage-360--240': { count: 5, labels: { 1: 'Entry Gate & Pay Hall', 5: 'Top Parking Ramp' } },
    'fac-marquee-parking': { count: 5, labels: { 1: 'Accessible Bay Level', 5: 'Upper Parking Deck' } },
    'hospital--480--480': {
        count: 4,
        labels: { 1: 'Emergency Triage & Pharmacy', 2: 'Outpatient Clinics & Radiology', 3: 'Inpatient Wards', 4: 'Operating Theatres & Recovery' },
    },
    'fac-apex-multispeciality': { count: 6, labels: { 1: 'Healing Atrium & Reception', 4: 'Cardiology & Oncology', 6: 'ICU & Rehabilitation' } },
    'shopping-mall-120--480': { count: 3, labels: { 1: 'Atrium & Anchors', 2: 'Retail Galleries', 3: 'Food Court & Cinema Foyer' } },
    'fac-neon-shopping-mall': { count: 3, labels: { 1: 'Central Neon Atrium', 2: 'Fashion Wing', 3: 'Food Hall & Kids Play' } },
};
const EXPLICIT_NAME_OVERRIDES: Record<string, {
    count: number;
    labels?: Record<number, string>;
}> = {
    'Skyline Residential Tower': EXACT_FLOOR_COUNTS_BY_ID['fac-skyline-res-tower'],
    'Westside Vista Residential Tower': EXACT_FLOOR_COUNTS_BY_ID['fac-westside-res-tower'],
    'Goldcrest Luxury Hotel': EXACT_FLOOR_COUNTS_BY_ID['fac-goldcrest-hotel'],
    'Bayview Grand Hotel': EXACT_FLOOR_COUNTS_BY_ID['hotel-480--480'],
    'Meridian Departmental Store': EXACT_FLOOR_COUNTS_BY_ID['fac-meridian-departmental'],
    'Meridian Office Tower': EXACT_FLOOR_COUNTS_BY_ID['office--480--240'],
    'Tech Park Multi-Level Parking': EXACT_FLOOR_COUNTS_BY_ID['fac-tech-parking-deck'],
    'Market Street Parking': EXACT_FLOOR_COUNTS_BY_ID['parking-garage-360--240'],
    'City General Hospital': EXACT_FLOOR_COUNTS_BY_ID['hospital--480--480'],
};
const SINGLE_STOREY_SUBTYPES = new Set([
    'park',
    'playground',
    'botanical-garden',
    'cemetery',
    'bus-stop',
    'auto-stand',
    'taxi-stand',
    'petrol-pump',
    'atm',
    'street-shop',
    'tea-stall',
    'juice-shop',
    'street-food',
    'public-toilet',
    'monument',
    'festival-grounds',
    'promenade',
    'car-wash',
    'substation',
    'water-tank',
    'water-treatment',
    'waste-management',
]);
export const STOREY_HEIGHT_M = 3.4;
export const MAX_INTERIOR_STOREYS = 40;

export function storeysForHeight(heightMeters: number, subType: string): number {
    const byHeight = Math.round(heightMeters / STOREY_HEIGHT_M);
    const minimum = subType === 'lighthouse' || subType === 'air-traffic-control' || subType === 'viewpoint' ? 2 : 1;
    return Math.max(minimum, Math.min(MAX_INTERIOR_STOREYS, byHeight));
}

export function getBuildingFloorDirectory(place: Pick<CityPlace, 'id' | 'name' | 'subType' | 'size' | 'source'>): BuildingFloorDirectory {
    if (place.id === 'personal-hq') {
        const labels: Record<number, string> = {};
        for (const f of DREAM_HOUSE_FLOOR_LIST) {
            labels[f] = getDreamHouseFloorMeta(f).title;
        }
        return {
            buildingId: place.id,
            floors: [...DREAM_HOUSE_FLOOR_LIST],
            floorLabels: labels,
            hasLift: true,
            hasStairs: true,
        };
    }
    if (place.source === 'landmark') {
        if (place.id === 'open-university') {
            return {
                buildingId: place.id,
                floors: [1, 2, 3],
                floorLabels: { 1: 'Ground Reception & Library', 2: 'Floor 1 Labs & Studios', 3: 'Floor 2 Executive & CS Wing' },
                hasLift: true,
                hasStairs: true,
            };
        }
        if (place.id === 'social-hub') {
            return {
                buildingId: place.id,
                floors: [1, 2, 3, 4],
                floorLabels: { 1: 'Social Hub Plaza Atrium', 2: 'Creator Studios', 3: 'Collab Pods', 4: 'Rooftop Sky Deck' },
                hasLift: true,
                hasStairs: true,
            };
        }
        if (place.id === 'grand-cinema') {
            return {
                buildingId: place.id,
                floors: [1, 2],
                floorLabels: { 1: 'Ticket Lobby, Concession & Stalls', 2: 'Balcony Dress Circle & Projection' },
                hasLift: true,
                hasStairs: true,
            };
        }
        if (LANDMARK_PROGRAMS[place.id]) {
            return {
                buildingId: place.id,
                floors: [1, 2, 3, 4],
                floorLabels: { 1: 'Main Foyer', 2: 'Level 2 Galleries', 3: 'Level 3 Studios', 4: 'Level 4 Sky Terrace' },
                hasLift: true,
                hasStairs: true,
            };
        }
    }
    const override = EXACT_FLOOR_COUNTS_BY_ID[place.id] ?? EXPLICIT_NAME_OVERRIDES[place.name];
    if (override) {
        const exteriorCount = storeysForHeight(Math.max(4, place.size[1]), place.subType);
        const floors = Array.from({ length: Math.max(1, override.count, exteriorCount) }, (_, i) => i + 1);
        const floorLabels: Record<number, string> = {};
        for (const f of floors) {
            floorLabels[f] = override.labels?.[f] ?? (f === 1 ? 'Ground Concourse & Exit' : `Level ${f}`);
        }
        return {
            buildingId: place.id,
            floors,
            floorLabels,
            hasLift: floors.length >= 2,
            hasStairs: floors.length >= 2,
        };
    }
    if (SINGLE_STOREY_SUBTYPES.has(place.subType) || place.size[1] <= 6.2) {
        return {
            buildingId: place.id,
            floors: [1],
            floorLabels: { 1: 'Ground Floor & Main Exit' },
            hasLift: false,
            hasStairs: false,
        };
    }
    const heightMeters = Math.max(4, place.size[1]);
    const estimated = storeysForHeight(heightMeters, place.subType);
    const count = Math.max(1, estimated);
    const floors = Array.from({ length: count }, (_, i) => i + 1);
    const floorLabels: Record<number, string> = {};
    for (const f of floors) {
        floorLabels[f] =
            f === 1
                ? 'Ground Lobby & Main Exit'
                : f === count && count >= 4
                    ? `${f}F · Top Deck / Roof Level`
                    : `${f}F · Upper Zones`;
    }
    return {
        buildingId: place.id,
        floors,
        floorLabels,
        hasLift: count >= 3,
        hasStairs: count >= 2,
    };
}
export function getAllFloorDirectories(): Map<string, BuildingFloorDirectory> {
    const map = new Map<string, BuildingFloorDirectory>();
    for (const place of ALL_CITY_PLACES) {
        map.set(place.id, getBuildingFloorDirectory(place));
    }
    return map;
}
