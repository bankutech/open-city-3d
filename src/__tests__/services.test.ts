import { beforeEach, describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { getPlaceActions } from '../config/placeActions';
import { conditionSpeedFactor, fuelCostDollars, repairCostDollars, servicesForSubType, type ServiceDef, } from '../economy/services';
import { useGameStore } from '../store/useGameStore';
import { useServicesStore } from '../store/useServicesStore';
const svc = (subType: string, id: string): ServiceDef => servicesForSubType(subType).find((s) => s.id === id)!;
function parkCar(id: string, x: number, z: number) {
    useGameStore.setState({
        vehicles: {
            [id]: { id, name: 'Test', vehicleClass: 'sedan', color: '#fff', position: [x, 0, z], yaw: 0, vx: 0, vz: 0, speed: 0, steerAngle: 0, occupied: false, headlights: false },
        } as any,
    });
}
describe('service pricing and wear rules', () => {
    it('fuel and repair costs scale with how empty or damaged the vehicle is', () => {
        expect(fuelCostDollars(100)).toBe(0);
        expect(fuelCostDollars(50)).toBe(40);
        expect(fuelCostDollars(0)).toBe(80);
        expect(repairCostDollars(100)).toBe(0);
        expect(repairCostDollars(0)).toBe(50);
    });
    it('a worn vehicle tops out at 70% of its speed at zero condition, full at 100', () => {
        expect(conditionSpeedFactor(100)).toBe(1);
        expect(conditionSpeedFactor(0)).toBeCloseTo(0.7);
    });
    it('every service has a valid kind and a non-negative price', () => {
        const subs = new Set(ALL_CITY_PLACES.map((p) => p.subType));
        for (const sub of subs) {
            for (const s of servicesForSubType(sub)) {
                expect(['ticket', 'booking', 'fuel', 'wash', 'repair', 'document', 'clear-wanted', 'fine', 'sleep']).toContain(s.kind);
                expect(s.priceDollars).toBeGreaterThanOrEqual(0);
            }
        }
    });
    it('the places that offer services are exactly those with a service list', () => {
        for (const p of ALL_CITY_PLACES) {
            expect(getPlaceActions(p).includes('services')).toBe(servicesForSubType(p.subType).length > 0);
        }
    });
});
describe('services store', () => {
    beforeEach(() => {
        useGameStore.setState({ playerCash: 100, wantedLevel: 0, unpaidFines: 0, vehicles: {} as any });
        useServicesStore.setState({ fuel: {}, condition: {}, dirt: {}, tickets: [], bookings: [], documents: [], lastError: null, lastResult: null });
    });
    it('a cinema ticket is paid for and recorded', () => {
        const ok = useServicesStore.getState().purchase('cinema-1', 'Horizon Multiplex', svc('multiplex', 'movie-ticket'), 1000);
        expect(ok).toBe(true);
        expect(useGameStore.getState().playerCash).toBe(86);
        expect(useServicesStore.getState().tickets).toHaveLength(1);
        expect(useServicesStore.getState().tickets[0].placeName).toBe('Horizon Multiplex');
    });
    it('a hotel booking is recorded as a booking, not a ticket', () => {
        useGameStore.setState({ playerCash: 500 });
        useServicesStore.getState().purchase('hotel-1', 'Grand', svc('hotel', 'room-1n'), 1000);
        expect(useServicesStore.getState().bookings).toHaveLength(1);
        expect(useServicesStore.getState().tickets).toHaveLength(0);
    });
    it('a purchase the player cannot afford takes nothing and records nothing', () => {
        useGameStore.setState({ playerCash: 5 });
        const ok = useServicesStore.getState().purchase('cinema-1', 'Horizon', svc('multiplex', 'movie-ticket'));
        expect(ok).toBe(false);
        expect(useGameStore.getState().playerCash).toBe(5);
        expect(useServicesStore.getState().tickets).toHaveLength(0);
    });
    it('clearing a wanted level needs a wanted level and costs money', () => {
        const none = useServicesStore.getState().purchase('police-1', 'Central Police', svc('police-station', 'clear-wanted'));
        expect(none).toBe(false);
        useGameStore.setState({ wantedLevel: 2, playerCash: 500 });
        const paid = useServicesStore.getState().purchase('police-1', 'Central Police', svc('police-station', 'clear-wanted'));
        expect(paid).toBe(true);
        expect(useGameStore.getState().wantedLevel).toBe(0);
        expect(useGameStore.getState().playerCash).toBe(400);
    });
    it('fills the nearest car, charging for the missing fuel', () => {
        parkCar('car-1', 3, 0);
        useServicesStore.setState({ fuel: { 'car-1': 50 } });
        const ok = useServicesStore.getState().refuelNearest([0, 0], svc('petrol-pump', 'fill-up'));
        expect(ok).toBe(true);
        expect(useServicesStore.getState().fuel['car-1']).toBe(100);
        expect(useGameStore.getState().playerCash).toBe(60);
    });
    it('refuelling needs a car within range', () => {
        parkCar('far-car', 200, 200);
        const ok = useServicesStore.getState().refuelNearest([0, 0], svc('petrol-pump', 'fill-up'));
        expect(ok).toBe(false);
        expect(useServicesStore.getState().lastError).toMatch(/No vehicle within/);
    });
    it('repairs the nearest car to full condition for its cost', () => {
        parkCar('car-2', 1, 1);
        useServicesStore.setState({ condition: { 'car-2': 20 } });
        const ok = useServicesStore.getState().repairNearest([0, 0]);
        expect(ok).toBe(true);
        expect(useServicesStore.getState().condition['car-2']).toBe(100);
        expect(useGameStore.getState().playerCash).toBe(60);
    });
    it('driving burns fuel at 1% per 6 km and wears condition at 1 point per 10 km', () => {
        useServicesStore.getState().burnAndWear('car-3', 6000);
        expect(useServicesStore.getState().fuel['car-3']).toBeCloseTo(99);
        expect(useServicesStore.getState().condition['car-3']).toBeCloseTo(99.4);
    });
    it('fuel never goes below zero', () => {
        useServicesStore.setState({ fuel: { 'car-4': 0.5 } });
        useServicesStore.getState().burnAndWear('car-4', 100000);
        expect(useServicesStore.getState().fuel['car-4']).toBe(0);
    });
    it('driving builds dirt at 1 point per 2 km and a wash removes it', () => {
        useServicesStore.getState().burnAndWear('car-5', 4000);
        expect(useServicesStore.getState().dirt['car-5']).toBeCloseTo(2);
        parkCar('car-5', 1, 1);
        useServicesStore.getState().washNearest([0, 0], svc('car-wash', 'wash'));
        expect(useServicesStore.getState().dirt['car-5']).toBe(0);
        expect(useGameStore.getState().playerCash).toBe(88);
    });
    it('a police bust leaves an unpaid fine rather than taking cash', () => {
        useGameStore.setState({ playerCash: 500, stolenLoot: 0, wantedLevel: 2 });
        useGameStore.getState().arrestPlayer();
        expect(useGameStore.getState().unpaidFines).toBe(250);
        expect(useGameStore.getState().playerCash).toBe(500);
    });
    it('pays outstanding fines at a police station or court and clears them', () => {
        useGameStore.setState({ unpaidFines: 250, playerCash: 300 });
        const ok = useServicesStore.getState().purchase('police-1', 'Central Police', svc('police-station', 'pay-fine'));
        expect(ok).toBe(true);
        expect(useGameStore.getState().unpaidFines).toBe(0);
        expect(useGameStore.getState().playerCash).toBe(50);
    });
    it('refuses to take fines when nothing is owed', () => {
        const ok = useServicesStore.getState().purchase('court-1', 'Court', svc('court', 'pay-fine'));
        expect(ok).toBe(false);
        expect(useServicesStore.getState().lastError).toMatch(/no outstanding fines/);
    });
    it('checking in sleeps until morning and uses up the booking', () => {
        useGameStore.setState({ playerCash: 500, timeOfDay: 23 });
        useServicesStore.getState().purchase('hotel-1', 'Grand Hotel', svc('hotel', 'room-1n'), 1000);
        const ok = useServicesStore.getState().checkInAndSleep('Grand Hotel');
        expect(ok).toBe(true);
        expect(useGameStore.getState().timeOfDay).toBe(7);
        expect(useServicesStore.getState().bookings).toHaveLength(0);
    });
    it('cannot sleep at a hotel without a booking there', () => {
        const ok = useServicesStore.getState().checkInAndSleep('Grand Hotel');
        expect(ok).toBe(false);
        expect(useServicesStore.getState().lastError).toMatch(/no booking/);
    });
});
