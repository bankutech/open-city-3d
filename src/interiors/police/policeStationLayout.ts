export const POLICE_STATION_PLACE_ID = 'police-station--360--480';

export const POLICE_ROOM_HALF = 14;
export const POLICE_WALL_HEIGHT = 5.2;
export const POLICE_WALL_THICKNESS = 0.3;
export const POLICE_DOOR_HEIGHT = 2.9;
export const POLICE_SPAWN: readonly [number, number] = [0, 6.4];
export const POLICE_EXIT_POINT: readonly [number, number] = [0, 12.6];

export interface PoliceGap {
    from: number;
    to: number;
}

export interface PoliceWall {
    id: string;
    axis: 'x' | 'z';
    at: number;
    from: number;
    to: number;
    gaps: PoliceGap[];
}

const H = POLICE_ROOM_HALF;

export const POLICE_WALLS: readonly PoliceWall[] = [
    { id: 'outer-north', axis: 'x', at: -H, from: -H, to: H, gaps: [] },
    { id: 'outer-east', axis: 'z', at: H, from: -H, to: H, gaps: [] },
    { id: 'outer-west', axis: 'z', at: -H, from: -H, to: H, gaps: [] },
    { id: 'outer-south', axis: 'x', at: H, from: -H, to: H, gaps: [{ from: -2.4, to: 2.4 }] },

    { id: 'lobby-north', axis: 'x', at: 2, from: -H, to: H, gaps: [{ from: -1, to: 1 }] },
    { id: 'wc-west', axis: 'z', at: 9.5, from: 2, to: 6, gaps: [{ from: 3.0, to: 4.2 }] },
    { id: 'wc-south', axis: 'x', at: 6, from: 9.5, to: H, gaps: [] },

    {
        id: 'spine-west',
        axis: 'z',
        at: -2,
        from: -H,
        to: 2,
        gaps: [
            { from: -10.4, to: -8.6 }, // records
            { from: -4.9, to: -3.1 }, // interview room
            { from: -0.2, to: 1.2 }, // staff room
        ],
    },
    {
        id: 'spine-east',
        axis: 'z',
        at: 2,
        from: -H,
        to: 2,
        gaps: [
            { from: -9.2, to: -6.8 }, // officers' office
            { from: -3.9, to: -2.1 }, // briefing room
            { from: -0.2, to: 1.2 }, // evidence store
        ],
    },

    { id: 'west-records-interview', axis: 'x', at: -7, from: -H, to: -2, gaps: [] },
    { id: 'west-interview-staff', axis: 'x', at: -1, from: -H, to: -2, gaps: [] },
    { id: 'east-officers-briefing', axis: 'x', at: -5, from: 2, to: H, gaps: [] },
    { id: 'east-briefing-evidence', axis: 'x', at: -1, from: 2, to: H, gaps: [] },
];

export interface PoliceBlocker {
    id: string;
    x: number;
    z: number;
    w: number;
    d: number;
}

export function solidRuns(from: number, to: number, gaps: readonly PoliceGap[]): Array<[number, number]> {
    const sorted = [...gaps].sort((a, b) => a.from - b.from);
    const runs: Array<[number, number]> = [];
    let cursor = from;
    for (const g of sorted) {
        if (g.from > cursor)
            runs.push([cursor, g.from]);
        cursor = Math.max(cursor, g.to);
    }
    if (cursor < to)
        runs.push([cursor, to]);
    return runs;
}

export function wallBlockers(w: PoliceWall): PoliceBlocker[] {
    return solidRuns(w.from, w.to, w.gaps).map(([s, e], i) => {
        const mid = (s + e) / 2;
        const len = e - s;
        return w.axis === 'x'
            ? { id: `${w.id}-${i}`, x: mid, z: w.at, w: len, d: POLICE_WALL_THICKNESS }
            : { id: `${w.id}-${i}`, x: w.at, z: mid, w: POLICE_WALL_THICKNESS, d: len };
    });
}

export const POLICE_FURNITURE: readonly PoliceBlocker[] = [
    { id: 'reception-counter', x: 0, z: 9.2, w: 8, d: 1.2 },
    { id: 'complaints-kiosk', x: -10, z: 4, w: 1.4, d: 0.9 },
    { id: 'bench-a', x: -11.6, z: 8.8, w: 0.95, d: 2.6 },
    { id: 'bench-b', x: -11.6, z: 11.8, w: 0.95, d: 2.6 },
    { id: 'fire-safety-cabinet', x: -13.3, z: 5.8, w: 0.8, d: 0.8 },
    { id: 'plant-lobby-nw', x: -12.6, z: 2.8, w: 0.6, d: 0.6 },
    { id: 'plant-lobby-se', x: 12.4, z: 12.6, w: 0.6, d: 0.6 },
    { id: 'wc-cubicle', x: 13, z: 3.2, w: 1.2, d: 1.6 },
    { id: 'wc-basin', x: 10.9, z: 5.2, w: 0.9, d: 0.5 },
    { id: 'records-counter', x: -7, z: -11.2, w: 3.6, d: 1.0 },
    { id: 'records-shelf-west', x: -13.5, z: -10.5, w: 0.8, d: 3.6 },
    { id: 'records-shelf-north', x: -9.5, z: -13.5, w: 3.2, d: 0.8 },
    { id: 'interview-table', x: -8, z: -4, w: 2.4, d: 1.2 },
    { id: 'interview-chair-a', x: -9.6, z: -4, w: 0.6, d: 0.6 },
    { id: 'interview-chair-b', x: -6.4, z: -4, w: 0.6, d: 0.6 },
    { id: 'staff-lockers', x: -9, z: -0.5, w: 3, d: 0.8 },
    { id: 'staff-bench', x: -12.8, z: 0.9, w: 0.95, d: 1.8 },
    { id: 'officer-desk-a1', x: 5.2, z: -11.2, w: 2.2, d: 1 },
    { id: 'officer-desk-a2', x: 9, z: -11.2, w: 2.2, d: 1 },
    { id: 'officer-desk-b1', x: 5.2, z: -8, w: 2.2, d: 1 },
    { id: 'officer-desk-b2', x: 9, z: -8, w: 2.2, d: 1 },
    { id: 'officer-chair-a1', x: 5.2, z: -10.2, w: 0.6, d: 0.6 },
    { id: 'officer-chair-a2', x: 9, z: -10.2, w: 0.6, d: 0.6 },
    { id: 'officer-chair-b1', x: 5.2, z: -7.2, w: 0.6, d: 0.6 },
    { id: 'officer-chair-b2', x: 9, z: -7.2, w: 0.6, d: 0.6 },
    { id: 'server-rack', x: 13, z: -12.6, w: 1, d: 1 },
    { id: 'briefing-table', x: 8, z: -3, w: 4.8, d: 1.4 },
    { id: 'briefing-chair-n1', x: 6.4, z: -4.5, w: 0.6, d: 0.6 },
    { id: 'briefing-chair-n2', x: 8, z: -4.5, w: 0.6, d: 0.6 },
    { id: 'briefing-chair-n3', x: 9.6, z: -4.5, w: 0.6, d: 0.6 },
    { id: 'briefing-chair-s1', x: 6.4, z: -1.6, w: 0.6, d: 0.6 },
    { id: 'briefing-chair-s2', x: 8, z: -1.6, w: 0.6, d: 0.6 },
    { id: 'briefing-chair-s3', x: 9.6, z: -1.6, w: 0.6, d: 0.6 },
    { id: 'evidence-cage-shelf', x: 6, z: -0.5, w: 2.6, d: 0.8 },
    { id: 'evidence-wall-shelf', x: 13.5, z: 0.5, w: 0.8, d: 2.6 },
    { id: 'ground-lift-car', x: -7.5, z: 13.4, w: 2.8, d: 0.9 },
];

export const POLICE_BLOCKERS: readonly PoliceBlocker[] = [
    ...POLICE_WALLS.flatMap(wallBlockers),
    ...POLICE_FURNITURE,
];

export interface PoliceRoom {
    id: string;
    label: string;
    probe: readonly [number, number];
}

export const POLICE_ROOMS: readonly PoliceRoom[] = [
    { id: 'lobby', label: 'Public lobby', probe: [0, 12] },
    { id: 'wc', label: 'Public WC', probe: [11, 4] },
    { id: 'corridor', label: 'Spine corridor', probe: [0, -7] },
    { id: 'records', label: 'Records & archive', probe: [-11, -11] },
    { id: 'interview', label: 'Interview room', probe: [-11, -4] },
    { id: 'staff', label: 'Staff room', probe: [-11.5, 0.4] },
    { id: 'officers', label: "Officers' office", probe: [12, -10] },
    { id: 'briefing', label: 'Briefing room', probe: [3.2, -2.5] },
    { id: 'evidence', label: 'Evidence store', probe: [10, 0.5] },
];

export const POLICE_STATION_POINTS = {
    frontDesk: [0, 11.2] as const,
    kiosk: [-10, 5.4] as const,
    recordsCounter: [-7, -9.6] as const,
};

export const POLICE_PLAQUES: readonly { text: string; reason: string; x: number; y: number; z: number; rotationY: number }[] = [
    { text: 'RECORDS', reason: 'RESTRICTED · CASE FILES · STAFF ACCESS', x: -1.85, y: 2.7, z: -9.5, rotationY: Math.PI / 2 },
    { text: 'INTERVIEW ROOM', reason: 'OFFICERS ONLY · RECORDED ROOM', x: -1.85, y: 2.7, z: -4, rotationY: Math.PI / 2 },
    { text: 'STAFF ROOM', reason: 'STAFF ONLY · LOCKERS & BREAK AREA', x: -1.85, y: 2.7, z: 0.5, rotationY: Math.PI / 2 },
    { text: "OFFICERS' OFFICE", reason: 'OFFICERS AT WORK · PLEASE KNOCK', x: 1.85, y: 2.7, z: -8, rotationY: -Math.PI / 2 },
    { text: 'BRIEFING ROOM', reason: 'MEETING ROOM · BOOK WITH DUTY OFFICER', x: 1.85, y: 2.7, z: -3, rotationY: -Math.PI / 2 },
    { text: 'EVIDENCE STORE', reason: 'RESTRICTED · LOCKED FOR CHAIN OF CUSTODY', x: 1.85, y: 2.7, z: 0.5, rotationY: -Math.PI / 2 },
];
