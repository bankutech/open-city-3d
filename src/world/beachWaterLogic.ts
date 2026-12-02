import { BAYVIEW_ISLAND_CENTER, BAYVIEW_ISLAND_RADIUS, WATER_START_Z } from '../config/cityLayout';
export const BEACH_WATER_PARK_POS = [-54, 536] as const;
export const SLIDE_ENTRY_POS = [-51, 533] as const;
export const TUBE_RACK_POS = [-67, 540] as const;
export const SWIM_COVE_BOUNDS = {
    minX: -245,
    maxX: 335,
    shoreZ: WATER_START_Z - 0.8,
    maxZ: 705,
    waterSurfaceY: -0.42,
} as const;
export interface SwimTubeSpec {
    id: string;
    label: string;
    x: number;
    z: number;
    yaw: number;
    primaryColor: string;
    stripeColor: string;
    radius: number;
    tubeRadius: number;
    hasFlamingo?: boolean;
}
export const BEACH_SWIM_TUBES: readonly SwimTubeSpec[] = [
    { id: 'tube-coral', label: 'Coral Donut Tube', x: -60, z: 566, yaw: 0.4, primaryColor: '#fb7185', stripeColor: '#fff1f2', radius: 0.72, tubeRadius: 0.24 },
    { id: 'tube-sunny', label: 'Sunny Ring Float', x: -43, z: 568, yaw: -0.6, primaryColor: '#facc15', stripeColor: '#fef9c3', radius: 0.74, tubeRadius: 0.25 },
    { id: 'tube-aqua', label: 'Aqua Wave Tube', x: -74, z: 572, yaw: 1.1, primaryColor: '#06b6d4', stripeColor: '#ecfeff', radius: 0.72, tubeRadius: 0.24 },
    { id: 'tube-lime', label: 'Lime Splash Ring', x: -27, z: 565, yaw: -1.2, primaryColor: '#84cc16', stripeColor: '#f7fee7', radius: 0.7, tubeRadius: 0.23 },
    { id: 'tube-flamingo', label: 'Pink Flamingo Float', x: -11, z: 571, yaw: 0.2, primaryColor: '#f472b6', stripeColor: '#fdf2f8', radius: 0.78, tubeRadius: 0.26, hasFlamingo: true },
    { id: 'tube-sunset', label: 'Sunset Lounge Float', x: -52, z: 579, yaw: 2.1, primaryColor: '#f97316', stripeColor: '#fff7ed', radius: 0.76, tubeRadius: 0.25 },
    { id: 'tube-pier', label: 'Bayview Party Ring', x: 54, z: 567, yaw: -0.3, primaryColor: '#a855f7', stripeColor: '#faf5ff', radius: 0.74, tubeRadius: 0.24 },
];
export interface SlideWaypoint {
    x: number;
    y: number;
    z: number;
}
export const WATER_SLIDE_WAYPOINTS: readonly (readonly SlideWaypoint[])[] = [
    [
        { x: -53.8, y: 6.25, z: 536.2 },
        { x: -56.4, y: 5.1, z: 541.8 },
        { x: -59.8, y: 3.35, z: 547.8 },
        { x: -57.2, y: 1.85, z: 553.8 },
        { x: -60.2, y: 0.55, z: 559.5 },
        { x: -61.5, y: -0.3, z: 564.5 },
    ],
    [
        { x: -48.2, y: 6.25, z: 536.2 },
        { x: -47.0, y: 4.95, z: 542.5 },
        { x: -45.2, y: 3.1, z: 548.8 },
        { x: -43.8, y: 1.7, z: 554.8 },
        { x: -42.8, y: 0.45, z: 560.0 },
        { x: -42.5, y: -0.3, z: 564.5 },
    ],
];
export interface LiveSwimTubeState {
    x: number;
    z: number;
    yaw: number;
    speed: number;
}
export const liveSwimState: {
    slideIdx: number;
    slideProgress: number;
    tubes: Record<string, LiveSwimTubeState>;
} = {
    slideIdx: 0,
    slideProgress: 0,
    tubes: Object.fromEntries(BEACH_SWIM_TUBES.map((t) => [t.id, { x: t.x, z: t.z, yaw: t.yaw, speed: 0 }])),
};
export function resetSwimStateForTests() {
    liveSwimState.slideIdx = 0;
    liveSwimState.slideProgress = 0;
    for (const t of BEACH_SWIM_TUBES) {
        liveSwimState.tubes[t.id] = { x: t.x, z: t.z, yaw: t.yaw, speed: 0 };
    }
}
export function sampleWaterSlidePose(slideIdx: number, rawT: number): {
    x: number;
    y: number;
    z: number;
    yaw: number;
} {
    const pts = WATER_SLIDE_WAYPOINTS[((slideIdx % WATER_SLIDE_WAYPOINTS.length) + WATER_SLIDE_WAYPOINTS.length) % WATER_SLIDE_WAYPOINTS.length];
    const t = Math.max(0, Math.min(1, rawT));
    const segCount = pts.length - 1;
    const scaled = t * segCount;
    const idx = Math.min(segCount - 1, Math.floor(scaled));
    const localT = scaled - idx;
    const p0 = pts[Math.max(0, idx - 1)];
    const p1 = pts[idx];
    const p2 = pts[idx + 1];
    const p3 = pts[Math.min(segCount, idx + 2)];
    const tt = localT * localT;
    const ttt = tt * localT;
    const catmull = (a: number, b: number, c: number, d: number) => 0.5 *
        (2 * b +
            (-a + c) * localT +
            (2 * a - 5 * b + 4 * c - d) * tt +
            (-a + 3 * b - 3 * c + d) * ttt);
    const x = catmull(p0.x, p1.x, p2.x, p3.x);
    const y = catmull(p0.y, p1.y, p2.y, p3.y);
    const z = catmull(p0.z, p1.z, p2.z, p3.z);
    const dx = p2.x - p1.x;
    const dz = p2.z - p1.z;
    return { x, y, z, yaw: Math.atan2(dx, dz) };
}
export function isInOceanSwimZone(x: number, z: number, currentY = 0): boolean {
    if (currentY > 1.35)
        return false;
    if (z < SWIM_COVE_BOUNDS.shoreZ || z > SWIM_COVE_BOUNDS.maxZ)
        return false;
    if (x < SWIM_COVE_BOUNDS.minX || x > SWIM_COVE_BOUNDS.maxX)
        return false;
    const onCauseway = Math.abs(x - -300) <= 11.5 && z >= 425 && z <= 760;
    const onIsland = Math.hypot(x - BAYVIEW_ISLAND_CENTER[0], z - BAYVIEW_ISLAND_CENTER[1]) <= BAYVIEW_ISLAND_RADIUS - 3;
    return !onCauseway && !onIsland;
}
export function clampOceanSwimPos(nx: number, nz: number): [
    number,
    number
] {
    let x = Math.max(SWIM_COVE_BOUNDS.minX, Math.min(SWIM_COVE_BOUNDS.maxX, nx));
    let z = Math.max(SWIM_COVE_BOUNDS.shoreZ - 1.5, Math.min(SWIM_COVE_BOUNDS.maxZ, nz));
    if (z < 658) {
        for (const px of [100, 180, 260]) {
            if (Math.abs(x - px) < 5.6) {
                x = x >= px ? px + 5.6 : px - 5.6;
            }
        }
    }
    return [x, z];
}
export function findNearestSwimTube(px: number, pz: number, maxDist = 4.2): SwimTubeSpec | null {
    let best: SwimTubeSpec | null = null;
    let bestD = maxDist;
    for (const spec of BEACH_SWIM_TUBES) {
        const live = liveSwimState.tubes[spec.id] ?? spec;
        const d = Math.hypot(px - live.x, pz - live.z);
        if (d < bestD) {
            bestD = d;
            best = spec;
        }
    }
    return best;
}
