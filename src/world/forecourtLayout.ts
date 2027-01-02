import {streetWidth} from './streetHierarchy';
import type { BuildingAsset } from '../config/assetRegistry';
import { ROAD_COORDS } from '../config/cityLayout';

/**
 * Geometry of an authored entrance forecourt.
 *
 * One source of truth for the arrival apron, its planters and bollards, and the
 * identity pylon — the renderer builds from this plan and the audit checks the
 * plan's footprints, so the two can never drift apart.
 */

const ROAD_PAD = 0.3;
const PYLON_HALF = 0.72;

/** True when a world point sits on a carriageway (roads are sunk below the kerb). */
export function onCarriageway(x: number, z: number, pad = 0): boolean {
    if (z >= -548 && z <= 428 && ROAD_COORDS.some((rx) => Math.abs(x - rx) <= streetWidth('north-south',rx) / 2 + pad))
        return true;
    if (x >= -548 && x <= 548 && z <= 428 && ROAD_COORDS.some((rz) => Math.abs(z - rz) <= streetWidth('east-west',rz) / 2 + pad))
        return true;
    return false;
}

/** How far the forecourt may reach along the entrance normal before it steps into the road. */
export function kerbReach(x: number, z: number, nx: number, nz: number): number {
    for (let d = 0.8; d <= 7; d += 0.2) {
        if (onCarriageway(x + nx * d, z + nz * d, ROAD_PAD))
            return Math.max(0.9, d - 0.4);
    }
    return 7;
}

export interface ForecourtPlan {
    /** Door anchor, walked back onto the sidewalk where the registry marker sits on asphalt. */
    ex: number;
    ez: number;
    /** Outward entrance normal. */
    nx: number;
    nz: number;
    span: number;
    /** Free pavement along the normal, taken at the door axis and both apron corners. */
    reach: number;
    apronOuter: number;
    apronDepth: number;
    apronMid: number;
    /** World position of the pylon, or null when no clear spot exists beside the door. */
    pylonAt: readonly [number, number] | null;
}

/** World point at local forecourt coordinates (+Z points away from the facade). */
export function forecourtPoint(plan: ForecourtPlan, lx: number, lz: number): [number, number] {
    return [plan.ex + plan.nx * lz + plan.nz * lx, plan.ez - plan.nx * lx + plan.nz * lz];
}

export function planForecourt(asset: BuildingAsset): ForecourtPlan | null {
    const [rawEx, rawEz] = asset.entrance;
    const dx = rawEx - asset.position[0];
    const dz = rawEz - asset.position[2];
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;

    // The registry marks the door ~2 m off the facade; on narrow perimeter blocks
    // that marker already lands on the asphalt, so walk it back onto the sidewalk.
    let ex = rawEx;
    let ez = rawEz;
    for (let i = 0; i < 16 && onCarriageway(ex, ez); i++) {
        ex -= nx * 0.5;
        ez -= nz * 0.5;
    }
    if (onCarriageway(ex, ez))
        return null;

    const localW = asset.facing === 'east' || asset.facing === 'west' ? asset.size[2] : asset.size[0];
    const span = Math.min(17, Math.max(9, localW * 0.62));
    const stash = (lx: number, lz: number): [number, number] => [ex + nx * lz + nz * lx, ez - nx * lx + nz * lz];

    // A corner block can have the kerb much closer than the door axis.
    const reach = Math.min(
        kerbReach(ex, ez, nx, nz),
        kerbReach(...stash(-span / 2, 0), nx, nz),
        kerbReach(...stash(span / 2, 0), nx, nz),
    );
    // Less than a body's width of pavement is not a forecourt; leave the sidewalk alone.
    if (reach < 1.6)
        return null;

    const apronOuter = Math.min(4.0, reach);
    const apronInner = -1.6;
    const pylonAt = placePylon(span, asset.massing.variant % 2 === 0 ? 1 : -1, stash);

    return {
        ex,
        ez,
        nx,
        nz,
        span,
        reach,
        apronOuter,
        apronDepth: Math.max(0.8, apronOuter - apronInner),
        apronMid: (apronOuter + apronInner) / 2,
        pylonAt,
    };
}

/** Walk the pylon in from the kerb until its plinth clears the asphalt. */
function placePylon(
    span: number,
    side: number,
    stash: (lx: number, lz: number) => [number, number],
): readonly [number, number] | null {
    for (const lz of [2.8, 2.2, 1.6]) {
        for (const lateral of [span * 0.5 + 1.7, span * 0.5 + 0.8, span * 0.5 - 0.1]) {
            const [cx, cz] = stash(side * lateral, lz);
            const clear = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
                .every(([sx, sz]) => !onCarriageway(cx + sx * PYLON_HALF, cz + sz * PYLON_HALF, 0.1));
            if (clear)
                return [cx, cz];
        }
    }
    return null;
}

export interface ForecourtFootprint {
    kind: 'apron' | 'pylon';
    corners: Array<[number, number]>;
}

/** Rotated footprints of the paved apron and the pylon plinth, for geometric checks. */
export function forecourtFootprints(plan: ForecourtPlan): ForecourtFootprint[] {
    const rect = (cx: number, cz: number, halfW: number, halfD: number): Array<[number, number]> =>
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [
            cx + plan.nz * sx * halfW + plan.nx * sz * halfD,
            cz - plan.nx * sx * halfW + plan.nz * sz * halfD,
        ]);

    const [ax, az] = forecourtPoint(plan, 0, plan.apronMid);
    const footprints: ForecourtFootprint[] = [
        { kind: 'apron', corners: rect(ax, az, plan.span / 2, plan.apronDepth / 2) },
    ];
    if (plan.pylonAt)
        footprints.push({ kind: 'pylon', corners: rect(plan.pylonAt[0], plan.pylonAt[1], PYLON_HALF, PYLON_HALF) });
    return footprints;
}

