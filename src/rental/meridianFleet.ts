import type { VehicleClass } from '../config/cityLayout';

export type RentalCategoryId =
    | 'executive-sedans'
    | 'luxury-suvs'
    | 'sports-gt'
    | 'electric-luxury'
    | 'special-collection';

export interface RentalCategory {
    id: RentalCategoryId;
    label: string;
    blurb: string;
}

export const RENTAL_CATEGORIES: readonly RentalCategory[] = [
    { id: 'executive-sedans', label: 'Executive Sedans', blurb: 'Chauffeured comfort and long-wheelbase quiet.' },
    { id: 'luxury-suvs', label: 'Luxury SUVs', blurb: 'Full-size presence with all-surface confidence.' },
    { id: 'sports-gt', label: 'Sports & Grand Touring', blurb: 'Two-seat pace and continent-crossing coupes.' },
    { id: 'electric-luxury', label: 'Electric Luxury', blurb: 'Silent drive, instant torque, zero tailpipe.' },
    { id: 'special-collection', label: 'Special Collection', blurb: 'Limited builds released by the week.' },
];

export interface RentalVehicle {
    id: string;
    name: string;
    category: RentalCategoryId;
    vehicleClass: VehicleClass;
    color: string;
    accent: string;
    seats: number;
    topSpeedKmh: number;
    drivetrain: string;
    rangeKm: number;
    condition: number;
    pricePerHour: number;
    deposit: number;
    tagline: string;
}

export const MERIDIAN_FLEET: readonly RentalVehicle[] = [
    {
        id: 'meridian-viceroy-lwb',
        name: 'Viceroy LWB Executive',
        category: 'executive-sedans',
        vehicleClass: 'sedan',
        color: '#0f172a',
        accent: '#d4af37',
        seats: 4,
        topSpeedKmh: 232,
        drivetrain: 'Rear-wheel drive',
        rangeKm: 640,
        condition: 96,
        pricePerHour: 85,
        deposit: 400,
        tagline: 'Long-wheelbase rear cabin with privacy glass and a whisper-quiet ride.',
    },
    {
        id: 'meridian-consul-chauffeur',
        name: 'Consul Chauffeur Edition',
        category: 'executive-sedans',
        vehicleClass: 'sedan',
        color: '#1e293b',
        accent: '#94a3b8',
        seats: 4,
        topSpeedKmh: 220,
        drivetrain: 'All-wheel drive',
        rangeKm: 590,
        condition: 92,
        pricePerHour: 72,
        deposit: 350,
        tagline: 'Chauffeur-tuned suspension and a rear seat built for working on the move.',
    },
    {
        id: 'meridian-sovereign-suv',
        name: 'Sovereign Full-Size SUV',
        category: 'luxury-suvs',
        vehicleClass: 'suv',
        color: '#0b1220',
        accent: '#d4af37',
        seats: 7,
        topSpeedKmh: 210,
        drivetrain: 'All-wheel drive',
        rangeKm: 560,
        condition: 94,
        pricePerHour: 96,
        deposit: 500,
        tagline: 'Three rows, four-zone climate and a cabin that stays level on broken tarmac.',
    },
    {
        id: 'meridian-terrane-sport',
        name: 'Terrane Sport SUV',
        category: 'luxury-suvs',
        vehicleClass: 'suv',
        color: '#334155',
        accent: '#38bdf8',
        seats: 5,
        topSpeedKmh: 265,
        drivetrain: 'All-wheel drive',
        rangeKm: 480,
        condition: 90,
        pricePerHour: 110,
        deposit: 600,
        tagline: 'Lowered, stiffened and quick: the SUV for a coastal road at dusk.',
    },
    {
        id: 'meridian-apex-gt',
        name: 'Apex GT Coupe',
        category: 'sports-gt',
        vehicleClass: 'sports',
        color: '#b91c1c',
        accent: '#fca5a5',
        seats: 2,
        topSpeedKmh: 318,
        drivetrain: 'Rear-wheel drive',
        rangeKm: 380,
        condition: 88,
        pricePerHour: 165,
        deposit: 900,
        tagline: 'Naturally aspirated V8, carbon buckets and a very short gearing.',
    },
    {
        id: 'meridian-corsa-spyder',
        name: 'Corsa Spyder',
        category: 'sports-gt',
        vehicleClass: 'sports',
        color: '#f8fafc',
        accent: '#f97316',
        seats: 2,
        topSpeedKmh: 305,
        drivetrain: 'Rear-wheel drive',
        rangeKm: 350,
        condition: 86,
        pricePerHour: 190,
        deposit: 1100,
        tagline: 'Open-top grand touring with a folding hardtop and a heated collar.',
    },
    {
        id: 'meridian-lumen-e',
        name: 'Lumen E Sedan',
        category: 'electric-luxury',
        vehicleClass: 'sedan',
        color: '#0e7490',
        accent: '#22d3ee',
        seats: 5,
        topSpeedKmh: 240,
        drivetrain: 'Dual-motor electric',
        rangeKm: 520,
        condition: 98,
        pricePerHour: 105,
        deposit: 550,
        tagline: 'Silent at any speed, with one-pedal driving tuned for the city grid.',
    },
    {
        id: 'meridian-lumen-e-suv',
        name: 'Lumen E SUV',
        category: 'electric-luxury',
        vehicleClass: 'suv',
        color: '#155e75',
        accent: '#67e8f9',
        seats: 7,
        topSpeedKmh: 218,
        drivetrain: 'Dual-motor electric',
        rangeKm: 470,
        condition: 95,
        pricePerHour: 122,
        deposit: 650,
        tagline: 'Electric family flagship with an air suspension that lowers for loading.',
    },
    {
        id: 'meridian-noir-edition',
        name: 'Noir Limited Edition',
        category: 'special-collection',
        vehicleClass: 'drift',
        color: '#111827',
        accent: '#a78bfa',
        seats: 2,
        topSpeedKmh: 290,
        drivetrain: 'Rear-wheel drive',
        rangeKm: 320,
        condition: 84,
        pricePerHour: 240,
        deposit: 1500,
        tagline: 'Forty-nine built. Matte charcoal, gold inlay, no badge on the nose.',
    },
    {
        id: 'meridian-tempest-rs',
        name: 'Tempest RS Track Pack',
        category: 'special-collection',
        vehicleClass: 'drift',
        color: '#7c2d12',
        accent: '#fdba74',
        seats: 2,
        topSpeedKmh: 300,
        drivetrain: 'Rear-wheel drive',
        rangeKm: 300,
        condition: 82,
        pricePerHour: 265,
        deposit: 1700,
        tagline: 'Road-legal track car with a roll cage, harnesses and no sound deadening.',
    },
];

export function rentalVehicleById(id: string | null | undefined): RentalVehicle | null {
    if (!id) return null;
    return MERIDIAN_FLEET.find((v) => v.id === id) ?? null;
}

export interface RentalDuration {
    id: string;
    hours: number;
    label: string;
}

export const RENTAL_DURATIONS: readonly RentalDuration[] = [
    { id: '1h', hours: 1, label: '1 hour' },
    { id: '3h', hours: 3, label: '3 hours' },
    { id: '6h', hours: 6, label: '6 hours' },
    { id: '12h', hours: 12, label: '12 hours' },
    { id: '24h', hours: 24, label: '24 hours' },
    { id: '3d', hours: 72, label: '3 days' },
];

export function rentalDurationById(id: string): RentalDuration {
    return RENTAL_DURATIONS.find((d) => d.id === id) ?? RENTAL_DURATIONS[0];
}

export interface RentalServiceOption {
    id: string;
    label: string;
    description: string;
    price: number;
}

export const RENTAL_SERVICES: readonly RentalServiceOption[] = [
    { id: 'delivery', label: 'Delivery to your location', description: 'A valet brings the car to any city address you name.', price: 45 },
    { id: 'insurance', label: 'Premium zero-excess insurance', description: 'Waives the excess on a covered return.', price: 60 },
    { id: 'additional-driver', label: 'Additional driver', description: 'Registers a second driver on the same booking.', price: 25 },
    { id: 'preparation', label: 'Special vehicle preparation', description: 'Detailed, fuelled and photographed before handover.', price: 35 },
];

export function rentalServiceById(id: string): RentalServiceOption | null {
    return RENTAL_SERVICES.find((s) => s.id === id) ?? null;
}

export interface RentalQuoteLine {
    label: string;
    amount: number;
}

export interface RentalQuote {
    vehicle: RentalVehicle;
    duration: RentalDuration;
    services: RentalServiceOption[];
    lines: RentalQuoteLine[];
    rentalSubtotal: number;
    servicesTotal: number;
    total: number;
    deposit: number;
    dueNow: number;
}

export function quoteRental(vehicleId: string, durationId: string, serviceIds: readonly string[]): RentalQuote | null {
    const vehicle = rentalVehicleById(vehicleId);
    if (!vehicle) return null;
    const duration = rentalDurationById(durationId);
    const services = serviceIds
        .map(rentalServiceById)
        .filter((s): s is RentalServiceOption => s !== null);
    const rentalSubtotal = vehicle.pricePerHour * duration.hours;
    const servicesTotal = services.reduce((sum, s) => sum + s.price, 0);
    const lines: RentalQuoteLine[] = [
        { label: `${vehicle.name} · ${duration.label}`, amount: rentalSubtotal },
        ...services.map((s) => ({ label: s.label, amount: s.price })),
    ];
    return {
        vehicle,
        duration,
        services,
        lines,
        rentalSubtotal,
        servicesTotal,
        total: rentalSubtotal + servicesTotal,
        deposit: vehicle.deposit,
        dueNow: rentalSubtotal + servicesTotal,
    };
}

const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function bookingReference(seed: number): string {
    let n = Math.abs(Math.floor(seed)) % 1_000_000;
    let out = '';
    for (let i = 0; i < 4; i++) {
        out += REF_ALPHABET[n % REF_ALPHABET.length];
        n = Math.floor(n / REF_ALPHABET.length) + 17;
    }
    return `MER-${out}`;
}

export interface RentalUsage {
    overtimeHours: number;
    lateFee: number;
    totalDue: number;
    refundableDeposit: number;
}

export function returnCharges(input: {
    pricePerHour: number;
    bookedHours: number;
    elapsedHours: number;
    deposit: number;
    damageFee?: number;
}): RentalUsage {
    const elapsed = Math.max(0, input.elapsedHours);
    const overtime = Math.max(0, elapsed - input.bookedHours);
    const overtimeHours = overtime > 0 ? Math.ceil(overtime) : 0;
    const damage = Math.max(0, input.damageFee ?? 0);
    const lateFee = overtimeHours * input.pricePerHour;
    return {
        overtimeHours,
        lateFee,
        totalDue: lateFee + damage,
        refundableDeposit: Math.max(0, input.deposit - damage),
    };
}

export const SECONDS_PER_GAME_HOUR = 83;

export function elapsedGameHours(startedAtMs: number, nowMs: number): number {
    const seconds = Math.max(0, (nowMs - startedAtMs) / 1000);
    return seconds / SECONDS_PER_GAME_HOUR;
}

export function formatMoney(amount: number): string {
    return `$${Math.round(amount).toLocaleString('en-US')}`;
}
