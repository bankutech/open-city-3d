import { create } from 'zustand';
import type { VehicleClass } from '../config/cityLayout';
import { getCityPlaceById } from '../config/cityPlaces';
import { useGameStore } from '../store/useGameStore';
import {
    bookingReference,
    elapsedGameHours,
    quoteRental,
    rentalVehicleById,
    returnCharges,
    type RentalCategoryId,
    type RentalQuote,
} from './meridianFleet';

export type MeridianPanelMode = 'catalog' | 'return';

export const MERIDIAN_FLOOR_COUNT = 5;

export interface MeridianBooking {
    reference: string;
    vehicleId: string;
    vehicleName: string;
    vehicleClass: VehicleClass;
    color: string;
    durationId: string;
    hours: number;
    pricePerHour: number;
    total: number;
    depositHeld: number;
    serviceIds: string[];
    carId: string;
    startedAtMs: number;
    handedOver: boolean;
}

export interface MeridianReturnSummary {
    reference: string;
    bookedHours: number;
    elapsedHours: number;
    overtimeHours: number;
    lateFee: number;
    damageFee: number;
    totalDue: number;
    refund: number;
}

export interface MeridianState {
    floor: number;
    panelOpen: boolean;
    mode: MeridianPanelMode;
    selectedId: string;
    durationId: string;
    serviceIds: string[];
    categoryFilter: RentalCategoryId | 'all';
    quote: RentalQuote | null;
    booking: MeridianBooking | null;
    returnSummary: MeridianReturnSummary | null;
    notice: string | null;
    setFloor: (floor: number) => void;
    openPanel: (mode: MeridianPanelMode, vehicleId?: string) => void;
    closePanel: () => void;
    selectVehicle: (vehicleId: string) => void;
    setDuration: (durationId: string) => void;
    toggleService: (serviceId: string) => void;
    setCategoryFilter: (category: RentalCategoryId | 'all') => void;
    confirmBooking: () => { ok: boolean; message: string };
    handOver: () => { ok: boolean; message: string };
    inspectReturn: () => MeridianReturnSummary | null;
    completeReturn: () => { ok: boolean; message: string };
    clearNotice: () => void;
}

const DELIVERY_BAY: [number, number] = [-84, 55.4];

function deliveryPoint(): [number, number, number] {
    const place = getCityPlaceById('fac-luxury-car-rental');
    if (!place) return [DELIVERY_BAY[0], 0.04, DELIVERY_BAY[1]];
    return [place.entrance[0] + 6, 0.04, place.entrance[1] + 2.4];
}

let sequence = 0;

export const useMeridianRental = create<MeridianState>()((set, get) => ({
    floor: 1,
    panelOpen: false,
    mode: 'catalog',
    selectedId: 'meridian-viceroy-lwb',
    durationId: '6h',
    serviceIds: [],
    categoryFilter: 'all',
    quote: quoteRental('meridian-viceroy-lwb', '6h', []),
    booking: null,
    returnSummary: null,
    notice: null,
    setFloor: (floor) => set({ floor: Math.max(1, Math.min(MERIDIAN_FLOOR_COUNT, Math.round(floor))) }),
    openPanel: (mode, vehicleId) => set((s) => {
        const selectedId = vehicleId ?? s.selectedId;
        return {
            panelOpen: true,
            mode,
            selectedId,
            quote: mode === 'catalog' ? quoteRental(selectedId, s.durationId, s.serviceIds) : s.quote,
            returnSummary: mode === 'return' ? get().inspectReturn() : s.returnSummary,
        };
    }),
    closePanel: () => set({ panelOpen: false }),
    selectVehicle: (selectedId) => set((s) => ({ selectedId, quote: quoteRental(selectedId, s.durationId, s.serviceIds) })),
    setDuration: (durationId) => set((s) => ({ durationId, quote: quoteRental(s.selectedId, durationId, s.serviceIds) })),
    toggleService: (serviceId) => set((s) => {
        const serviceIds = s.serviceIds.includes(serviceId)
            ? s.serviceIds.filter((id) => id !== serviceId)
            : [...s.serviceIds, serviceId];
        return { serviceIds, quote: quoteRental(s.selectedId, s.durationId, serviceIds) };
    }),
    setCategoryFilter: (categoryFilter) => set({ categoryFilter }),
    confirmBooking: () => {
        const state = get();
        const quote = quoteRental(state.selectedId, state.durationId, state.serviceIds);
        if (!quote) return { ok: false, message: 'That vehicle is no longer in the collection.' };
        if (state.booking) return { ok: false, message: 'Return your current car before booking another.' };
        const wallet = useGameStore.getState();
        if (wallet.activeInteriorId && wallet.activeVehicleId) {
            return { ok: false, message: 'Exit the vehicle before booking.' };
        }
        if (wallet.playerCash < quote.dueNow) {
            return {
                ok: false,
                message: `Insufficient funds: ${quote.vehicle.name} needs $${quote.dueNow.toLocaleString()} and your wallet holds $${wallet.playerCash.toLocaleString()}.`,
            };
        }
        const paid = wallet.spendCash(quote.dueNow, `Meridian rental ${quote.vehicle.name}`);
        if (!paid) return { ok: false, message: 'Payment was declined by the wallet ledger.' };
        sequence += 1;
        const reference = bookingReference(Date.now() + sequence * 7919);
        const booking: MeridianBooking = {
            reference,
            vehicleId: quote.vehicle.id,
            vehicleName: quote.vehicle.name,
            vehicleClass: quote.vehicle.vehicleClass,
            color: quote.vehicle.color,
            durationId: quote.duration.id,
            hours: quote.duration.hours,
            pricePerHour: quote.vehicle.pricePerHour,
            total: quote.dueNow,
            depositHeld: quote.deposit,
            serviceIds: quote.services.map((s) => s.id),
            carId: `meridian-${reference.toLowerCase()}`,
            startedAtMs: Date.now(),
            handedOver: false,
        };
        set({ booking, notice: `Booking ${reference} confirmed. Collect at the delivery bay.` });
        return { ok: true, message: `Booking ${reference} confirmed.` };
    },
    handOver: () => {
        const booking = get().booking;
        if (!booking) return { ok: false, message: 'No active booking to hand over.' };
        const game = useGameStore.getState();
        if (!game.vehicles[booking.carId]) {
            const [x, y, z] = deliveryPoint();
            useGameStore.setState((s) => ({
                vehicles: {
                    ...s.vehicles,
                    [booking.carId]: {
                        id: booking.carId,
                        name: `${booking.vehicleName} · Meridian`,
                        vehicleClass: booking.vehicleClass,
                        color: booking.color,
                        position: [x, y, z],
                        yaw: Math.PI / 2,
                        vx: 0,
                        vz: 0,
                        speed: 0,
                        steerAngle: 0,
                        occupied: false,
                        headlights: false,
                    },
                },
            }));
        }
        set({ booking: { ...booking, handedOver: true }, notice: `${booking.vehicleName} is waiting in the delivery bay.` });
        return { ok: true, message: `${booking.vehicleName} delivered to the bay.` };
    },
    inspectReturn: () => {
        const booking = get().booking;
        if (!booking) {
            set({ notice: 'No active rental on this account.' });
            return null;
        }
        const elapsedHours = elapsedGameHours(booking.startedAtMs, Date.now());
        const usage = returnCharges({
            pricePerHour: booking.pricePerHour,
            bookedHours: booking.hours,
            elapsedHours,
            deposit: booking.depositHeld,
        });
        const summary: MeridianReturnSummary = {
            reference: booking.reference,
            bookedHours: booking.hours,
            elapsedHours: Math.round(elapsedHours * 10) / 10,
            overtimeHours: usage.overtimeHours,
            lateFee: usage.lateFee,
            damageFee: 0,
            totalDue: usage.totalDue,
            refund: usage.refundableDeposit,
        };
        set({ returnSummary: summary });
        return summary;
    },
    completeReturn: () => {
        const booking = get().booking;
        const summary = get().returnSummary ?? get().inspectReturn();
        if (!booking || !summary) return { ok: false, message: 'No rental record to close.' };
        const game = useGameStore.getState();
        if (game.activeVehicleId === booking.carId) {
            return { ok: false, message: 'Exit the car before handing back the keys.' };
        }
        if (summary.totalDue > 0) {
            if (game.playerCash < summary.totalDue) {
                return { ok: false, message: `Balance due is $${summary.totalDue.toLocaleString()} and the wallet holds less. Nothing was charged.` };
            }
            const paid = game.spendCash(summary.totalDue, `Meridian return ${booking.reference}`);
            if (!paid) return { ok: false, message: 'Return charge was declined. Nothing was charged.' };
        }
        useGameStore.setState((s) => {
            const vehicles = { ...s.vehicles };
            delete vehicles[booking.carId];
            return { vehicles };
        });
        const notice = summary.totalDue > 0
            ? `Return ${booking.reference} closed. Charged $${summary.totalDue.toLocaleString()} (${summary.overtimeHours} h overtime). Security hold released.`
            : `Return ${booking.reference} closed with no balance due. Security hold released.`;
        set({
            booking: null,
            returnSummary: null,
            panelOpen: false,
            notice,
        });
        useGameStore.getState().setRewardToast(notice.toUpperCase());
        return { ok: true, message: 'Rental returned.' };
    },
    clearNotice: () => set({ notice: null }),
}));

export function activeRentalCarId(): string | null {
    return useMeridianRental.getState().booking?.carId ?? null;
}

export function isVehicleAvailable(vehicleId: string): boolean {
    const booking = useMeridianRental.getState().booking;
    return !booking || booking.vehicleId !== vehicleId;
}

export function selectedFleetVehicle() {
    return rentalVehicleById(useMeridianRental.getState().selectedId);
}
