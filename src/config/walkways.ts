import { ARCH_CAUSEWAY_X, ARCH_CAUSEWAY_END_Z, BAYVIEW_ISLAND_CENTER, SIDEWALK_OUTER } from './cityLayout';

const LOOP_OFF = SIDEWALK_OUTER - 2.2;

export type Point = [number, number];
export type WalkwayKind = 'bridge' | 'promenade' | 'approach';

export interface Walkway {
    id: string;
    kind: WalkwayKind;
    points: Point[];
    closed?: boolean;
    width: number;
    serves?: string;
    joins?: Point[];
}

export const ISLAND_RING_RADIUS = 60;

function ring(cx: number, cz: number, r: number, n: number): Point[] {
    const out: Point[] = [];
    for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
        out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
    return out;
}

export const WALKWAYS: readonly Walkway[] = [
    {
        id: 'arch-causeway',
        kind: 'bridge',
        points: [
            [ARCH_CAUSEWAY_X, 480 - LOOP_OFF],
            [ARCH_CAUSEWAY_X, ARCH_CAUSEWAY_END_Z],
        ],
        width: 18,
        joins: [
            [-360 + LOOP_OFF, 480 - LOOP_OFF],
            [-240 - LOOP_OFF, 480 - LOOP_OFF],
        ],
    },
    {
        id: 'island-promenade',
        kind: 'promenade',
        points: ring(BAYVIEW_ISLAND_CENTER[0], BAYVIEW_ISLAND_CENTER[1], ISLAND_RING_RADIUS, 48),
        closed: true,
        width: 4,
    },
    {
        id: 'cargo-approach',
        kind: 'approach',
        serves: 'fac-air-cargo-terminal',
        points: [
            [-688, 120],
            [-688, 180],
            [-560, 180],
            [-480 - LOOP_OFF, 120 + LOOP_OFF],
        ],
        width: 4,
    },
];

export function subdividePolyline(points: readonly Point[], maxLen: number): Point[] {
    const out: Point[] = [points[0]];
    for (let i = 1; i < points.length; i++) {
        const [ax, az] = points[i - 1];
        const [bx, bz] = points[i];
        const len = Math.hypot(bx - ax, bz - az);
        const steps = Math.max(1, Math.ceil(len / maxLen));
        for (let k = 1; k <= steps; k++) {
            const t = k / steps;
            out.push([ax + (bx - ax) * t, az + (bz - az) * t]);
        }
    }
    return out;
}

export function walkwaySegments(w: Walkway): [Point, Point][] {
    const pts = w.closed ? [...w.points, w.points[0]] : w.points;
    const out: [Point, Point][] = [];
    for (let i = 1; i < pts.length; i++) out.push([pts[i - 1], pts[i]]);
    return out;
}
