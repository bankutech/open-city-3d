/**
 * Civic lots are hand-placed commercial buildings that are not part of the
 * BUILDING_DESTINATIONS landmark list. Each lot claims a whole block so the
 * procedural city leaves it empty (see hasCivicLotOnBlock in cityLayout.ts).
 */
export type CivicKind =
  | 'supermarket'
  | 'hospital'
  | 'police-station'
  | 'fire-station'
  | 'restaurant'
  | 'cafe'
  | 'shopping-mall'
  | 'school'
  | 'apartments'
  | 'hotel'
  | 'office'
  | 'bank'
  | 'petrol-station'
  | 'park'
  | 'bus-stop'
  | 'railway-station'
  | 'airport-terminal'
  | 'parking-garage'
  | 'industrial';

export interface CivicLot {
  id: string;
  name: string;
  kind: CivicKind;
  /** Only interactive lots open a panel or prompt. Others are exteriors until their interior is built. */
  interactive: boolean;
  /** Block centre, in world metres. Must be one of the 120 m block coordinates. */
  blockX: number;
  blockZ: number;
  /** Footprint of the building shell, centred on the block. */
  width: number;
  depth: number;
  /** Shopper stands here, just outside the glass doors. */
  doorOffsetZ: number;
  /** Radius within which the entrance prompt appears. */
  promptRadius: number;
}

export const CIVIC_LOTS: readonly CivicLot[] = [
  {
    id: 'city-grocery',
    name: 'City Grocery',
    kind: 'supermarket',
    interactive: true,
    blockX: -240,
    blockZ: 120,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'hospital--480--480',
    name: 'City General Hospital',
    kind: 'hospital',
    interactive: false,
    blockX: -480,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'police-station--360--480',
    name: 'Central Police Station',
    kind: 'police-station',
    interactive: false,
    blockX: -360,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'fire-station--240--480',
    name: 'Station 4 Fire House',
    kind: 'fire-station',
    interactive: false,
    blockX: -240,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'restaurant--120--480',
    name: 'Harbor Kitchen',
    kind: 'restaurant',
    interactive: false,
    blockX: -120,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'cafe-0--480',
    name: 'Corner Coffee House',
    kind: 'cafe',
    interactive: false,
    blockX: 0,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'shopping-mall-120--480',
    name: 'Riverside Mall',
    kind: 'shopping-mall',
    interactive: false,
    blockX: 120,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'school-240--480',
    name: 'Maple Street School',
    kind: 'school',
    interactive: false,
    blockX: 240,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'apartments-360--480',
    name: 'Linden Court Apartments',
    kind: 'apartments',
    interactive: false,
    blockX: 360,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'hotel-480--480',
    name: 'Bayview Grand Hotel',
    kind: 'hotel',
    interactive: false,
    blockX: 480,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'office--480--240',
    name: 'Meridian Office Tower',
    kind: 'office',
    interactive: false,
    blockX: -480,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'bank--360--240',
    name: 'First Civic Bank',
    kind: 'bank',
    interactive: false,
    blockX: -360,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'petrol-station--240--240',
    name: 'Quick Fuel Stop',
    kind: 'petrol-station',
    interactive: false,
    blockX: -240,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'park--120--240',
    name: 'Lakeside Park',
    kind: 'park',
    interactive: false,
    blockX: -120,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'bus-stop-0--240',
    name: 'Central Bus Terminal Stop',
    kind: 'bus-stop',
    interactive: false,
    blockX: 0,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'railway-station-120--240',
    name: 'Union Rail Station',
    kind: 'railway-station',
    interactive: false,
    blockX: 120,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'airport-terminal-240--240',
    name: 'Coastal Airport Terminal',
    kind: 'airport-terminal',
    interactive: false,
    blockX: 240,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'parking-garage-360--240',
    name: 'Market Street Parking',
    kind: 'parking-garage',
    interactive: false,
    blockX: 360,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
  {
    id: 'industrial-480--240',
    name: 'Northside Works',
    kind: 'industrial',
    interactive: false,
    blockX: 480,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2,
  },
];

export function getCivicLot(id: string): CivicLot | undefined {
  return CIVIC_LOTS.find((l) => l.id === id);
}

export function hasCivicLotOnBlock(bx: number, bz: number): boolean {
  return CIVIC_LOTS.some((l) => l.blockX === bx && l.blockZ === bz);
}

/** World position of the shopper's standing point at the entrance. */
export function civicLotDoorPoint(lot: CivicLot): [number, number] {
  return [lot.blockX, lot.blockZ + lot.doorOffsetZ - 1.5];
}
