import type { CivicLot } from '../config/civicLots';

export interface LotBox {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    maxY: number;
}

const POLICE_STATION_BOXES: readonly LotBox[] = [
    { minX: -17, maxX: 17, minZ: -9, maxZ: 7, maxY: 12.3 },
    { minX: -6, maxX: 6, minZ: -16, maxZ: -9, maxY: 12.3 },
    { minX: 17, maxX: 25, minZ: -6, maxZ: 6, maxY: 7.8 },
    { minX: -25, maxX: -17, minZ: -4, maxZ: 8, maxY: 5.5 },
];

const FIRE_STATION_BOXES: readonly LotBox[] = [
    { minX: -26, maxX: 26, minZ: -17, maxZ: -7, maxY: 6.5 },
    { minX: -20, maxX: 14, minZ: -7, maxZ: 11, maxY: 12.3 },
    { minX: 17.5, maxX: 24.5, minZ: 0.5, maxZ: 7.5, maxY: 18.5 },
];

const MASSING: Record<string, readonly LotBox[]> = {
    'police-station--360--480': POLICE_STATION_BOXES,
    'fire-station--240--480': FIRE_STATION_BOXES,
};

export function civicLotColliderBoxes(lot: CivicLot): LotBox[] {
    const local = MASSING[lot.id];
    if (!local) {
        return [{
            minX: lot.blockX - lot.width / 2,
            maxX: lot.blockX + lot.width / 2,
            minZ: lot.blockZ - lot.depth / 2,
            maxZ: lot.blockZ + lot.depth / 2,
            maxY: 9.5,
        }];
    }
    return local.map((b) => ({
        minX: lot.blockX + b.minX,
        maxX: lot.blockX + b.maxX,
        minZ: lot.blockZ + b.minZ,
        maxZ: lot.blockZ + b.maxZ,
        maxY: b.maxY,
    }));
}
