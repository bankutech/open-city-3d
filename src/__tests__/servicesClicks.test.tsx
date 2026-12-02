import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { CivicInfoCard } from '../ui/CivicInfoCard';
import { PlaceDetailsPanel } from '../ui/PlaceDetailsPanel';
import { useGameStore } from '../store/useGameStore';
import { useGroceryStore } from '../store/useGroceryStore';
import { useServicesStore, todayIso } from '../store/useServicesStore';
import { useRecreationStore } from '../store/useRecreationStore';
import { EMPTY_PROGRESS } from '../economy/recreation';
vi.mock('../audio/AudioEngine', () => ({
    audioEngine: { playUiConfirm: () => { }, playSirenPulse: () => { }, playDoorTransition: () => { } },
}));
const placeWith = (subType: string, name?: string) => ALL_CITY_PLACES.find((p) => p.subType === subType && (!name || p.name === name))!;
function openPanel(placeId: string) {
    useGameStore.setState({ selectedPlaceId: placeId, introPlaying: false, isMapOpen: false, isPaused: false, activeInteriorId: null });
    return render(<PlaceDetailsPanel />);
}
function parkCar(id: string, x: number, z: number) {
    useGameStore.setState({
        vehicles: {
            [id]: { id, name: 'Test Car', vehicleClass: 'sedan', color: '#ffffff', position: [x, 0, z], yaw: 0, vx: 0, vz: 0, speed: 0, steerAngle: 0, occupied: false, headlights: false },
        } as any,
    });
}
beforeEach(() => {
    useGameStore.setState({ playerCash: 500, wantedLevel: 0, unpaidFines: 0, timeOfDay: 22, vehicles: {} as any, selectedPlaceId: null });
    useServicesStore.setState({ fuel: {}, condition: {}, dirt: {}, tickets: [], bookings: [], documents: [], lastError: null, lastResult: null });
    useRecreationStore.setState({ ...EMPTY_PROGRESS, active: null, lastError: null, lastResult: null });
});
afterEach(() => cleanup());
describe('clicking service buttons in the place panel', () => {
    it('clicking Fill up refuels the car parked at the pump and charges for it', () => {
        const pump = placeWith('petrol-pump');
        parkCar('car-a', pump.entrance[0] + 2, pump.entrance[1]);
        useServicesStore.setState({ fuel: { 'car-a': 50 } });
        openPanel(pump.id);
        fireEvent.click(screen.getByRole('button', { name: /Fill up/i }));
        expect(useServicesStore.getState().fuel['car-a']).toBe(100);
        expect(useGameStore.getState().playerCash).toBe(460);
    });
    it('clicking Fill up with no car close enough shows the reason and charges nothing', () => {
        const pump = placeWith('petrol-pump');
        openPanel(pump.id);
        fireEvent.click(screen.getByRole('button', { name: /Fill up/i }));
        expect(useGameStore.getState().playerCash).toBe(500);
        expect(screen.getByText(/No vehicle within/)).toBeTruthy();
    });
    it('clicking Car wash cleans the car parked at the wash', () => {
        const wash = placeWith('car-wash');
        parkCar('car-b', wash.entrance[0], wash.entrance[1] + 1);
        useServicesStore.setState({ dirt: { 'car-b': 60 } });
        openPanel(wash.id);
        fireEvent.click(screen.getByRole('button', { name: /^Car wash/ }));
        expect(useServicesStore.getState().dirt['car-b']).toBe(0);
        expect(useGameStore.getState().playerCash).toBe(488);
    });
    it('clicking a hotel room books it and records the receipt', () => {
        const hotel = placeWith('hotel');
        openPanel(hotel.id);
        fireEvent.click(screen.getByRole('button', { name: /Room · 1 night/i }));
        expect(useServicesStore.getState().bookings).toHaveLength(1);
        expect(useGameStore.getState().playerCash).toBe(380);
    });
    it('after booking, clicking Check in and sleep wakes the player at 07:00 and uses the booking', () => {
        const hotel = placeWith('hotel');
        openPanel(hotel.id);
        fireEvent.click(screen.getByRole('button', { name: /Room · 1 night/i }));
        fireEvent.click(screen.getByRole('button', { name: /Check in and sleep/i }));
        expect(useGameStore.getState().timeOfDay).toBe(7);
        expect(useServicesStore.getState().bookings).toHaveLength(0);
    });
    it('clicking Pay outstanding fines at a court clears the fine', () => {
        useGameStore.setState({ unpaidFines: 250 });
        openPanel(placeWith('court').id);
        fireEvent.click(screen.getByRole('button', { name: /Pay outstanding fines/i }));
        expect(useGameStore.getState().unpaidFines).toBe(0);
        expect(useGameStore.getState().playerCash).toBe(250);
    });
    it('clicking a cinema ticket and then using it gives the admission wellbeing reward', () => {
        const cinema = placeWith('multiplex');
        openPanel(cinema.id);
        fireEvent.click(screen.getByRole('button', { name: /Movie ticket/i }));
        expect(useServicesStore.getState().tickets).toHaveLength(1);
        fireEvent.click(screen.getByRole('button', { name: /Use Movie ticket/i }));
        expect(useRecreationStore.getState().wellbeing).toBe(2);
        expect(useServicesStore.getState().tickets).toHaveLength(0);
    });
    it('a single train trip is used to ride to another station, which is then taken away', () => {
        const from = placeWith('railway-station');
        openPanel(from.id);
        fireEvent.click(screen.getByRole('button', { name: /Rail ticket/i }));
        expect(useServicesStore.getState().tickets).toHaveLength(1);
        const rideButtons = screen.getAllByRole('button', { name: /Ride to/i });
        expect(rideButtons.length).toBeGreaterThan(0);
        fireEvent.click(rideButtons[0]);
        expect(useServicesStore.getState().tickets).toHaveLength(0);
        expect(useGameStore.getState().teleportTarget).not.toBeNull();
    });
    it('a day pass stays available to ride again the same day', () => {
        const from = placeWith('railway-station');
        useServicesStore.setState({
            tickets: [{ id: 'rail-ticket', label: 'Rail ticket', kind: 'ticket', placeName: from.name, priceDollars: 8, createdAt: Date.now(), reference: 'TIC-DAY', network: 'rail', usesLeft: null, validDay: todayIso() }],
        });
        openPanel(from.id);
        expect(screen.getAllByRole('button', { name: /Ride to/i }).length).toBeGreaterThan(0);
    });
    it('CivicInfoCard opens PlaceDetailsPanel interactive ATM/services from a civic lot door', () => {
        useGroceryStore.setState({ infoFor: 'bank--360--240' });
        render(<CivicInfoCard />);
        fireEvent.click(screen.getByRole('button', { name: /Use ATM & Bank Services/i }));
        expect(useGroceryStore.getState().infoFor).toBeNull();
        expect(useGameStore.getState().selectedPlaceId).toBe('bank--360--240');
    });
});
