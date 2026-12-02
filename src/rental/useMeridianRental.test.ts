import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMeridianRental } from './useMeridianRental';
import { MERIDIAN_FLEET, SECONDS_PER_GAME_HOUR } from './meridianFleet';
import { useGameStore } from '../store/useGameStore';

const resetGame = () => {
    useGameStore.setState({
        playerCash: 5000,
        vehicles: {},
        activeVehicleId: null,
        activeInteriorId: null,
        bankLog: [],
    });
    useMeridianRental.setState({
        floor: 1,
        panelOpen: false,
        mode: 'catalog',
        selectedId: 'meridian-viceroy-lwb',
        durationId: '6h',
        serviceIds: [],
        categoryFilter: 'all',
        booking: null,
        returnSummary: null,
        notice: null,
    });
};

describe('Meridian rental lifecycle', () => {
    beforeEach(resetGame);

    it('charges the wallet and records a real booking', () => {
        const rental = useMeridianRental.getState();
        rental.selectVehicle('meridian-viceroy-lwb');
        rental.setDuration('6h');
        rental.toggleService('insurance');
        const quote = useMeridianRental.getState().quote!;
        const expected = quote.dueNow;

        const result = useMeridianRental.getState().confirmBooking();
        expect(result.ok).toBe(true);
        expect(useGameStore.getState().playerCash).toBe(5000 - expected);
        const booking = useMeridianRental.getState().booking;
        expect(booking).not.toBeNull();
        expect(booking!.reference).toMatch(/^MER-[A-Z2-9]{4}$/);
        expect(booking!.hours).toBe(6);
        expect(booking!.handedOver).toBe(false);
        expect(useGameStore.getState().vehicles[booking!.carId]).toBeUndefined();
    });

    it('refuses to book without funds and charges nothing', () => {
        useGameStore.setState({ playerCash: 5 });
        const result = useMeridianRental.getState().confirmBooking();
        expect(result.ok).toBe(false);
        expect(useGameStore.getState().playerCash).toBe(5);
        expect(useMeridianRental.getState().booking).toBeNull();
    });

    it('hands over the exact vehicle selected, once', () => {
        useMeridianRental.getState().selectVehicle('meridian-apex-gt');
        useMeridianRental.getState().setDuration('3h');
        expect(useMeridianRental.getState().confirmBooking().ok).toBe(true);
        const booking = useMeridianRental.getState().booking!;

        const handover = useMeridianRental.getState().handOver();
        expect(handover.ok).toBe(true);
        const car = useGameStore.getState().vehicles[booking.carId];
        expect(car).toBeDefined();
        expect(car.vehicleClass).toBe(MERIDIAN_FLEET.find((v) => v.id === 'meridian-apex-gt')!.vehicleClass);
        expect(car.name).toContain('Apex GT Coupe');
        expect(useMeridianRental.getState().booking!.handedOver).toBe(true);
    });

    it('will not hand over twice or without a booking', () => {
        expect(useMeridianRental.getState().handOver().ok).toBe(false);
        useMeridianRental.getState().confirmBooking();
        useMeridianRental.getState().handOver();
        const before = useGameStore.getState().playerCash;
        useMeridianRental.getState().handOver();
        expect(useGameStore.getState().playerCash).toBe(before);
    });

    it('settles overtime on return, deletes the car and keeps the record', () => {
        useMeridianRental.getState().selectVehicle('meridian-viceroy-lwb');
        useMeridianRental.getState().setDuration('1h');
        useMeridianRental.getState().confirmBooking();
        useMeridianRental.getState().handOver();
        const booking = useMeridianRental.getState().booking!;

        const pinnedNow = 1_750_000_000_000;
        vi.spyOn(Date, 'now').mockReturnValue(pinnedNow);
        useMeridianRental.setState({
            booking: { ...booking, startedAtMs: pinnedNow - SECONDS_PER_GAME_HOUR * 3 * 1000 },
        });
        const summary = useMeridianRental.getState().inspectReturn();
        expect(summary).not.toBeNull();
        expect(summary!.overtimeHours).toBe(2);
        expect(summary!.lateFee).toBe(85 * 2);

        const cashBefore = useGameStore.getState().playerCash;
        const result = useMeridianRental.getState().completeReturn();
        expect(result.ok).toBe(true);
        expect(useGameStore.getState().playerCash).toBe(cashBefore - 170);
        expect(useGameStore.getState().vehicles[booking.carId]).toBeUndefined();
        expect(useMeridianRental.getState().booking).toBeNull();
        expect(useMeridianRental.getState().panelOpen).toBe(false);
    });

    it('blocks return while the player is sitting in the rental car', () => {
        useMeridianRental.getState().confirmBooking();
        useMeridianRental.getState().handOver();
        const booking = useMeridianRental.getState().booking!;
        useGameStore.setState({ activeVehicleId: booking.carId });
        const result = useMeridianRental.getState().completeReturn();
        expect(result.ok).toBe(false);
        expect(useMeridianRental.getState().booking).not.toBeNull();
    });

    it('reports a missing rental record instead of charging', () => {
        useMeridianRental.setState({ booking: null, returnSummary: null });
        const before = useGameStore.getState().playerCash;
        expect(useMeridianRental.getState().completeReturn().ok).toBe(false);
        expect(useGameStore.getState().playerCash).toBe(before);
    });

    it('clamps floor changes to the five built floors', () => {
        useMeridianRental.getState().setFloor(9);
        expect(useMeridianRental.getState().floor).toBe(5);
        useMeridianRental.getState().setFloor(-2);
        expect(useMeridianRental.getState().floor).toBe(1);
    });
});

afterEach(() => {
    vi.restoreAllMocks();
});
