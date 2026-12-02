import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES, type CityPlace } from '../config/cityPlaces';
import { FOOD_PLACE_OVERRIDES, FOOD_SUBTYPE_PROFILES } from '../config/foodBuildingProfiles';
import { shopForSubType } from '../economy/shopStock';
import { ServiceQueue, isFoodBuildingOpen, isInOpeningWindow, resolveFoodBuilding, } from '../interiors/buildingInteractionEngine';
const foodPlaces: CityPlace[] = ALL_CITY_PLACES.filter((p) => p.category === 'food-hospitality');
const byName = (name: string) => {
    const p = foodPlaces.find((x) => x.name === name);
    if (!p)
        throw new Error(`missing food place: ${name}`);
    return p;
};
describe('Food & Dining: all 47 buildings', () => {
    it('finds exactly 47 food places', () => {
        expect(foodPlaces).toHaveLength(47);
    });
    it('resolves every food place to a profile with a known subtype', () => {
        for (const p of foodPlaces) {
            const r = resolveFoodBuilding(p);
            expect(r, `${p.name} did not resolve`).not.toBeNull();
            expect(FOOD_SUBTYPE_PROFILES[r!.subType]).toBeDefined();
        }
    });
    it('gives every food place a shop, reusing the existing shop stock', () => {
        for (const p of foodPlaces) {
            expect(shopForSubType(p.subType), `${p.name} has no shop`).not.toBeNull();
        }
    });
    it('staffs every food place with at least one customer-facing and one cooking or serving role', () => {
        const customerFacing = new Set(['cashier', 'waiter', 'barista', 'vendor', 'baker']);
        const cooking = new Set(['chef', 'vendor', 'baker', 'barista']);
        for (const p of foodPlaces) {
            const r = resolveFoodBuilding(p)!;
            const roles = r.profile.employeeRoles;
            expect(roles.some((x) => customerFacing.has(x)), `${p.name} has no customer-facing role`).toBe(true);
            expect(roles.some((x) => cooking.has(x)), `${p.name} has no cooking role`).toBe(true);
        }
    });
    it('gives table-service restaurants seats and a waiter, and takeaway venues no seats', () => {
        for (const p of foodPlaces) {
            const r = resolveFoodBuilding(p)!;
            if (r.profile.customerFlow === 'table-service') {
                expect(r.profile.employeeRoles, `${p.name} needs a waiter`).toContain('waiter');
                expect(r.profile.seats, `${p.name} needs seats`).toBeGreaterThan(0);
            }
            if (r.profile.customerFlow === 'takeaway-window') {
                expect(r.profile.eatIn, `${p.name} should not offer eat-in`).toBe(false);
            }
        }
    });
    it('applies the named interior overrides to the right buildings', () => {
        expect(resolveFoodBuilding(byName('Seoul Street Korean BBQ'))!.profile.interiorKind).toBe('bbq-tabletop');
        expect(resolveFoodBuilding(byName('Sakura Japanese Kitchen'))!.profile.interiorKind).toBe('sushi-counter');
        expect(resolveFoodBuilding(byName('Skyline Rooftop Restaurant'))!.profile.interiorKind).toBe('rooftop-terrace');
        expect(resolveFoodBuilding(byName('Harbor Floating Restaurant'))!.profile.interiorKind).toBe('waterfront-boat');
    });
    it('keeps subtype defaults for buildings without an override', () => {
        const r = resolveFoodBuilding(byName('Harbor Kitchen'))!;
        expect(r.override).toBeNull();
        expect(r.profile.interiorKind).toBe(FOOD_SUBTYPE_PROFILES.restaurant.interiorKind);
    });
    it('only names overrides that exist in the city, so no override is silently dead', () => {
        const names = new Set(foodPlaces.map((p) => p.name));
        for (const name of Object.keys(FOOD_PLACE_OVERRIDES)) {
            expect(names.has(name), `override "${name}" matches no food place`).toBe(true);
        }
    });
    it('opens the late-night and breakfast overrides at the hours their notes describe', () => {
        const biryani = byName('Midnight Biryani Express');
        expect(isFoodBuildingOpen(biryani, 23)).toBe(true);
        expect(isFoodBuildingOpen(biryani, 1)).toBe(true);
        expect(isFoodBuildingOpen(biryani, 12)).toBe(false);
        const breakfast = byName('The Breakfast Club');
        expect(isFoodBuildingOpen(breakfast, 8)).toBe(true);
        expect(isFoodBuildingOpen(breakfast, 18)).toBe(false);
    });
    it('defers to the shared city schedule when there is no hours override', () => {
        const restaurant = byName('Harbor Kitchen');
        expect(isFoodBuildingOpen(restaurant, 13)).toBe(true);
        expect(isFoodBuildingOpen(restaurant, 4)).toBe(false);
    });
});
describe('opening windows', () => {
    it('handles windows that cross midnight', () => {
        expect(isInOpeningWindow(23.5, 21, 3.5)).toBe(true);
        expect(isInOpeningWindow(3.5, 21, 3.5)).toBe(false);
        expect(isInOpeningWindow(12, 21, 3.5)).toBe(false);
    });
    it('treats the close hour as closed', () => {
        expect(isInOpeningWindow(15, 7, 15)).toBe(false);
        expect(isInOpeningWindow(14.99, 7, 15)).toBe(true);
    });
});
describe('ServiceQueue', () => {
    it('serves first in, first out and reports positions', () => {
        const q = new ServiceQueue(3);
        expect(q.enqueue('a')).toBe(0);
        expect(q.enqueue('b')).toBe(1);
        expect(q.position('b')).toBe(1);
        expect(q.dequeue()).toBe('a');
        expect(q.position('b')).toBe(0);
    });
    it('refuses customers past capacity and does not duplicate a customer already waiting', () => {
        const q = new ServiceQueue(2);
        q.enqueue('a');
        q.enqueue('b');
        expect(q.isFull).toBe(true);
        expect(q.enqueue('c')).toBeNull();
        expect(q.enqueue('a')).toBe(0);
        expect(q.length).toBe(2);
    });
    it('rejects an invalid capacity', () => {
        expect(() => new ServiceQueue(0)).toThrow(RangeError);
        expect(() => new ServiceQueue(1.5)).toThrow(RangeError);
    });
});
