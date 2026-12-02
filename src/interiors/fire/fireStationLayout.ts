import { solidRuns, wallBlockers, type PoliceBlocker, type PoliceGap, type PoliceWall } from '../police/policeStationLayout';
import { POLICE_UPPER_LIFT, POLICE_UPPER_PROBES, UPPER_WALLS } from '../police/policeUpperFloors';

export const FIRE_STATION_PLACE_ID = 'fire-station--240--480';
export const FIRE_H = 14;
export const FIRE_DOOR_HEIGHT = 2.9;
export const FIRE_WALL_HEIGHT = 5.2;

export interface FirePlaque {
    text: string;
    reason: string;
    x: number;
    y: number;
    z: number;
    rotationY: number;
}

const H = FIRE_H;

const GROUND_WALLS: readonly PoliceWall[] = [
    { id: 'outer-north', axis: 'x', at: -H, from: -H, to: H, gaps: [] },
    { id: 'outer-east', axis: 'z', at: H, from: -H, to: H, gaps: [] },
    { id: 'outer-west', axis: 'z', at: -H, from: -H, to: H, gaps: [] },
    { id: 'outer-south', axis: 'x', at: H, from: -H, to: H, gaps: [{ from: -1.2, to: 1.2 }] },
    { id: 'bay-crew', axis: 'z', at: -2, from: -H, to: H, gaps: [{ from: -6, to: -3.6 }] },
    { id: 'crew-lobby', axis: 'x', at: 4, from: -2, to: 4, gaps: [{ from: 0, to: 1.2 }] },
    { id: 'watch-lobby', axis: 'x', at: 4, from: 4, to: H, gaps: [{ from: 9, to: 11 }] },
    { id: 'crew-watch', axis: 'z', at: 4, from: -H, to: 4, gaps: [] },
    { id: 'toilets-west', axis: 'z', at: 11, from: 4, to: 7.5, gaps: [{ from: 5, to: 6.2 }] },
    { id: 'toilets-south', axis: 'x', at: 7.5, from: 11, to: H, gaps: [] },
];

const GROUND_FURNITURE: readonly PoliceBlocker[] = [
    { id: 'engine-1', x: -10, z: -7, w: 3.2, d: 9 },
    { id: 'engine-2', x: -10, z: 5, w: 3.2, d: 9 },
    { id: 'bay-workbench', x: -12.8, z: 12, w: 1.2, d: 3 },
    { id: 'crew-lockers', x: 1, z: -13.6, w: 5, d: 0.8 },
    { id: 'crew-bench', x: 0, z: -7, w: 2.6, d: 0.95 },
    { id: 'crew-table', x: 2.5, z: -1.5, w: 2, d: 1.2 },
    { id: 'watch-console', x: 9, z: -12, w: 4.4, d: 1.2 },
    { id: 'watch-chair', x: 9, z: -10.6, w: 0.6, d: 0.6 },
    { id: 'watch-rack', x: 13, z: -12.6, w: 1, d: 1 },
    { id: 'lobby-counter', x: 6, z: 9.2, w: 6, d: 1.2 },
    { id: 'lobby-kiosk', x: 2.2, z: 6.2, w: 1.4, d: 0.9 },
    { id: 'lobby-bench', x: 12.5, z: 12.8, w: 2.6, d: 0.95 },
    { id: 'lobby-cabinet', x: -1.4, z: 12.8, w: 0.6, d: 0.6 },
    { id: 'lift-car', x: 8.5, z: 13.4, w: 2.8, d: 0.9 },
    { id: 'toilet-cubicle', x: 13, z: 5.6, w: 1.2, d: 1.6 },
    { id: 'toilet-basin', x: 11.9, z: 6.9, w: 0.5, d: 0.6 },
];

const UPPER_FURNITURE: readonly PoliceBlocker[] = [
    { id: 'bunk-1', x: -10, z: -12, w: 2.2, d: 1.2 },
    { id: 'bunk-2', x: -6.5, z: -12, w: 2.2, d: 1.2 },
    { id: 'dorm-lockers', x: -13.5, z: -9.5, w: 0.8, d: 3.2 },
    { id: 'training-table', x: -8, z: -2, w: 3.6, d: 1.4 },
    { id: 'training-plant', x: -12.6, z: 1.2, w: 0.6, d: 0.6 },
    { id: 'gear-rack-1', x: 5.2, z: -12.2, w: 2.2, d: 1 },
    { id: 'gear-rack-2', x: 9, z: -12.2, w: 2.2, d: 1 },
    { id: 'gear-rack-3', x: 12.4, z: -12.2, w: 2.2, d: 1 },
    { id: 'upper-toilet', x: 4.2, z: -2.4, w: 1.2, d: 1.6 },
    { id: 'upper-shower', x: 5.2, z: 0.5, w: 0.8, d: 0.5 },
    { id: 'mess-table', x: 10, z: -1, w: 2.4, d: 1.2 },
    { id: 'mess-chair', x: 10, z: -2.4, w: 0.6, d: 0.6 },
    { id: 'upper-lift-car', x: POLICE_UPPER_LIFT.doorX, z: 13.4, w: 2.8, d: 0.9 },
];

export const FIRE_GROUND_PLAQUES: readonly FirePlaque[] = [
    { text: 'APPARATUS BAY', reason: 'STAFF ONLY · APPLIANCES READY · KEEP CLEAR', x: -1.85, y: 2.7, z: -9.5, rotationY: Math.PI / 2 },
    { text: 'CREW ROOM', reason: 'CREW ONLY · KIT & LOCKERS', x: 1.85, y: 2.7, z: -9.5, rotationY: -Math.PI / 2 },
    { text: 'WATCH ROOM', reason: 'STAFF ONLY · RADIO CONTROL', x: 11.85, y: 2.7, z: 0, rotationY: -Math.PI / 2 },
];

export const FIRE_UPPER_PLAQUES: readonly FirePlaque[] = [
    { text: 'DORMITORY', reason: 'CREW ONLY · REST PERIOD', x: -1.85, y: 2.7, z: -10.5, rotationY: Math.PI / 2 },
    { text: 'TRAINING ROOM', reason: 'BOOK WITH STATION OFFICER', x: -1.85, y: 2.7, z: -2, rotationY: Math.PI / 2 },
    { text: 'GEAR STORE', reason: 'RESTRICTED · PPE & EQUIPMENT', x: 1.85, y: 2.7, z: -8, rotationY: -Math.PI / 2 },
    { text: 'TOILETS & SHOWERS', reason: 'CREW ONLY', x: 1.85, y: 2.7, z: -1, rotationY: -Math.PI / 2 },
];

export const FIRE_GROUND_PROBES = {
    spawn: [0, 6.4] as [number, number],
    lobby: [0, 12] as [number, number],
    crew: [1, -10] as [number, number],
    watch: [8, -8] as [number, number],
    bay: [-8, -1] as [number, number],
    toilet: [11.6, 5.6] as [number, number],
    frontDesk: [6, 11.2] as [number, number],
    liftStation: [8.5, 11.4] as [number, number],
};

export const FIRE_UPPER_PROBES = POLICE_UPPER_PROBES;

export function fireGroundBlockers(): PoliceBlocker[] {
    return [...GROUND_WALLS.flatMap(wallBlockers), ...GROUND_FURNITURE];
}

export function fireUpperBlockers(): PoliceBlocker[] {
    return [...UPPER_WALLS.flatMap(wallBlockers), ...UPPER_FURNITURE];
}

export function getFireFloorData(floor: number): {
    walls: readonly PoliceWall[];
    blockers: PoliceBlocker[];
    plaques: readonly FirePlaque[];
} {
    if (floor <= 1)
        return { walls: GROUND_WALLS, blockers: fireGroundBlockers(), plaques: FIRE_GROUND_PLAQUES };
    return { walls: UPPER_WALLS, blockers: fireUpperBlockers(), plaques: FIRE_UPPER_PLAQUES };
}

export { solidRuns, type PoliceGap };
