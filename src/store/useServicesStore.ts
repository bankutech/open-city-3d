import { conditionAfterImpact } from '../vehicles/roadResponse';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ALL_CITY_PLACES, type CityPlace } from '../config/cityPlaces';
import { useRecreationStore } from './useRecreationStore';
import { ADMISSION_WELLBEING_GAIN, NETWORK_SUBTYPES, TICKET_RULES, METRES_PER_CONDITION_POINT, METRES_PER_DIRT_POINT, METRES_PER_FUEL_PERCENT, WAKE_HOUR, fuelCostDollars, repairCostDollars, type ServiceDef, } from '../economy/services';
import { useGameStore } from './useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { charge, toCents } from '../economy/wallet';
import { resolveSafeStorage } from './safeStorage';

export interface ActiveWashSession {
    placeId: string;
    vehicleId: string;
    startDirt: number;
    startedAt: number;
}
export interface ServiceRecord {
    id: string;
    label: string;
    kind: ServiceDef['kind'];
    placeName: string;
    priceDollars: number;
    createdAt: number;
    reference: string;
    usesLeft?: number | null;
    validDay?: string;
    network?: string;
}
export function todayIso(now = Date.now()): string {
    const d = new Date(now);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function ticketIsUsable(t: ServiceRecord, today: string): boolean {
    if (t.network === undefined)
        return false;
    if (t.usesLeft === null)
        return t.validDay === today;
    return (t.usesLeft ?? 0) > 0;
}
export function rideDestinations(fromPlaceId: string, network: string, limit = 4): CityPlace[] {
    if (!(network in NETWORK_SUBTYPES))
        return [];
    const subs = NETWORK_SUBTYPES[network as keyof typeof NETWORK_SUBTYPES];
    const from = ALL_CITY_PLACES.find((p) => p.id === fromPlaceId);
    if (!from)
        return [];
    return ALL_CITY_PLACES
        .filter((p) => subs.includes(p.subType) && p.id !== fromPlaceId)
        .sort((a, b) => Math.hypot(a.entrance[0] - from.entrance[0], a.entrance[1] - from.entrance[1]) -
        Math.hypot(b.entrance[0] - from.entrance[0], b.entrance[1] - from.entrance[1]))
        .slice(0, limit);
}
export const VEHICLE_SERVICE_RANGE_M = 14;
export interface ServicesState {
    fuel: Record<string, number>;
    condition: Record<string, number>;
    dirt: Record<string, number>;
    tickets: ServiceRecord[];
    bookings: ServiceRecord[];
    documents: ServiceRecord[];
    lastError: string | null;
    lastResult: string | null;
    museumPasses: string[];
    activeTourPlaceId: string | null;
    inspectedExhibits: string[];
    activeWash: ActiveWashSession | null;
    playerRefreshment: 'none' | 'coffee' | 'tray';
    purchase: (placeId: string, placeName: string, service: ServiceDef, now?: number) => boolean;
    redeemTicket: (ticketId: string, destinationPlaceId?: string, now?: number) => boolean;
    refuelNearest: (entrance: [
        number,
        number
    ], service: ServiceDef) => boolean;
    washNearest: (entrance: [
        number,
        number
    ], service: ServiceDef) => boolean;
    beginCarWashSession: (placeId: string, vehicleId: string, priceDollars?: number) => boolean;
    completeCarWashSession: (vehicleId: string) => void;
    purchaseMuseumTicket: (placeId: string, placeName: string, priceDollars?: number) => boolean;
    startGuidedMuseumTour: (placeId: string, placeName: string, priceDollars?: number) => boolean;
    inspectMuseumExhibit: (placeId: string, exhibitId: string, title: string) => boolean;
    setPlayerRefreshment: (kind: 'none' | 'coffee' | 'tray') => void;
    repairNearest: (entrance: [
        number,
        number
    ]) => boolean;
    recordImpact: (vehicleId: string, strength: number) => void;
    burnAndWear: (vehicleId: string, metres: number) => void;
    checkInAndSleep: (placeName: string) => boolean;
    clearMessages: () => void;
}
export function nearestVehicleId(entrance: [
    number,
    number
], range = VEHICLE_SERVICE_RANGE_M, vehicles: Record<string, {
    position: [
        number,
        number,
        number
    ];
}> = useGameStore.getState().vehicles): string | null {
    let best: string | null = null;
    let bestD = range;
    for (const id in vehicles) {
        const v = vehicles[id];
        const d = Math.hypot(v.position[0] - entrance[0], v.position[2] - entrance[1]);
        if (d < bestD) {
            bestD = d;
            best = id;
        }
    }
    return best;
}
function pay(dollars: number): boolean {
    if (dollars <= 0)
        return true;
    return charge({
        businessId: 'city-services',
        businessName: 'City Services',
        description: 'Service payment',
        amountCents: toCents(dollars),
        idempotencyKey: `svc:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 10)}`,
    });
}
export const useServicesStore = create<ServicesState>()(persist((set, get) => ({
    fuel: {},
    condition: {},
    dirt: {},
    tickets: [],
    bookings: [],
    documents: [],
    lastError: null,
    lastResult: null,
    museumPasses: [],
    activeTourPlaceId: null,
    inspectedExhibits: [],
    activeWash: null,
    playerRefreshment: 'none',
    purchase: (_placeId, placeName, service, now = Date.now()) => {
        if (service.kind === 'fuel' || service.kind === 'wash' || service.kind === 'repair') {
            set({ lastError: 'Choose a vehicle service from the list.' });
            return false;
        }
        if (service.kind === 'fine') {
            const owed = useGameStore.getState().unpaidFines;
            if (owed <= 0) {
                set({ lastError: 'You have no outstanding fines.', lastResult: null });
                return false;
            }
            if (!pay(owed)) {
                set({ lastError: `Not enough cash. Outstanding fines are $${owed}.`, lastResult: null });
                return false;
            }
            useGameStore.setState({ unpaidFines: 0 });
            set({ lastError: null, lastResult: `Fines paid · $${owed}` });
            return true;
        }
        if (service.kind === 'clear-wanted') {
            if (useGameStore.getState().wantedLevel <= 0) {
                set({ lastError: 'You have no wanted level to clear.', lastResult: null });
                return false;
            }
            if (!pay(service.priceDollars)) {
                set({ lastError: `Not enough cash. This costs $${service.priceDollars}.`, lastResult: null });
                return false;
            }
            useGameStore.getState().clearWanted(false);
            set({ lastError: null, lastResult: `${service.label} paid · $${service.priceDollars}` });
            return true;
        }
        if (!pay(service.priceDollars)) {
            set({ lastError: `Not enough cash. ${service.label} costs $${service.priceDollars}.`, lastResult: null });
            return false;
        }
        const rule = TICKET_RULES[service.id];
        const record: ServiceRecord = {
            id: `${service.id}-${now.toString(36)}`,
            label: service.label,
            kind: service.kind,
            placeName,
            priceDollars: service.priceDollars,
            createdAt: now,
            reference: `${service.kind.toUpperCase().slice(0, 3)}-${now.toString(36).slice(-6).toUpperCase()}`,
            ...(rule ? { network: rule.network, usesLeft: rule.uses, validDay: todayIso(now) } : {}),
        };
        if (service.kind === 'ticket')
            set((s) => ({ tickets: [record, ...s.tickets].slice(0, 30) }));
        else if (service.kind === 'booking')
            set((s) => ({ bookings: [record, ...s.bookings].slice(0, 30) }));
        else
            set((s) => ({ documents: [record, ...s.documents].slice(0, 30) }));
        if (service.id === 'flight-booking') {
            const gs = useGameStore.getState();
            const msg = `Attention passengers, boarding pass ${record.reference} for FreeCity Airlines is confirmed at Gate 3. Please proceed to the aircraft.`;
            if (!gs.muted) {
                audioEngine.playAirportAnnouncement(msg, Math.min(1, gs.masterVolume * gs.sfxVolume));
            }
            gs.setAirportAnnouncement({
                flight: 'FC-402',
                gate: 'GATE 3',
                destination: 'Sky Harbor',
                text: msg,
                expiresAt: Date.now() + 9000,
            });
        }
        set({ lastError: null, lastResult: `${service.label} · ref ${record.reference} · $${service.priceDollars}` });
        return true;
    },
    redeemTicket: (ticketId, destinationPlaceId, now = Date.now()) => {
        const ticket = get().tickets.find((t) => t.id === ticketId);
        if (!ticket) {
            set({ lastError: 'That ticket is no longer valid.', lastResult: null });
            return false;
        }
        if (!ticketIsUsable(ticket, todayIso(now))) {
            set({ lastError: 'This ticket has expired.', lastResult: null });
            return false;
        }
        const consume = () => set((s) => ({
            tickets: s.tickets
                .map((t) => (t.id === ticketId && t.usesLeft != null ? { ...t, usesLeft: t.usesLeft - 1 } : t))
                .filter((t) => !(t.id === ticketId && t.usesLeft === 0)),
        }));
        if (ticket.network === 'venue') {
            consume();
            useRecreationStore.getState().addProgress('wellbeing', ADMISSION_WELLBEING_GAIN);
            set({ lastError: null, lastResult: `Admitted to ${ticket.placeName} · +${ADMISSION_WELLBEING_GAIN} wellbeing` });
            return true;
        }
        const dest = destinationPlaceId ? ALL_CITY_PLACES.find((p) => p.id === destinationPlaceId) : undefined;
        const subs = NETWORK_SUBTYPES[ticket.network as keyof typeof NETWORK_SUBTYPES] ?? [];
        if (!dest || !subs.includes(dest.subType)) {
            set({ lastError: 'Choose a stop on this network.', lastResult: null });
            return false;
        }
        consume();
        useGameStore.getState().fastTravelToCoords([dest.entrance[0], 0.25, dest.entrance[1]], Math.PI);
        set({ lastError: null, lastResult: `Arrived at ${dest.name}` });
        return true;
    },
    refuelNearest: (entrance, service) => {
        const vehicleId = nearestVehicleId(entrance);
        if (!vehicleId) {
            set({ lastError: `No vehicle within ${VEHICLE_SERVICE_RANGE_M} m. Park closer to the pump.`, lastResult: null });
            return false;
        }
        const level = get().fuel[vehicleId] ?? 100;
        const cost = fuelCostDollars(level);
        if (cost === 0) {
            set({ lastError: 'The tank is already full.', lastResult: null });
            return false;
        }
        if (!pay(cost)) {
            set({ lastError: `Not enough cash. A top-up costs $${cost}.`, lastResult: null });
            return false;
        }
        set((s) => ({
            fuel: { ...s.fuel, [vehicleId]: 100 },
            lastError: null,
            lastResult: `${service.label} · $${cost}`,
        }));
        return true;
    },
    washNearest: (entrance, service) => {
        const vehicleId = nearestVehicleId(entrance);
        if (!vehicleId) {
            set({ lastError: `No vehicle within ${VEHICLE_SERVICE_RANGE_M} m. Drive closer to the wash.`, lastResult: null });
            return false;
        }
        if (!pay(service.priceDollars)) {
            set({ lastError: `Not enough cash. A wash costs $${service.priceDollars}.`, lastResult: null });
            return false;
        }
        set((s) => ({
            dirt: { ...s.dirt, [vehicleId]: 0 },
            lastError: null,
            lastResult: `${service.label} · $${service.priceDollars}`,
        }));
        return true;
    },
    repairNearest: (entrance) => {
        const vehicleId = nearestVehicleId(entrance);
        if (!vehicleId) {
            set({ lastError: `No vehicle within ${VEHICLE_SERVICE_RANGE_M} m. Drive closer to the garage.`, lastResult: null });
            return false;
        }
        const cond = get().condition[vehicleId] ?? 100;
        const cost = repairCostDollars(cond);
        if (cost === 0) {
            set({ lastError: 'The vehicle is already in full condition.', lastResult: null });
            return false;
        }
        if (!pay(cost)) {
            set({ lastError: `Not enough cash. The repair costs $${cost}.`, lastResult: null });
            return false;
        }
        set((s) => ({
            condition: { ...s.condition, [vehicleId]: 100 },
            lastError: null,
            lastResult: `Service and repair complete · $${cost}`,
        }));
        return true;
    },
    recordImpact: (vehicleId, strength) => set((s) => ({
        condition: {
            ...s.condition,
            [vehicleId]: conditionAfterImpact(s.condition[vehicleId] ?? 100, strength),
        },
    })),
    burnAndWear: (vehicleId, metres) => {
        if (metres <= 0)
            return;
        const fuel = get().fuel[vehicleId] ?? 100;
        const cond = get().condition[vehicleId] ?? 100;
        const dirt = get().dirt[vehicleId] ?? 0;
        set((s) => ({
            fuel: { ...s.fuel, [vehicleId]: Math.max(0, fuel - metres / METRES_PER_FUEL_PERCENT) },
            condition: { ...s.condition, [vehicleId]: Math.max(0, cond - metres / METRES_PER_CONDITION_POINT) },
            dirt: { ...s.dirt, [vehicleId]: Math.min(100, dirt + metres / METRES_PER_DIRT_POINT) },
        }));
    },
    checkInAndSleep: (placeName) => {
        const booking = get().bookings.find((b) => b.placeName === placeName);
        if (!booking) {
            set({ lastError: 'You have no booking here. Book a room first.', lastResult: null });
            return false;
        }
        set((s) => ({
            bookings: s.bookings.filter((b) => b.id !== booking.id),
            lastError: null,
            lastResult: `Checked in at ${placeName}. You wake at ${String(WAKE_HOUR).padStart(2, '0')}:00.`,
        }));
        useGameStore.getState().setTimeOfDay(WAKE_HOUR);
        return true;
    },
    beginCarWashSession: (placeId, vehicleId, priceDollars = 12) => {
        if (get().activeWash) return false;
        if (!pay(priceDollars)) {
            set({ lastError: `Not enough cash. Car wash costs $${priceDollars}.`, lastResult: null });
            return false;
        }
        const startDirt = get().dirt[vehicleId] ?? 0;
        set({
            activeWash: { placeId, vehicleId, startDirt, startedAt: Date.now() },
            lastError: null,
            lastResult: `HydroJet Wash Started · $${priceDollars}`,
        });
        return true;
    },
    completeCarWashSession: (vehicleId) => {
        set((s) => ({
            activeWash: null,
            dirt: { ...s.dirt, [vehicleId]: 0 },
            lastError: null,
            lastResult: 'Vehicle Spotless · Ceramic Shine Applied (0% Dirt)',
        }));
    },
    purchaseMuseumTicket: (placeId, placeName, priceDollars = 15) => {
        if (get().museumPasses.includes(placeId)) {
            set({ lastError: null, lastResult: `Admission pass verified for ${placeName}` });
            return true;
        }
        if (!pay(priceDollars)) {
            set({ lastError: `Not enough cash. Admission costs $${priceDollars}.`, lastResult: null });
            return false;
        }
        set((s) => ({
            museumPasses: [...s.museumPasses, placeId],
            lastError: null,
            lastResult: `Museum Admission Pass Issued · ${placeName} ($${priceDollars})`,
        }));
        useRecreationStore.getState().addProgress('wellbeing', ADMISSION_WELLBEING_GAIN);
        return true;
    },
    startGuidedMuseumTour: (placeId, placeName, priceDollars = 25) => {
        if (!pay(priceDollars)) {
            set({ lastError: `Not enough cash. Guided tour costs $${priceDollars}.`, lastResult: null });
            return false;
        }
        set((s) => ({
            museumPasses: s.museumPasses.includes(placeId) ? s.museumPasses : [...s.museumPasses, placeId],
            activeTourPlaceId: placeId,
            lastError: null,
            lastResult: `Joined Curator Guided Tour at ${placeName}`,
        }));
        useRecreationStore.getState().addProgress('wellbeing', 12);
        return true;
    },
    inspectMuseumExhibit: (placeId, exhibitId, title) => {
        const hasPass = get().museumPasses.includes(placeId);
        if (!hasPass) {
            set({ lastError: 'Purchase a Museum Ticket at Reception ($15) to unlock curated exhibits.', lastResult: null });
            return false;
        }
        const key = `${placeId}:${exhibitId}`;
        set((s) => ({
            inspectedExhibits: s.inspectedExhibits.includes(key) ? s.inspectedExhibits : [...s.inspectedExhibits, key],
            lastError: null,
            lastResult: `Inspected ${title}`,
        }));
        useRecreationStore.getState().addProgress('wellbeing', 4);
        return true;
    },
    setPlayerRefreshment: (playerRefreshment) => set({ playerRefreshment }),
    clearMessages: () => set({ lastError: null, lastResult: null }),
}), {
    name: 'open-city-services',
    version: 1,
    storage: createJSONStorage(() => resolveSafeStorage('__open-city-services-probe')),
    partialize: (s) => ({
        fuel: s.fuel,
        condition: s.condition,
        dirt: s.dirt,
        tickets: s.tickets,
        bookings: s.bookings,
        documents: s.documents,
        museumPasses: s.museumPasses,
        inspectedExhibits: s.inspectedExhibits,
    }),
}));
