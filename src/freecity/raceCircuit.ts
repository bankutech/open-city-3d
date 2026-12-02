import type { Pt } from './geom';

export const RACE_BOUNDS = { minX: 608, maxX: 782, minZ: -152, maxZ: 212 } as const;
export const RACE_MARGIN_M = 12;

const RACE_CIRCUIT_DRAFT: readonly Pt[] = [
    [660, -108],
    [660, -60],
    [660, 0],
    [660, 60],
    [660, 120],
    [668, 150],
    [700, 170],
    [736, 150],
    [744, 110],
    [740, 70],
    [728, 40],
    [742, 10],
    [738, -30],
    [722, -60],
    [736, -90],
    [712, -106],
    [680, -110],
];

export const RACE_CIRCUIT_CONTROL: readonly Pt[] = RACE_CIRCUIT_DRAFT.map(([x, z]): Pt => [
    700 + (x - 700) * 1.2,
    30 + (z - 30) * 1.2,
]);

export function chaikinClosed(points: readonly Pt[], iterations: number): Pt[] {
    let pts: Pt[] = points.map(([x, z]) => [x, z]);
    for (let it = 0; it < iterations; it++) {
        const next: Pt[] = [];
        for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
            next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
        }
        pts = next;
    }
    return pts;
}

export function circuitCentreline(iterations = 3): Pt[] {
    return chaikinClosed(RACE_CIRCUIT_CONTROL, iterations);
}

export function loopLength(pts: readonly Pt[]): number {
    let total = 0;
    for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        total += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    return total;
}

export function minTurnRadius(pts: readonly Pt[]): number {
    let best = Infinity;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
        const a = pts[(i - 1 + n) % n];
        const b = pts[i];
        const c = pts[(i + 1) % n];
        const ab = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const bc = Math.hypot(c[0] - b[0], c[1] - b[1]);
        const ca = Math.hypot(a[0] - c[0], a[1] - c[1]);
        const area2 = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
        if (area2 < 1e-9) continue;
        const radius = (ab * bc * ca) / (2 * (area2 / 2));
        best = Math.min(best, radius);
    }
    return best;
}

export function longestStraight(pts: readonly Pt[], headingToleranceRad = 0.02): number {
    const n = pts.length;
    let best = 0;
    let run = 0;
    let runStart = 0;
    let prevHeading = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]);
    for (let i = 1; i <= n; i++) {
        const a = pts[i % n];
        const b = pts[(i + 1) % n];
        const h = Math.atan2(b[1] - a[1], b[0] - a[0]);
        let dh = Math.abs(h - prevHeading);
        if (dh > Math.PI) dh = 2 * Math.PI - dh;
        const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (dh < headingToleranceRad) {
            run += seg;
            best = Math.max(best, run);
        } else {
            run = 0;
            runStart = i;
        }
        prevHeading = h;
    }
    void runStart;
    return best;
}

function segmentsCross(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
    const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

export function selfIntersections(pts: readonly Pt[], skip = 6): number {
    const n = pts.length;
    let count = 0;
    for (let i = 0; i < n; i++) {
        for (let j = i + 2; j < n; j++) {
            if (i === 0 && j === n - 1) continue;
            if (Math.min(Math.abs(i - j), n - Math.abs(i - j)) < skip) continue;
            if (segmentsCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) count++;
        }
    }
    return count;
}

export function insideRaceBounds(pts: readonly Pt[]): boolean {
    return pts.every(([x, z]) =>
        x >= RACE_BOUNDS.minX + RACE_MARGIN_M && x <= RACE_BOUNDS.maxX - RACE_MARGIN_M
        && z >= RACE_BOUNDS.minZ + RACE_MARGIN_M && z <= RACE_BOUNDS.maxZ - RACE_MARGIN_M);
}
