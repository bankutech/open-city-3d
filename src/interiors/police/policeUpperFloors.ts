import { wallBlockers, type PoliceBlocker, type PoliceGap, type PoliceWall } from './policeStationLayout';
import { POLICE_BLOCKERS, POLICE_PLAQUES, POLICE_WALLS, type PoliceRoom } from './policeStationLayout';

const H = 14;

export const POLICE_UPPER_LIFT = { doorX: -7.5, doorZ: 13.6, stationZ: 11.4 } as const;

export const UPPER_WALLS: readonly PoliceWall[] = [
    { id: 'outer-north', axis: 'x', at: -H, from: -H, to: H, gaps: [] },
    { id: 'outer-east', axis: 'z', at: H, from: -H, to: H, gaps: [] },
    { id: 'outer-west', axis: 'z', at: -H, from: -H, to: H, gaps: [] },
    { id: 'outer-south', axis: 'x', at: H, from: -H, to: H, gaps: [] },
    { id: 'lobby-wall', axis: 'x', at: 2, from: -H, to: H, gaps: [{ from: -2, to: 2 } as PoliceGap, { from: 9, to: 11 }] },
    {
        id: 'spine-west',
        axis: 'z',
        at: -2,
        from: -H,
        to: 2,
        gaps: [{ from: -11.6, to: -9.4 }, { from: -3, to: -1 }],
    },
    {
        id: 'spine-east',
        axis: 'z',
        at: 2,
        from: -H,
        to: 2,
        gaps: [{ from: -9.2, to: -6.8 }, { from: -1.6, to: -0.4 }],
    },
    { id: 'west-investigation-meeting', axis: 'x', at: -6, from: -H, to: -2, gaps: [] },
    { id: 'east-open-restroom', axis: 'x', at: -4, from: 2, to: H, gaps: [] },
    { id: 'east-restroom-supervisor', axis: 'z', at: 6, from: -4, to: 2, gaps: [] },
];

const UPPER_FURNITURE: readonly PoliceBlocker[] = [
    { id: 'inv-desk-1', x: -10, z: -12.2, w: 2.2, d: 1 },
    { id: 'inv-desk-2', x: -6.5, z: -12.2, w: 2.2, d: 1 },
    { id: 'inv-chair-1', x: -10, z: -10.8, w: 0.6, d: 0.6 },
    { id: 'inv-chair-2', x: -6.5, z: -10.8, w: 0.6, d: 0.6 },
    { id: 'inv-shelf', x: -13.5, z: -9.5, w: 0.8, d: 3.2 },
    { id: 'meet-table', x: -8, z: -2, w: 3.6, d: 1.4 },
    { id: 'meet-chair-n', x: -8, z: -3.6, w: 0.6, d: 0.6 },
    { id: 'meet-chair-s', x: -8, z: -0.4, w: 0.6, d: 0.6 },
    { id: 'meet-plant', x: -12.6, z: 1.2, w: 0.6, d: 0.6 },
    { id: 'open-desk-1', x: 5.2, z: -12.2, w: 2.2, d: 1 },
    { id: 'open-desk-2', x: 9, z: -12.2, w: 2.2, d: 1 },
    { id: 'open-desk-3', x: 12.4, z: -12.2, w: 2.2, d: 1 },
    { id: 'open-desk-4', x: 9, z: -9, w: 2.2, d: 1 },
    { id: 'open-chair-1', x: 5.2, z: -11, w: 0.6, d: 0.6 },
    { id: 'open-chair-2', x: 9, z: -11, w: 0.6, d: 0.6 },
    { id: 'open-chair-3', x: 12.4, z: -11, w: 0.6, d: 0.6 },
    { id: 'open-chair-4', x: 9, z: -7.8, w: 0.6, d: 0.6 },
    { id: 'restroom-cubicle', x: 4.2, z: -2.4, w: 1.2, d: 1.6 },
    { id: 'restroom-basin', x: 5.2, z: 0.5, w: 0.8, d: 0.5 },
    { id: 'sup-desk', x: 10, z: -1, w: 2.4, d: 1.2 },
    { id: 'sup-chair', x: 10, z: -2.4, w: 0.6, d: 0.6 },
    { id: 'upper-lift-car', x: POLICE_UPPER_LIFT.doorX, z: 13.4, w: 2.8, d: 0.9 },
    { id: 'upper-bench', x: -11.6, z: 9, w: 0.95, d: 2.6 },
];

export const POLICE_UPPER_PLAQUES: readonly { text: string; reason: string; x: number; y: number; z: number; rotationY: number }[] = [
    { text: 'INVESTIGATION OFFICE', reason: 'OFFICERS ONLY · CASE WORK', x: -1.85, y: 2.7, z: -10.5, rotationY: Math.PI / 2 },
    { text: 'MEETING ROOM', reason: 'BOOK WITH DUTY OFFICER', x: -1.85, y: 2.7, z: -2, rotationY: Math.PI / 2 },
    { text: 'DETECTIVE BULLPEN', reason: 'OFFICERS AT WORK · PLEASE KNOCK', x: 1.85, y: 2.7, z: -8, rotationY: -Math.PI / 2 },
    { text: 'RESTROOMS', reason: 'PUBLIC ON LEVEL 1 ONLY', x: 1.85, y: 2.7, z: -1, rotationY: -Math.PI / 2 },
];

const FLOOR3_FURNITURE: readonly PoliceBlocker[] = [
    { id: 'f3-lab-bench-n', x: -8.5, z: -12.2, w: 4.2, d: 1.1 },
    { id: 'f3-lab-bench-s', x: -8.5, z: -8.2, w: 3.2, d: 1.1 },
    { id: 'f3-bio-fridge', x: -13.1, z: -12.2, w: 1.4, d: 1.2 },
    { id: 'f3-hazmat-cab', x: -5.2, z: -13.3, w: 1.8, d: 0.8 },
    { id: 'f3-lightbox', x: -7.4, z: -2.0, w: 2.8, d: 1.2 },
    { id: 'f3-evidence-shelf', x: -13.4, z: 0.4, w: 0.8, d: 2.4 },
    { id: 'f3-dispatch-1', x: 5.5, z: -12.0, w: 2.4, d: 1.0 },
    { id: 'f3-dispatch-2', x: 9.0, z: -12.0, w: 2.4, d: 1.0 },
    { id: 'f3-dispatch-3', x: 12.4, z: -12.0, w: 2.4, d: 1.0 },
    { id: 'f3-telemetry-rack', x: 13.2, z: -9.2, w: 0.9, d: 1.8 },
    { id: 'f3-dispatch-table', x: 7.2, z: -7.6, w: 2.6, d: 1.1 },
    { id: 'f3-restroom-cubicle', x: 4.2, z: -2.4, w: 1.2, d: 1.6 },
    { id: 'f3-restroom-basin', x: 5.2, z: 0.5, w: 0.8, d: 0.5 },
    { id: 'f3-sup-desk', x: 9.2, z: -2.0, w: 2.2, d: 1.1 },
    { id: 'f3-lift-car', x: POLICE_UPPER_LIFT.doorX, z: 13.4, w: 2.8, d: 0.9 },
    { id: 'f3-bench', x: -11.6, z: 9, w: 0.95, d: 2.6 },
];

const FLOOR3_PLAQUES: readonly { text: string; reason: string; x: number; y: number; z: number; rotationY: number }[] = [
    { text: 'FORENSICS LAB', reason: 'CHAIN OF CUSTODY · LAB STAFF ONLY', x: -1.85, y: 2.7, z: -10.5, rotationY: Math.PI / 2 },
    { text: 'EVIDENCE REVIEW', reason: 'FORENSICS BRIEFING · RESTRICTED', x: -1.85, y: 2.7, z: -2, rotationY: Math.PI / 2 },
    { text: '911 DISPATCH OPS', reason: 'LIVE EMERGENCY LINES · QUIET ZONE', x: 1.85, y: 2.7, z: -8, rotationY: -Math.PI / 2 },
    { text: 'DECONTAMINATION WC', reason: 'STAFF & LAB TECHNICIANS ONLY', x: 1.85, y: 2.7, z: -1, rotationY: -Math.PI / 2 },
];

const FLOOR4_FURNITURE: readonly PoliceBlocker[] = [
    { id: 'f4-chief-desk', x: -8.5, z: -11.2, w: 3.2, d: 1.4 },
    { id: 'f4-chief-chair', x: -8.5, z: -12.4, w: 0.7, d: 0.7 },
    { id: 'f4-chief-sofa', x: -13.0, z: -12.2, w: 1.0, d: 2.2 },
    { id: 'f4-map-table', x: -7.5, z: -2.2, w: 3.8, d: 1.8 },
    { id: 'f4-armory-cab', x: -13.3, z: -0.2, w: 0.8, d: 2.6 },
    { id: 'f4-ops-console-1', x: 6.8, z: -11.6, w: 3.4, d: 1.1 },
    { id: 'f4-ops-console-2', x: 11.4, z: -11.6, w: 2.6, d: 1.1 },
    { id: 'f4-gear-lockers', x: 5.0, z: -6.2, w: 1.6, d: 0.9 },
    { id: 'f4-comms-rack', x: 13.2, z: -9.2, w: 0.9, d: 1.8 },
    { id: 'f4-restroom-cubicle', x: 4.2, z: -2.4, w: 1.2, d: 1.6 },
    { id: 'f4-restroom-basin', x: 5.2, z: 0.5, w: 0.8, d: 0.5 },
    { id: 'f4-dep-desk', x: 9.5, z: -1.8, w: 2.4, d: 1.2 },
    { id: 'f4-lift-car', x: POLICE_UPPER_LIFT.doorX, z: 13.4, w: 2.8, d: 0.9 },
    { id: 'f4-bench', x: -11.6, z: 9, w: 0.95, d: 2.6 },
];

const FLOOR4_PLAQUES: readonly { text: string; reason: string; x: number; y: number; z: number; rotationY: number }[] = [
    { text: 'CHIEF OF POLICE', reason: 'APPOINTMENT VIA FRONT DESK', x: -1.85, y: 2.7, z: -10.5, rotationY: Math.PI / 2 },
    { text: 'SWAT COMMAND', reason: 'TACTICAL BRIEFING · COMMAND STAFF', x: -1.85, y: 2.7, z: -2, rotationY: Math.PI / 2 },
    { text: 'TACTICAL OPS HUB', reason: 'AUTHORIZED CLEARANCE REQUIRED', x: 1.85, y: 2.7, z: -8, rotationY: -Math.PI / 2 },
    { text: 'COMMAND RESTROOM', reason: 'SENIOR OFFICERS ONLY · LEVEL 4', x: 1.85, y: 2.7, z: -1, rotationY: -Math.PI / 2 },
];

export const POLICE_UPPER_PROBES = {
    lobby: [0, 12] as [number, number],
    investigation: [-12.5, -9] as [number, number],
    meeting: [-11, -3.5] as [number, number],
    open: [12, -6] as [number, number],
    restroom: [3, 0.6] as [number, number],
    supervisor: [12, 0.6] as [number, number],
    liftStation: [POLICE_UPPER_LIFT.doorX, POLICE_UPPER_LIFT.stationZ] as [number, number],
};

export const POLICE_UPPER_ROOMS: readonly PoliceRoom[] = [
    { id: 'lobby', label: 'Lift lobby', probe: POLICE_UPPER_PROBES.lobby },
    { id: 'investigation', label: 'Investigation office', probe: POLICE_UPPER_PROBES.investigation },
    { id: 'meeting', label: 'Meeting room', probe: POLICE_UPPER_PROBES.meeting },
    { id: 'open', label: 'Open office', probe: POLICE_UPPER_PROBES.open },
    { id: 'restroom', label: 'Restrooms', probe: POLICE_UPPER_PROBES.restroom },
    { id: 'supervisor', label: 'Supervisor office', probe: POLICE_UPPER_PROBES.supervisor },
];

export const POLICE_UPPER_BLOCKERS: readonly PoliceBlocker[] = [
    ...UPPER_WALLS.flatMap(wallBlockers),
    ...UPPER_FURNITURE,
];

export function getPoliceFloorData(floor: number): {
    walls: readonly PoliceWall[];
    blockers: readonly PoliceBlocker[];
    plaques: readonly { text: string; reason: string; x: number; y: number; z: number; rotationY: number }[];
    rooms: readonly PoliceRoom[];
} {
    if (floor <= 1)
        return { walls: POLICE_WALLS, blockers: POLICE_BLOCKERS, plaques: POLICE_PLAQUES, rooms: [] };
    if (floor === 3) {
        return {
            walls: UPPER_WALLS,
            blockers: [...UPPER_WALLS.flatMap(wallBlockers), ...FLOOR3_FURNITURE],
            plaques: FLOOR3_PLAQUES,
            rooms: POLICE_UPPER_ROOMS,
        };
    }
    if (floor >= 4) {
        return {
            walls: UPPER_WALLS,
            blockers: [...UPPER_WALLS.flatMap(wallBlockers), ...FLOOR4_FURNITURE],
            plaques: FLOOR4_PLAQUES,
            rooms: POLICE_UPPER_ROOMS,
        };
    }
    return { walls: UPPER_WALLS, blockers: POLICE_UPPER_BLOCKERS, plaques: POLICE_UPPER_PLAQUES, rooms: POLICE_UPPER_ROOMS };
}
