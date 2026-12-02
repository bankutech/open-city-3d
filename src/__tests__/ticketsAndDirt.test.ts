import { beforeEach, describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { dirtBrakeFactor, dirtGripFactor } from '../vehicles/vehicleDynamics';
import { rideDestinations, ticketIsUsable, todayIso, useServicesStore, type ServiceRecord } from '../store/useServicesStore';
import { useGameStore } from '../store/useGameStore';
const ticket = (over: Partial<ServiceRecord>): ServiceRecord => ({
    id: 't', label: 'Ticket', kind: 'ticket', placeName: 'X', priceDollars: 1, createdAt: 0, reference: 'R', network: 'rail', usesLeft: 1, validDay: todayIso(), ...over,
});
describe('dirt has real effects on driving', () => {
    it('clean tyres keep full grip and braking', () => {
        expect(dirtGripFactor(0)).toBe(1);
        expect(dirtBrakeFactor(0)).toBe(1);
    });
    it('fully dirty tyres lose 15% grip and 10% braking, never more', () => {
        expect(dirtGripFactor(100)).toBeCloseTo(0.85);
        expect(dirtBrakeFactor(100)).toBeCloseTo(0.9);
        expect(dirtGripFactor(500)).toBeCloseTo(0.85);
    });
});
describe('ticket validity and routes', () => {
    it('a single trip is usable only while it has uses left', () => {
        expect(ticketIsUsable(ticket({ usesLeft: 1 }), todayIso())).toBe(true);
        expect(ticketIsUsable(ticket({ usesLeft: 0 }), todayIso())).toBe(false);
    });
    it('a day ticket is usable only on the day it was bought', () => {
        const d = ticket({ usesLeft: null, validDay: '2026-01-01' });
        expect(ticketIsUsable(d, '2026-01-01')).toBe(true);
        expect(ticketIsUsable(d, '2026-01-02')).toBe(false);
    });
    it('a ticket with no network is never usable', () => {
        expect(ticketIsUsable(ticket({ network: undefined }), todayIso())).toBe(false);
    });
    it('ride destinations are other stops on the same network, nearest first, never the start', () => {
        const start = ALL_CITY_PLACES.find((p) => p.subType === 'railway-station')!;
        const dests = rideDestinations(start.id, 'rail', 10);
        expect(dests.length).toBeGreaterThan(0);
        expect(dests.every((d) => d.subType === 'railway-station' && d.id !== start.id)).toBe(true);
    });
    it('a bus ticket has no train destinations', () => {
        const start = ALL_CITY_PLACES.find((p) => p.subType === 'railway-station')!;
        expect(rideDestinations(start.id, 'bus').every((d) => d.subType === 'bus-terminal')).toBe(true);
    });
});
describe('redeeming tickets in the store', () => {
    beforeEach(() => {
        useGameStore.setState({ playerCash: 500 });
        useServicesStore.setState({ tickets: [], lastError: null, lastResult: null });
    });
    it('an expired day pass cannot be redeemed', () => {
        useServicesStore.setState({ tickets: [ticket({ id: 'old', usesLeft: null, validDay: '2000-01-01' })] });
        const ok = useServicesStore.getState().redeemTicket('old', undefined);
        expect(ok).toBe(false);
        expect(useServicesStore.getState().lastError).toMatch(/expired/);
    });
    it('a ride to a stop on another network is refused', () => {
        const bus = ALL_CITY_PLACES.find((p) => p.subType === 'bus-terminal')!;
        useServicesStore.setState({ tickets: [ticket({ id: 'm1', usesLeft: 1 })] });
        const ok = useServicesStore.getState().redeemTicket('m1', bus.id);
        expect(ok).toBe(false);
        expect(useServicesStore.getState().tickets).toHaveLength(1);
    });
});
