import { describe, expect, it } from 'vitest';
import { getCityPlaceById } from '../config/cityPlaces';
import { getPlaceActions } from '../config/placeActions';
import { servicesForSubType } from '../economy/services';
import { getFacilityInteriorTheme } from '../interiors/facilityInteriorTheme';
import { SPA_ROOMS, SPA_SHELL_HALF, spaRoomBounds, type SpaRoomKind } from '../interiors/spaLayout';
const spa = () => getCityPlaceById('fac-coastview-spa')!;
describe('Serenity SPA: services and actions', () => {
    it('offers real treatments with prices, not just catalogue text', () => {
        const services = servicesForSubType('spa');
        expect(services.length).toBeGreaterThanOrEqual(5);
        const ids = new Set(services.map((s) => s.id));
        expect(ids.size).toBe(services.length);
        for (const s of services) {
            expect(s.kind).toBe('booking');
            expect(s.priceDollars).toBeGreaterThan(0);
        }
    });
    it('exposes the services action on the SPA place', () => {
        expect(getPlaceActions(spa())).toContain('services');
    });
});
describe('Serenity SPA: interior theme', () => {
    it('uses its own spa theme, not the clinic theme', () => {
        expect(getFacilityInteriorTheme(spa())).toBe('spa');
    });
    it('leaves real medical buildings on the medical theme', () => {
        const hospital = getCityPlaceById('hospital--480--480')!;
        expect(getFacilityInteriorTheme(hospital)).toBe('medical');
    });
});
describe('Serenity SPA: room plan', () => {
    const required: SpaRoomKind[] = [
        'reception',
        'consultation',
        'massage',
        'steam',
        'sauna',
        'facial',
        'changing',
        'shower',
        'relaxation',
        'staff',
    ];
    it('covers all ten required area types', () => {
        const kinds = new Set(SPA_ROOMS.map((r) => r.kind));
        for (const k of required)
            expect(kinds.has(k), `missing ${k}`).toBe(true);
    });
    it('gives every room a unique id', () => {
        const ids = SPA_ROOMS.map((r) => r.id);
        expect(new Set(ids).size).toBe(ids.length);
    });
    it('keeps every room inside the interior shell', () => {
        for (const room of SPA_ROOMS) {
            const b = spaRoomBounds(room);
            expect(b.minX, room.id).toBeGreaterThanOrEqual(-SPA_SHELL_HALF);
            expect(b.maxX, room.id).toBeLessThanOrEqual(SPA_SHELL_HALF);
            expect(b.minZ, room.id).toBeGreaterThanOrEqual(-SPA_SHELL_HALF);
            expect(b.maxZ, room.id).toBeLessThanOrEqual(SPA_SHELL_HALF);
        }
    });
    it('keeps rooms from overlapping one another', () => {
        for (let i = 0; i < SPA_ROOMS.length; i++) {
            for (let j = i + 1; j < SPA_ROOMS.length; j++) {
                const a = spaRoomBounds(SPA_ROOMS[i]);
                const b = spaRoomBounds(SPA_ROOMS[j]);
                const overlap = a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;
                expect(overlap, `${SPA_ROOMS[i].id} overlaps ${SPA_ROOMS[j].id}`).toBe(false);
            }
        }
    });
    it('puts reception nearest the south entrance', () => {
        const reception = SPA_ROOMS.find((r) => r.kind === 'reception')!;
        for (const room of SPA_ROOMS) {
            expect(reception.cz, `${room.id} is further south than reception`).toBeGreaterThanOrEqual(room.cz);
        }
    });
});
