import { SUBTYPE_META } from '../config/cityCatalog';
import type { LotBox } from './civicCollisionBoxes';

export interface ForecourtFacility {
    id: string;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    facing: 'north' | 'south' | 'east' | 'west';
    subType: string;
}

const MART_HALF_FRACTION_X = 0.275;
const MART_Z_FRACTIONS: readonly [number, number] = [-0.45, -0.19];
const MART_HEIGHT = 5;
const POST_X = 7;
const POST_Z = 2;
const POST_HALF = 0.4;
const POST_TOP = 5.4;

export function isFuelForecourt(fac: Pick<ForecourtFacility, 'subType'>): boolean {
    return SUBTYPE_META[fac.subType as keyof typeof SUBTYPE_META]?.archKind === 'fuel-ev-canopy';
}

export function isCarWashBay(fac: Pick<ForecourtFacility, 'subType'>): boolean {
    return SUBTYPE_META[fac.subType as keyof typeof SUBTYPE_META]?.archKind === 'car-wash-bay';
}

export function carWashBoxes(fac: ForecourtFacility): LotBox[] {
    const east = fac.facing === 'east' || fac.facing === 'west';
    const localW = east ? fac.d : fac.w;
    const localD = east ? fac.w : fac.d;
    const hw = localW * 0.5;
    const hd = localD * 0.42;
    return [
        rectToWorld(fac, -hw + 0.5, -3.9, -hd, hd, fac.h),
        rectToWorld(fac, 3.9, hw - 0.5, -hd, hd, fac.h),
    ];
}

function yawFor(facing: ForecourtFacility['facing']): number {
    switch (facing) {
        case 'south':
            return 0;
        case 'north':
            return Math.PI;
        case 'east':
            return Math.PI * 0.5;
        case 'west':
            return -Math.PI * 0.5;
    }
}

function rectToWorld(fac: ForecourtFacility, lx0: number, lx1: number, lz0: number, lz1: number, maxY: number): LotBox {
    const t = yawFor(fac.facing);
    const c = Math.cos(t);
    const s = Math.sin(t);
    const corners: Array<[number, number]> = [[lx0, lz0], [lx0, lz1], [lx1, lz0], [lx1, lz1]];
    const pts = corners.map(([lx, lz]) => [fac.x + lx * c + lz * s, fac.z - lx * s + lz * c] as const);
    return {
        minX: Math.min(...pts.map((p) => p[0])),
        maxX: Math.max(...pts.map((p) => p[0])),
        minZ: Math.min(...pts.map((p) => p[1])),
        maxZ: Math.max(...pts.map((p) => p[1])),
        maxY,
    };
}

export function fuelForecourtBoxes(fac: ForecourtFacility): LotBox[] {
    const east = fac.facing === 'east' || fac.facing === 'west';
    const localW = east ? fac.d : fac.w;
    const localD = east ? fac.w : fac.d;
    const martX = localW * MART_HALF_FRACTION_X;
    const martZ0 = localD * MART_Z_FRACTIONS[0];
    const martZ1 = localD * MART_Z_FRACTIONS[1];
    return [
        rectToWorld(fac, -martX, martX, martZ0, martZ1, MART_HEIGHT),
        rectToWorld(fac, -POST_X - POST_HALF, -POST_X + POST_HALF, POST_Z - POST_HALF, POST_Z + POST_HALF, POST_TOP),
        rectToWorld(fac, POST_X - POST_HALF, POST_X + POST_HALF, POST_Z - POST_HALF, POST_Z + POST_HALF, POST_TOP),
    ];
}
