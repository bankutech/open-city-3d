import type { CityPlace } from '../config/cityPlaces';
import type { SeatSpot } from '../utils/seating';
export type FacilityInteriorTheme = 'gym' | 'dining' | 'bank' | 'medical' | 'spa' | 'auto-showroom' | 'retail' | 'civic' | 'hospitality' | 'library-museum' | 'entertainment' | 'nightclub' | 'transit' | 'workshop' | 'office';
export const FACILITY_EXIT_DOOR_Z = 12.6;
export function getFacilityInteriorTheme(place: Pick<CityPlace, 'subType' | 'category' | 'archKind'>): FacilityInteriorTheme {
    const st = place.subType;
    if (st === 'gym' || st === 'sports-complex' || st === 'stadium')
        return 'gym';
    if (st === 'restaurant' || st === 'cafe' || st === 'bakery' || st === 'fast-food' || st === 'food-court') {
        return 'dining';
    }
    if (st === 'bank' || st === 'financial-institution')
        return 'bank';
    if (st === 'spa')
        return 'spa';
    if (place.category === 'healthcare' || st === 'animal-hospital' || st === 'veterinary-clinic') {
        return 'medical';
    }
    if (st === 'car-showroom' || st === 'bike-showroom' || st === 'vehicle-showroom')
        return 'auto-showroom';
    if (st === 'shopping-mall' ||
        st === 'supermarket' ||
        st === 'departmental-store' ||
        st === 'grocery-shop' ||
        st === 'shopping-complex' ||
        st === 'clothing-store' ||
        st === 'electronics-shop' ||
        st === 'furniture-store' ||
        st === 'showroom' ||
        st === 'salon' ||
        st === 'laundry' ||
        st === 'pet-shop' ||
        st === 'courier-office' ||
        st === 'pharmacy' ||
        st === 'petrol-pump' ||
        st === 'street-shop' ||
        st === 'local-market') {
        return 'retail';
    }
    if (place.category === 'government' ||
        place.category === 'emergency' ||
        st === 'community-centre' ||
        st === 'ngo') {
        return 'civic';
    }
    if (place.category === 'accommodation' || place.category === 'residential')
        return 'hospitality';
    if (st === 'library' || st === 'museum' || st === 'heritage-site')
        return 'library-museum';
    if (st === 'club' || place.archKind === 'club-lounge')
        return 'nightclub';
    if (place.category === 'entertainment')
        return 'entertainment';
    if (st === 'railway-station' ||
        st === 'bus-terminal' ||
        st === 'airport' ||
        st === 'ferry-terminal' ||
        st === 'water-taxi' ||
        st === 'interstate-bus-terminal' ||
        st === 'rest-plaza' ||
        st === 'toll-plaza') {
        return 'transit';
    }
    if (st === 'garage' ||
        st === 'car-service' ||
        st === 'car-wash' ||
        st === 'ev-charging' ||
        st === 'parking-building' ||
        st === 'factory' ||
        st === 'industrial-estate' ||
        st === 'warehouse') {
        return 'workshop';
    }
    return 'office';
}
function spot(id: string, label: string, x: number, z: number, yaw: number, standX: number, standZ: number, seatHeight = 0.5): SeatSpot {
    return { id, label, x, y: 0, z, yaw, seatHeight, standX, standZ };
}
function addCouchSpots(out: SeatSpot[], prefix: string, label: string, cx: number, cz: number, facing: 'east' | 'west' | 'north' | 'south') {
    const offsets = [-0.75, 0, 0.75];
    if (facing === 'east' || facing === 'west') {
        const yaw = facing === 'east' ? Math.PI / 2 : -Math.PI / 2;
        const standX = cx + (facing === 'east' ? 1.1 : -1.1);
        offsets.forEach((dz, i) => out.push(spot(`${prefix}-${i}`, label, cx, cz + dz, yaw, standX, cz + dz)));
    }
    else {
        const yaw = facing === 'south' ? 0 : Math.PI;
        const standZ = cz + (facing === 'south' ? 1.1 : -1.1);
        offsets.forEach((dx, i) => out.push(spot(`${prefix}-${i}`, label, cx + dx, cz, yaw, cx + dx, standZ)));
    }
}
export function getFacilityThemeSeats(theme: FacilityInteriorTheme, placeId: string): SeatSpot[] {
    const out: SeatSpot[] = [];
    switch (theme) {
        case 'gym':
            out.push(spot(`${placeId}-bench-l1`, 'GYM BENCH', -6.8, 6.2 - 0.45, Math.PI / 2, -5.5, 6.2 - 0.45, 0.46), spot(`${placeId}-bench-l2`, 'GYM BENCH', -6.8, 6.2 + 0.45, Math.PI / 2, -5.5, 6.2 + 0.45, 0.46), spot(`${placeId}-bench-r1`, 'GYM BENCH', 6.8, 6.2 - 0.45, -Math.PI / 2, 5.5, 6.2 - 0.45, 0.46), spot(`${placeId}-bench-r2`, 'GYM BENCH', 6.8, 6.2 + 0.45, -Math.PI / 2, 5.5, 6.2 + 0.45, 0.46));
            break;
        case 'dining':
            for (const tx of [-7.8, 7.8]) {
                for (const tz of [-1.2, 4.2]) {
                    out.push(spot(`${placeId}-chair-${tx}-${tz}-n`, 'DINING CHAIR', tx, tz - 0.95, 0, tx, tz - 1.85, 0.5), spot(`${placeId}-chair-${tx}-${tz}-s`, 'DINING CHAIR', tx, tz + 0.95, Math.PI, tx, tz + 1.85, 0.5));
                }
            }
            break;
        case 'bank':
        case 'medical':
        case 'civic':
        case 'hospitality':
        case 'entertainment':
            addCouchSpots(out, `${placeId}-sofa-l`, 'LOUNGE SOFA', -9.4, 3.2, 'east');
            addCouchSpots(out, `${placeId}-sofa-r`, 'LOUNGE SOFA', 9.4, 3.2, 'west');
            break;
        case 'library-museum':
            addCouchSpots(out, `${placeId}-bench-l`, 'GALLERY BENCH', -8.0, 3.4, 'east');
            addCouchSpots(out, `${placeId}-bench-r`, 'GALLERY BENCH', 8.0, 3.4, 'west');
            break;
        case 'spa':
            addCouchSpots(out, `${placeId}-reception-l`, 'RECEPTION SOFA', -4.6, 10.2, 'north');
            addCouchSpots(out, `${placeId}-reception-r`, 'RECEPTION SOFA', 4.6, 10.2, 'north');
            addCouchSpots(out, `${placeId}-consult`, 'CONSULTATION SOFA', -11.2, 8.5, 'east');
            addCouchSpots(out, `${placeId}-relax-a`, 'RELAXATION CHAIR', 10.6, 7.2, 'west');
            addCouchSpots(out, `${placeId}-relax-b`, 'RELAXATION CHAIR', 10.6, 10.2, 'west');
            addCouchSpots(out, `${placeId}-steam-a`, 'STEAM BENCH', -3.6, -1.9, 'south');
            addCouchSpots(out, `${placeId}-steam-b`, 'STEAM BENCH', -3.6, 1.9, 'north');
            addCouchSpots(out, `${placeId}-sauna-a`, 'SAUNA BENCH', 3.6, -1.9, 'south');
            addCouchSpots(out, `${placeId}-sauna-b`, 'SAUNA BENCH', 3.6, 1.9, 'north');
            break;
        case 'nightclub':
            [-2.6, -0.6, 1.4, 3.4].forEach((z, i) => {
                out.push(spot(`${placeId}-barstool-${i}`, 'BAR STOOL', 9.0, z, Math.PI / 2, 8.1, z, 0.82));
            });
            addCouchSpots(out, `${placeId}-vip-a`, 'VIP BOOTH', -11.0, 5.4, 'east');
            addCouchSpots(out, `${placeId}-vip-b`, 'VIP BOOTH', -11.0, 9.6, 'east');
            addCouchSpots(out, `${placeId}-lounge`, 'LOUNGE SOFA', 4.8, 10.3, 'north');
            break;
        case 'transit':
            addCouchSpots(out, `${placeId}-wait-l`, 'CONCOURSE BENCH', -8.2, 2.5, 'east');
            addCouchSpots(out, `${placeId}-wait-r`, 'CONCOURSE BENCH', 8.2, 2.5, 'west');
            break;
        case 'office':
            for (const x of [-7.6, 7.6]) {
                for (const z of [-2.2, 3.2]) {
                    out.push(spot(`${placeId}-desk-chair-${x}-${z}`, 'WORKSTATION CHAIR', x, z + 1.05, Math.PI, x, z + 1.95, 0.5));
                }
            }
            break;
        case 'retail':
        case 'auto-showroom':
        case 'workshop':
            addCouchSpots(out, `${placeId}-wait`, 'WAITING SOFA', -9.6, 5.2, 'east');
            break;
    }
    return out;
}
export function getFacilityCounterPosition(theme: FacilityInteriorTheme): [
    number,
    number,
    number
] {
    if (theme === 'auto-showroom')
        return [0, 0, -6.8];
    if (theme === 'retail')
        return [0, 0, -6.4];
    if (theme === 'nightclub')
        return [-4.1, 0, 8.65];
    return [0, 0, -6.2];
}
