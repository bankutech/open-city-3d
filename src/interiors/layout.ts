export interface Opening {
    from: number;
    to: number;
    bottom: number;
    top: number;
    kind: 'door' | 'window';
}
export interface WallPiece {
    u0: number;
    u1: number;
    v0: number;
    v1: number;
}
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export function wallLayout(length: number, height: number, openings: Opening[]) {
    const solid: WallPiece[] = [];
    const glass: WallPiece[] = [];
    const sorted = [...openings].sort((a, b) => a.from - b.from);
    let cursor = 0;
    for (const o of sorted) {
        const from = clamp(o.from, 0, length);
        const to = clamp(o.to, 0, length);
        if (to <= from)
            continue;
        if (from > cursor)
            solid.push({ u0: cursor, u1: from, v0: 0, v1: height });
        const bottom = clamp(o.bottom, 0, height);
        const top = clamp(o.top, 0, height);
        if (bottom > 0)
            solid.push({ u0: from, u1: to, v0: 0, v1: bottom });
        if (top < height)
            solid.push({ u0: from, u1: to, v0: top, v1: height });
        if (o.kind === 'window' && top > bottom)
            glass.push({ u0: from, u1: to, v0: bottom, v1: top });
        cursor = Math.max(cursor, to);
    }
    if (cursor < length)
        solid.push({ u0: cursor, u1: length, v0: 0, v1: height });
    return { solid, glass };
}
export interface InteriorBlocker {
    x: number;
    z: number;
    hw: number;
    hd: number;
}
export const interiorBlockers: InteriorBlocker[] = [];
export function resolveInteriorCollision(x: number, z: number, radius: number): [
    number,
    number
] {
    let nx = x;
    let nz = z;
    for (let pass = 0; pass < 2; pass++) {
        for (const b of interiorBlockers) {
            const ex = b.hw + radius;
            const ez = b.hd + radius;
            const dx = nx - b.x;
            const dz = nz - b.z;
            if (Math.abs(dx) >= ex || Math.abs(dz) >= ez)
                continue;
            const penX = ex - Math.abs(dx);
            const penZ = ez - Math.abs(dz);
            if (penX < penZ)
                nx = b.x + (dx >= 0 ? ex : -ex);
            else
                nz = b.z + (dz >= 0 ? ez : -ez);
        }
    }
    return [nx, nz];
}
