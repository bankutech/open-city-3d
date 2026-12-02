import { CATEGORY_MAP, SUBTYPE_META, worldToGeo, type FacilityArchKind, type GeoCoord, type PlaceCategoryId, type PlaceSubType, } from './cityCatalog';
import { getDistrictAt, getStreetLabelAt } from './cityLayout';
import { CIVIC_KIND_INFO, CIVIC_LOTS, civicLotDoorPoint, type CivicKind } from './civicLots';
import { CITY_FACILITIES, type CityFacilitySpec } from './cityPlacesData';
import { BUILDING_DESTINATIONS, type BuildingDestination, type DistrictId } from './destinations';
export interface CityPlace {
    id: string;
    name: string;
    category: PlaceCategoryId;
    categoryLabel: string;
    subType: PlaceSubType;
    subTypeLabel: string;
    archKind: FacilityArchKind;
    district: DistrictId;
    street: string;
    position: [
        number,
        number,
        number
    ];
    size: [
        number,
        number,
        number
    ];
    entrance: [
        number,
        number
    ];
    geo: GeoCoord;
    hours: string;
    services: readonly string[];
    description: string;
    accentColor: string;
    source: 'landmark' | 'civic' | 'facility';
    solidCollider: boolean;
    landmarkDest?: BuildingDestination;
    civicLotId?: string;
    facilitySpec?: CityFacilitySpec;
}
const LANDMARK_SUBTYPE_MAP: Record<string, PlaceSubType> = {
    'personal-hq': 'villa',
    'youtube-studio': 'entertainment-complex',
    'ai-research-center': 'research-institution',
    'project-lab': 'software-company',
    'tech-campus': 'it-park',
    'gaming-center': 'gaming-centre',
    'grand-cinema': 'cinema',
    'social-hub': 'coworking-space',
    soundstage: 'convention-centre',
    'open-university': 'university',
    'harbor-commerce': 'warehouse',
};
const CIVIC_SUBTYPE_MAP: Record<CivicKind, PlaceSubType> = {
    supermarket: 'supermarket',
    hospital: 'government-hospital',
    'police-station': 'police-station',
    'fire-station': 'fire-station',
    restaurant: 'restaurant',
    cafe: 'cafe',
    'shopping-mall': 'shopping-mall',
    school: 'school',
    apartments: 'apartment',
    hotel: 'hotel',
    office: 'corporate-office',
    bank: 'bank',
    'petrol-station': 'petrol-pump',
    park: 'park',
    'bus-stop': 'bus-stop',
    'railway-station': 'railway-station',
    nightclub: 'club',
    'parking-garage': 'parking-building',
    industrial: 'industrial-estate',
};
function computeFacilityEntrance(f: CityFacilitySpec): [
    number,
    number
] {
    if (f.id === 'fac-freecity-intl-airport') {
        return [-674, -60];
    }
    const pad = 2.0;
    switch (f.facing) {
        case 'north':
            return [f.x, f.z - f.d * 0.5 - pad];
        case 'south':
            return [f.x, f.z + f.d * 0.5 + pad];
        case 'west':
            return [f.x - f.w * 0.5 - pad, f.z];
        case 'east':
            return [f.x + f.w * 0.5 + pad, f.z];
    }
}
export function distanceToFacilityEntrance(px: number, pz: number, place: Pick<CityPlace, 'entrance' | 'size' | 'facilitySpec' | 'source'>): number {
    const facing = place.facilitySpec?.facing;
    const ex = place.entrance[0];
    const ez = place.entrance[1];
    if (facing === 'north' || facing === 'south') {
        const spanHalf = Math.max(0, Math.min(place.size[0] * 0.5 - 2.0, 11));
        const cx = Math.max(ex - spanHalf, Math.min(ex + spanHalf, px));
        return Math.hypot(px - cx, pz - ez);
    }
    if (facing === 'east' || facing === 'west') {
        const spanHalf = Math.max(0, Math.min(place.size[2] * 0.5 - 2.0, 11));
        const cz = Math.max(ez - spanHalf, Math.min(ez + spanHalf, pz));
        return Math.hypot(px - ex, pz - cz);
    }
    if (place.source === 'civic') {
        const spanHalf = Math.max(0, Math.min(place.size[0] * 0.35, 9));
        const cx = Math.max(ex - spanHalf, Math.min(ex + spanHalf, px));
        return Math.hypot(px - cx, pz - ez);
    }
    return Math.hypot(px - ex, pz - ez);
}
export function computePlaceExitPose(place: Pick<CityPlace, 'position' | 'entrance'>): {
    pos: [
        number,
        number,
        number
    ];
    yaw: number;
} {
    const dx = place.entrance[0] - place.position[0];
    const dz = place.entrance[1] - place.position[2];
    const dist = Math.hypot(dx, dz) || 1;
    const nx = dx / dist;
    const nz = dz / dist;
    const ex = place.entrance[0] + nx * 1.4;
    const ez = place.entrance[1] + nz * 1.4;
    return {
        pos: [ex, 0.25, ez],
        yaw: Math.atan2(nx, nz),
    };
}
function buildAllCityPlaces(): CityPlace[] {
    const out: CityPlace[] = [];
    for (const dest of BUILDING_DESTINATIONS) {
        const subType = LANDMARK_SUBTYPE_MAP[dest.id] ?? 'corporate-office';
        const subMeta = SUBTYPE_META[subType];
        const catMeta = CATEGORY_MAP[subMeta.category];
        const x = dest.position[0];
        const z = dest.position[2];
        out.push({
            id: dest.id,
            name: dest.name,
            category: subMeta.category,
            categoryLabel: catMeta.label,
            subType,
            subTypeLabel: subMeta.label,
            archKind: subMeta.archKind,
            district: dest.district,
            street: getStreetLabelAt(x, z),
            position: [x, dest.position[1], z],
            size: [dest.size[0], dest.size[1], dest.size[2]],
            entrance: [x + dest.entranceOffset[0], z + dest.entranceOffset[1]],
            geo: worldToGeo(x, z),
            hours: 'Open 24 hours · Interactive Interior',
            services: dest.featuredItems,
            description: dest.description,
            accentColor: dest.accentColor,
            source: 'landmark',
            solidCollider: true,
            landmarkDest: dest,
        });
    }
    for (const lot of CIVIC_LOTS) {
        const subType = CIVIC_SUBTYPE_MAP[lot.kind];
        const subMeta = SUBTYPE_META[subType];
        const catMeta = CATEGORY_MAP[subMeta.category];
        const civicInfo = CIVIC_KIND_INFO[lot.kind];
        const [dx, dz] = civicLotDoorPoint(lot);
        out.push({
            id: lot.id,
            name: lot.name,
            category: subMeta.category,
            categoryLabel: catMeta.label,
            subType,
            subTypeLabel: subMeta.label,
            archKind: subMeta.archKind,
            district: getDistrictAt(lot.blockX, lot.blockZ),
            street: getStreetLabelAt(lot.blockX, lot.blockZ),
            position: [lot.blockX, 0.2, lot.blockZ],
            size: [lot.width, 12, lot.depth],
            entrance: [dx, dz],
            geo: worldToGeo(lot.blockX, lot.blockZ),
            hours: civicInfo.hours,
            services: civicInfo.services,
            description: `${civicInfo.label} serving ${getStreetLabelAt(lot.blockX, lot.blockZ)} with ${civicInfo.services.slice(0, 2).join(' and ').toLowerCase()}.`,
            accentColor: catMeta.color,
            source: 'civic',
            solidCollider: true,
            civicLotId: lot.id,
        });
    }
    for (const fac of CITY_FACILITIES) {
        const subMeta = SUBTYPE_META[fac.subType];
        const catMeta = CATEGORY_MAP[subMeta.category];
        const district = getDistrictAt(fac.x, fac.z);
        const street = getStreetLabelAt(fac.x, fac.z);
        const services = fac.services ?? subMeta.defaultServices;
        out.push({
            id: fac.id,
            name: fac.name,
            category: subMeta.category,
            categoryLabel: catMeta.label,
            subType: fac.subType,
            subTypeLabel: subMeta.label,
            archKind: subMeta.archKind,
            district,
            street,
            position: [fac.x, 0.2, fac.z],
            size: [fac.w, fac.h, fac.d],
            entrance: computeFacilityEntrance(fac),
            geo: worldToGeo(fac.x, fac.z),
            hours: fac.hours ?? subMeta.defaultHours,
            services,
            description: fac.description ??
                `${subMeta.label} at ${street} offering ${services.slice(0, 3).join(', ').toLowerCase()}.`,
            accentColor: fac.trimColor ?? catMeta.color,
            source: 'facility',
            solidCollider: fac.solidCollider !== false,
            facilitySpec: fac,
        });
    }
    return out;
}
export const ALL_CITY_PLACES: readonly CityPlace[] = buildAllCityPlaces();
const PLACE_BY_ID = new Map<string, CityPlace>(ALL_CITY_PLACES.map((p) => [p.id, p]));
export function getCityPlaceById(id: string | null | undefined): CityPlace | undefined {
    if (!id)
        return undefined;
    return PLACE_BY_ID.get(id);
}
export function filterCityPlaces(query: string, categoryFilter: PlaceCategoryId | 'all' | 'landmarks' = 'all'): CityPlace[] {
    const q = query.trim().toLowerCase();
    return ALL_CITY_PLACES.filter((p) => {
        if (categoryFilter === 'landmarks' && p.source !== 'landmark')
            return false;
        if (categoryFilter !== 'all' && categoryFilter !== 'landmarks' && p.category !== categoryFilter) {
            return false;
        }
        if (!q)
            return true;
        return (p.name.toLowerCase().includes(q) ||
            p.categoryLabel.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.subTypeLabel.toLowerCase().includes(q) ||
            p.subType.toLowerCase().includes(q) ||
            p.district.toLowerCase().includes(q) ||
            p.street.toLowerCase().includes(q));
    });
}
export function placeToRouteTarget(place: CityPlace): {
    position: [
        number,
        number,
        number
    ];
    entranceOffset: [
        number,
        number
    ];
} {
    return {
        position: place.position,
        entranceOffset: [place.entrance[0] - place.position[0], place.entrance[1] - place.position[2]],
    };
}
function rayIntersectsAabb(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): number | null {
    let tmin = 0;
    let tmax = 1200;
    const slabs: readonly [
        number,
        number,
        number,
        number
    ][] = [
        [ox, dx, minX, maxX],
        [oy, dy, minY, maxY],
        [oz, dz, minZ, maxZ],
    ];
    for (const [o, d, bmin, bmax] of slabs) {
        if (Math.abs(d) < 1e-8) {
            if (o < bmin || o > bmax)
                return null;
        }
        else {
            const inv = 1 / d;
            let t1 = (bmin - o) * inv;
            let t2 = (bmax - o) * inv;
            if (t1 > t2) {
                const tmp = t1;
                t1 = t2;
                t2 = tmp;
            }
            tmin = Math.max(tmin, t1);
            tmax = Math.min(tmax, t2);
            if (tmin > tmax)
                return null;
        }
    }
    return tmin;
}
export function pickCityPlaceByRay(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): CityPlace | null {
    let bestSolid: CityPlace | null = null;
    let bestSolidT = Infinity;
    let bestOpen: CityPlace | null = null;
    let bestOpenT = Infinity;
    for (const place of ALL_CITY_PLACES) {
        const hw = place.size[0] * 0.5;
        const hd = place.size[2] * 0.5;
        const h = place.solidCollider ? Math.max(4, place.size[1]) : 2.5;
        const t = rayIntersectsAabb(ox, oy, oz, dx, dy, dz, place.position[0] - hw, 0, place.position[2] - hd, place.position[0] + hw, h, place.position[2] + hd);
        if (t === null || t <= 0.4)
            continue;
        if (place.solidCollider) {
            if (t < bestSolidT) {
                bestSolidT = t;
                bestSolid = place;
            }
        }
        else if (t < bestOpenT) {
            bestOpenT = t;
            bestOpen = place;
        }
    }
    if (bestSolid && (!bestOpen || bestSolidT <= bestOpenT + 2.0)) {
        return bestSolid;
    }
    return bestOpen ?? bestSolid;
}
