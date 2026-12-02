import { describe, expect, it } from 'vitest';
import {
    MERIDIAN_FLEET,
    RENTAL_CATEGORIES,
    RENTAL_DURATIONS,
    SECONDS_PER_GAME_HOUR,
    bookingReference,
    elapsedGameHours,
    quoteRental,
    rentalDurationById,
    rentalVehicleById,
    returnCharges,
} from './meridianFleet';

describe('meridian fleet catalogue', () => {
    it('only maps categories that have real vehicles behind them', () => {
        for (const category of RENTAL_CATEGORIES) {
            expect(MERIDIAN_FLEET.some((v) => v.category === category.id)).toBe(true);
        }
    });

    it('uses vehicle classes that the street physics already drives', () => {
        for (const vehicle of MERIDIAN_FLEET) {
            expect(['sedan', 'suv', 'sports', 'drift']).toContain(vehicle.vehicleClass);
            expect(vehicle.seats).toBeGreaterThanOrEqual(2);
            expect(vehicle.pricePerHour).toBeGreaterThan(0);
        }
    });

    it('has unique ids and names', () => {
        expect(new Set(MERIDIAN_FLEET.map((v) => v.id)).size).toBe(MERIDIAN_FLEET.length);
        expect(new Set(MERIDIAN_FLEET.map((v) => v.name)).size).toBe(MERIDIAN_FLEET.length);
    });

    it('offers the six configured durations', () => {
        expect(RENTAL_DURATIONS.map((d) => d.hours)).toEqual([1, 3, 6, 12, 24, 72]);
    });
});

describe('rental quoting', () => {
    const viceroy = MERIDIAN_FLEET[0];

    it('charges rate times hours plus selected services', () => {
        const quote = quoteRental(viceroy.id, '24h', ['delivery', 'insurance']);
        expect(quote).not.toBeNull();
        expect(quote!.rentalSubtotal).toBe(viceroy.pricePerHour * 24);
        expect(quote!.servicesTotal).toBe(105);
        expect(quote!.dueNow).toBe(viceroy.pricePerHour * 24 + 105);
        expect(quote!.deposit).toBe(viceroy.deposit);
        expect(quote!.total).toBe(quote!.dueNow);
        expect(quote!.lines).toHaveLength(3);
    });

    it('ignores services that do not exist', () => {
        const quote = quoteRental(viceroy.id, '1h', ['chauffeur', 'delivery']);
        expect(quote!.services.map((s) => s.id)).toEqual(['delivery']);
    });

    it('has no quote for an unknown vehicle', () => {
        expect(quoteRental('meridian-missing', '1h', [])).toBeNull();
    });

    it('falls back to the first duration for an unknown id', () => {
        expect(rentalDurationById('48h').id).toBe('1h');
    });

    it('resolves vehicles by id', () => {
        expect(rentalVehicleById('meridian-noir-edition')?.vehicleClass).toBe('drift');
        expect(rentalVehicleById(null)).toBeNull();
    });
});

describe('booking references', () => {
    it('are four characters prefixed with MER', () => {
        for (const seed of [0, 1, 7919, 123456789, 999999]) {
            const ref = bookingReference(seed);
            expect(ref).toMatch(/^MER-[A-Z2-9]{4}$/);
            expect(ref).not.toContain('O');
            expect(ref).not.toContain('0');
        }
    });

    it('differ for different seeds', () => {
        const refs = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((n) => bookingReference(n * 104729)));
        expect(refs.size).toBe(8);
    });
});

describe('return settlement', () => {
    it('charges nothing for an on-time return', () => {
        const usage = returnCharges({ pricePerHour: 85, bookedHours: 6, elapsedHours: 5.2, deposit: 400 });
        expect(usage.overtimeHours).toBe(0);
        expect(usage.lateFee).toBe(0);
        expect(usage.totalDue).toBe(0);
        expect(usage.refundableDeposit).toBe(400);
    });

    it('does not refund an early return', () => {
        const usage = returnCharges({ pricePerHour: 85, bookedHours: 24, elapsedHours: 2, deposit: 400 });
        expect(usage.totalDue).toBe(0);
        expect(usage.refundableDeposit).toBe(400);
    });

    it('bills overtime by the started hour', () => {
        const usage = returnCharges({ pricePerHour: 85, bookedHours: 6, elapsedHours: 6.1, deposit: 400 });
        expect(usage.overtimeHours).toBe(1);
        expect(usage.lateFee).toBe(85);
        expect(usage.totalDue).toBe(85);
        const longer = returnCharges({ pricePerHour: 85, bookedHours: 6, elapsedHours: 9.4, deposit: 400 });
        expect(longer.overtimeHours).toBe(4);
        expect(longer.totalDue).toBe(340);
    });

    it('deducts a damage fee from the deposited hold', () => {
        const usage = returnCharges({ pricePerHour: 85, bookedHours: 6, elapsedHours: 6, deposit: 400, damageFee: 150 });
        expect(usage.totalDue).toBe(150);
        expect(usage.refundableDeposit).toBe(250);
    });

    it('never refunds below zero', () => {
        const usage = returnCharges({ pricePerHour: 85, bookedHours: 6, elapsedHours: 6, deposit: 100, damageFee: 300 });
        expect(usage.refundableDeposit).toBe(0);
        expect(usage.totalDue).toBe(300);
    });
});

describe('game clock', () => {
    it('converts real seconds into game hours', () => {
        const start = 1_000_000;
        expect(elapsedGameHours(start, start)).toBe(0);
        expect(elapsedGameHours(start, start + SECONDS_PER_GAME_HOUR * 1000)).toBeCloseTo(1, 6);
        expect(elapsedGameHours(start, start + SECONDS_PER_GAME_HOUR * 1000 * 6)).toBeCloseTo(6, 6);
    });

    it('ignores clocks that run backwards', () => {
        expect(elapsedGameHours(5000, 1000)).toBe(0);
    });
});
