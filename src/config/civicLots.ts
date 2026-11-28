/**
 * Civic lots are hand-placed commercial buildings that are not part of the
 * BUILDING_DESTINATIONS landmark list. Each lot claims a whole block so the
 * procedural city leaves it empty (see hasCivicLotOnBlock in cityLayout.ts).
 */
export interface CivicLot {
  id: string;
  name: string;
  kind: 'supermarket';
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
    blockX: -240,
    blockZ: 120,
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
