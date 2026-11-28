// Services sold at real-world type of place. Prices are whole dollars, matching pocket cash.
// Each service has a clear, implemented effect. See useServicesStore for the handlers.

export type ServiceKind = 'ticket' | 'booking' | 'fuel' | 'wash' | 'repair' | 'document' | 'clear-wanted' | 'fine' | 'sleep';

export interface ServiceDef {
  id: string;
  label: string;
  kind: ServiceKind;
  priceDollars: number;
  detail: string;
}

const SERVICES: Record<string, ServiceDef[]> = {
  // Cinemas and theatres
  multiplex: [{ id: 'movie-ticket', label: 'Movie ticket', kind: 'ticket', priceDollars: 14, detail: 'One seat, next screening' }],
  theatre: [{ id: 'theatre-ticket', label: 'Theatre ticket', kind: 'ticket', priceDollars: 35, detail: 'One seat, tonight' }],
  // Stations and terminals
  'metro-station': [
    { id: 'single-trip', label: 'Single trip', kind: 'ticket', priceDollars: 2, detail: 'One metro journey' },
    { id: 'day-pass', label: 'Day pass', kind: 'ticket', priceDollars: 8, detail: 'Unlimited metro for one day' },
  ],
  'railway-station': [{ id: 'rail-ticket', label: 'Rail ticket', kind: 'ticket', priceDollars: 12, detail: 'Intercity seat' }],
  'bus-terminal': [{ id: 'bus-ticket', label: 'Intercity bus ticket', kind: 'ticket', priceDollars: 9, detail: 'Coach seat' }],
  airport: [{ id: 'flight-booking', label: 'Flight booking', kind: 'booking', priceDollars: 180, detail: 'Domestic one-way flight' }],
  'airport-terminal': [{ id: 'flight-booking', label: 'Flight booking', kind: 'booking', priceDollars: 180, detail: 'Domestic one-way flight' }],
  // Hotels and stays
  hotel: [
    { id: 'room-1n', label: 'Room · 1 night', kind: 'booking', priceDollars: 120, detail: 'Standard room' },
    { id: 'room-3n', label: 'Room · 3 nights', kind: 'booking', priceDollars: 330, detail: 'Standard room, three nights' },
  ],
  resort: [{ id: 'room-1n', label: 'Resort room · 1 night', kind: 'booking', priceDollars: 260, detail: 'Sea-view room' }],
  lodge: [{ id: 'room-1n', label: 'Lodge bed · 1 night', kind: 'booking', priceDollars: 45, detail: 'Shared lodge bed' }],
  'guest-house': [{ id: 'room-1n', label: 'Guest room · 1 night', kind: 'booking', priceDollars: 70, detail: 'Private guest room' }],
  hostel: [{ id: 'bed-1n', label: 'Dorm bed · 1 night', kind: 'booking', priceDollars: 25, detail: 'Shared dormitory bed' }],
  // Attractions
  'amusement-park': [{ id: 'park-entry', label: 'Day entry', kind: 'ticket', priceDollars: 35, detail: 'Full-day park access' }],
  // Fuel and charging
  'petrol-pump': [{ id: 'fill-up', label: 'Fill up', kind: 'fuel', priceDollars: 0, detail: 'Refuel a vehicle parked close by' }],
  'petrol-station': [{ id: 'fill-up', label: 'Fill up', kind: 'fuel', priceDollars: 0, detail: 'Refuel a vehicle parked close by' }],
  'ev-charging': [{ id: 'charge', label: 'Charge', kind: 'fuel', priceDollars: 0, detail: 'Top up a vehicle parked close by' }],
  // Car care
  'car-wash': [{ id: 'wash', label: 'Car wash', kind: 'wash', priceDollars: 12, detail: 'Wash the nearest vehicle' }],
  'car-service': [{ id: 'repair', label: 'Service and repair', kind: 'repair', priceDollars: 0, detail: 'Restore the nearest vehicle to full condition' }],
  garage: [{ id: 'repair', label: 'Service and repair', kind: 'repair', priceDollars: 0, detail: 'Restore the nearest vehicle to full condition' }],
  // Civic services
  'police-station': [
    { id: 'clearance', label: 'Police clearance certificate', kind: 'document', priceDollars: 15, detail: 'Official record of no pending matters' },
    { id: 'clear-wanted', label: 'Clear wanted level', kind: 'clear-wanted', priceDollars: 100, detail: 'Settle a wanted level with the station' },
    { id: 'pay-fine', label: 'Pay outstanding fines', kind: 'fine', priceDollars: 0, detail: 'Clear unpaid police fines' },
  ],
  'police-hq': [
    { id: 'clearance', label: 'Police clearance certificate', kind: 'document', priceDollars: 15, detail: 'Official record of no pending matters' },
    { id: 'clear-wanted', label: 'Clear wanted level', kind: 'clear-wanted', priceDollars: 100, detail: 'Settle a wanted level with headquarters' },
    { id: 'pay-fine', label: 'Pay outstanding fines', kind: 'fine', priceDollars: 0, detail: 'Clear unpaid police fines' },
  ],
  'government-office': [{ id: 'driving-licence', label: 'Driving licence', kind: 'document', priceDollars: 25, detail: 'Learner and full licence' }],
  'govt-service-centre': [{ id: 'driving-licence', label: 'Driving licence', kind: 'document', priceDollars: 25, detail: 'Learner and full licence' }],
  'rto-office': [{ id: 'driving-licence', label: 'Driving licence', kind: 'document', priceDollars: 25, detail: 'Learner and full licence' }],
  'passport-office': [{ id: 'passport', label: 'Passport application', kind: 'document', priceDollars: 60, detail: 'Standard passport, 10-year validity' }],
  court: [
    { id: 'case-record', label: 'Case record copy', kind: 'document', priceDollars: 5, detail: 'Certified copy of a public court record' },
    { id: 'pay-fine', label: 'Pay outstanding fines', kind: 'fine', priceDollars: 0, detail: 'Clear unpaid police fines at court' },
  ],
};

export function servicesForSubType(subType: string): ServiceDef[] {
  return SERVICES[subType] ?? [];
}

/** Repair cost in dollars for a vehicle at the given condition (0 to 100). */
/** Dirt builds up at 1 point per 2 km driven. A wash removes it all. */
export const METRES_PER_DIRT_POINT = 2000;
/** Hour the player wakes up after checking in and sleeping. */
export const WAKE_HOUR = 7;

export function repairCostDollars(condition: number): number {
  return Math.ceil(Math.max(0, 100 - condition) * 0.5);
}

/** Fuel or charge cost in dollars to top up from the given level (0 to 100). */
export function fuelCostDollars(level: number): number {
  return Math.ceil(Math.max(0, 100 - level) * 0.8);
}

/** Tank size and consumption: 100% is about 600 km, so 1% per 6 km. */
export const METRES_PER_FUEL_PERCENT = 6000;
/** Condition wears by 1 point per 10 km driven. */
export const METRES_PER_CONDITION_POINT = 10000;
/** Vehicles in worse condition top out lower; 0 condition keeps 70% of top speed. */
export function conditionSpeedFactor(condition: number): number {
  return 0.7 + 0.3 * (Math.max(0, Math.min(100, condition)) / 100);
}

// What each ticket lets the holder do. `uses: null` means a day ticket, valid until the end of the purchase day.
export interface TicketRule {
  network: 'metro' | 'rail' | 'bus' | 'air' | 'venue';
  uses: number | null;
}

export const TICKET_RULES: Record<string, TicketRule> = {
  'single-trip': { network: 'metro', uses: 1 },
  'day-pass': { network: 'metro', uses: null },
  'rail-ticket': { network: 'rail', uses: 1 },
  'bus-ticket': { network: 'bus', uses: 1 },
  'flight-booking': { network: 'air', uses: 1 },
  'movie-ticket': { network: 'venue', uses: 1 },
  'theatre-ticket': { network: 'venue', uses: 1 },
  'park-entry': { network: 'venue', uses: null },
};

/** Subtypes that a transport ticket can travel between. */
export const NETWORK_SUBTYPES: Record<'metro' | 'rail' | 'bus' | 'air', readonly string[]> = {
  metro: ['metro-station'],
  rail: ['railway-station'],
  bus: ['bus-terminal'],
  air: ['airport', 'airport-terminal'],
};

/** Reward for admission to a venue, paid to the recreation wellbeing score. */
export const ADMISSION_WELLBEING_GAIN = 2;
