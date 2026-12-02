import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { servicesForSubType } from '../economy/services';
import { shopForSubType } from '../economy/shopStock';
describe('city service coverage', () => {
    it('gives every building a service list or a shop', () => {
        const bare = ALL_CITY_PLACES.filter((p) => p.source !== 'landmark' && servicesForSubType(p.subType).length === 0 && shopForSubType(p.subType) === null);
        expect(bare.map((p) => `${p.name} [${p.subType}]`)).toEqual([]);
    });
    it('gives every service a unique id within its subtype and a non-negative price', () => {
        for (const p of ALL_CITY_PLACES) {
            const services = servicesForSubType(p.subType);
            expect(new Set(services.map((s) => s.id)).size, p.subType).toBe(services.length);
            for (const s of services)
                expect(s.priceDollars, `${p.subType}: ${s.label}`).toBeGreaterThanOrEqual(0);
        }
    });
    it('never gives a non-vehicle building a vehicle-only service kind', () => {
        const vehicleKinds = new Set(['fuel', 'wash', 'repair']);
        for (const p of ALL_CITY_PLACES) {
            if (['automotive', 'transportation'].includes(p.category))
                continue;
            for (const s of servicesForSubType(p.subType)) {
                expect(vehicleKinds.has(s.kind), `${p.name}: ${s.label}`).toBe(false);
            }
        }
    });
});
