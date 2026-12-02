import type { CityPlace } from '../config/cityPlaces';
import type { NpcRoutine } from '../social/npcRoutines';

export const STAFF_ROLES_BY_CATEGORY: Readonly<Record<string, readonly string[]>> = {
    'Healthcare': ['doctor', 'nurse', 'receptionist'],
    'Emergency Services': ['police officer', 'firefighter', 'dispatcher'],
    'Education': ['teacher', 'librarian', 'staff'],
    'Government': ['clerk', 'officer'],
    'Shopping & Commercial': ['shopkeeper', 'cashier'],
    'Food & Dining': ['chef', 'waiter', 'cashier'],
    'Entertainment': ['DJ', 'bartender', 'security guard'],
    'Accommodation': ['receptionist', 'cleaner'],
    'Automotive': ['mechanic', 'attendant'],
    'Public Utilities': ['technician', 'operator'],
    'Business & Industry': ['employee', 'manager'],
    'Other Services': ['attendant', 'staff'],
};

export const STATIONS_BY_CATEGORY: Readonly<Record<string, number>> = {
    'Healthcare': 6,
    'Emergency Services': 4,
    'Education': 8,
    'Government': 4,
    'Shopping & Commercial': 3,
    'Food & Dining': 3,
    'Entertainment': 3,
    'Accommodation': 3,
    'Automotive': 2,
    'Public Utilities': 3,
    'Business & Industry': 4,
    'Other Services': 2,
};

export interface StaffPost {
    placeId: string;
    role: string;
    station: number;
    stations: number;
}

export function stationsFor(place: Pick<CityPlace, 'categoryLabel'>): number {
    return STATIONS_BY_CATEGORY[place.categoryLabel] ?? 2;
}

export function roleAt(place: Pick<CityPlace, 'categoryLabel'>, station: number): string {
    const roles = STAFF_ROLES_BY_CATEGORY[place.categoryLabel] ?? ['staff'];
    return roles[station % roles.length];
}

export function buildRoster(routines: readonly NpcRoutine[], places: readonly CityPlace[]): Map<number, StaffPost> {
    const byId = new Map(places.map((p) => [p.id, p]));
    const count = new Map<string, number>();
    const posts = new Map<number, StaffPost>();
    const ordered = [...routines].sort((a, b) => a.npcIndex - b.npcIndex);
    for (const r of ordered) {
        if (!r.workId) continue;
        const place = byId.get(r.workId);
        if (!place) continue;
        const n = count.get(place.id) ?? 0;
        count.set(place.id, n + 1);
        const stations = stationsFor(place);
        const station = n % stations;
        posts.set(r.npcIndex, { placeId: place.id, role: roleAt(place, station), station, stations });
    }
    return posts;
}
