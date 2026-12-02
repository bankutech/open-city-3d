import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { RoutineWalkers, accessibleCityPlaces, ROUTINE_MAX_TRIP_M } from '../cityLife/routineWalkers';
import { STAFF_ROLES_BY_CATEGORY, STATIONS_BY_CATEGORY, buildRoster } from '../cityLife/workRoster';
import { buildRoutines } from '../social/npcRoutines';
import { stationsFor } from '../cityLife/workRoster';

const accessible = accessibleCityPlaces(ALL_CITY_PLACES);
const routines = buildRoutines(accessible, 210, { maxTripM: ROUTINE_MAX_TRIP_M, capacityOf: stationsFor }).filter((r) => (r.npcIndex >= 33 && r.npcIndex < 66) || (r.npcIndex >= 100 && r.npcIndex < 210));
const byId = new Map(ALL_CITY_PLACES.map((p) => [p.id, p]));

describe('work roster', () => {
    const posts = buildRoster(routines, ALL_CITY_PLACES);

    it('gives a post to every routine worker who has a workplace', () => {
        const workers = routines.filter((r) => r.workId);
        expect(posts.size).toBe(workers.length);
    });

    it('keeps every station inside its place capacity', () => {
        for (const post of posts.values()) {
            expect(post.station).toBeLessThan(STATIONS_BY_CATEGORY[byId.get(post.placeId)!.categoryLabel] ?? 2);
            expect(post.station).toBeGreaterThanOrEqual(0);
        }
    });

    it('gives each worker a role from their workplace category', () => {
        for (const [npcIndex, post] of posts) {
            const cat = byId.get(post.placeId)!.categoryLabel;
            const roles = STAFF_ROLES_BY_CATEGORY[cat] ?? ['staff'];
            expect(roles).toContain(post.role);
            expect(routines.find((r) => r.npcIndex === npcIndex)!.workId).toBe(post.placeId);
        }
    });

    it('gives hospital, police and fire workplaces clinical and emergency roles', () => {
        const hospitalRoles = new Set([...posts.values()].filter((p) => byId.get(p.placeId)!.categoryLabel === 'Healthcare').map((p) => p.role));
        const emergencyRoles = new Set([...posts.values()].filter((p) => byId.get(p.placeId)!.categoryLabel === 'Emergency Services').map((p) => p.role));
        if (hospitalRoles.size) expect([...hospitalRoles].every((r) => ['doctor', 'nurse', 'receptionist'].includes(r))).toBe(true);
        if (emergencyRoles.size) expect([...emergencyRoles].every((r) => ['police officer', 'firefighter', 'dispatcher'].includes(r))).toBe(true);
    });
});

describe('staff on duty inside a workplace', () => {
    it('has staff inside staffed workplaces during the working morning, and none at night', () => {
        const rw = new RoutineWalkers({ places: ALL_CITY_PLACES, routines, hour: 0, rng: () => 0.5 });
        const workplaces = new Set(routines.map((r) => r.workId).filter((x): x is string => !!x));
        const stepsTo = (hour: number, from: number) => {
            for (let s = from; s < Math.round(hour / 0.012); s++) rw.advanceAll(1, s * 0.012, s, () => false);
            return Math.round(hour / 0.012);
        };
        let s = stepsTo(3, 0);
        const atNight = [...workplaces].filter((id) => rw.staffInside(id).length > 0).length;
        s = stepsTo(10, s);
        const atMorning = [...workplaces].filter((id) => rw.staffInside(id).length > 0);
        expect(atNight).toBe(0);
        expect(atMorning.length).toBeGreaterThan(workplaces.size * 0.5);
        for (const id of atMorning) {
            const staff = rw.staffInside(id);
            expect(staff.length).toBeLessThanOrEqual(2 * (STATIONS_BY_CATEGORY[byId.get(id)!.categoryLabel] ?? 2));
        }
    });
});
