import { ROAD_WIDTH } from '../config/cityLayout';
import { roadGrid } from './roadMarkingLayout';

const HALF_ROAD = ROAD_WIDTH / 2;

export const SIDEWALK_POLE_OFFSET = 9.2;
export const SIGN_STOP_DISTANCE = 12.6;
export const PED_WARNING_DISTANCE = 16;
export const ARROW_DISTANCE = 20;
export const LANE_OFFSET = 3.75;

export type HeadAxis = 'x' | 'z';

export interface SignalHead {
    px: number;
    pz: number;
    hx: number;
    hz: number;
    facingX: number;
    facingZ: number;
    axis: HeadAxis;
}

export interface SignPlate {
    kind: 'stop' | 'speed' | 'pedestrian' | 'street' | 'parking' | 'direction' | 'school';
    x: number;
    z: number;
    normalX: number;
    normalZ: number;
    doubleSided: boolean;
    text: string;
}

export interface LaneArrow {
    x: number;
    z: number;
    dirX: number;
    dirZ: number;
}

export interface GutterGrate {
    x: number;
    z: number;
    sx: number;
    sz: number;
}

export interface TrafficControlLayout {
    signals: SignalHead[];
    signs: SignPlate[];
    arrows: LaneArrow[];
    grates: GutterGrate[];
}

export const STREET_NAME_HEIGHT = 3.4;
export const PARKING_SIGN_DISTANCE = 30;
export const GRATE_DISTANCE = 14;

const BUS_SHELTER_ROADS = new Set([-180, 60, 300]);

export function buildTrafficControlLayout(): TrafficControlLayout {
    const { nsRoads, ewRoads } = roadGrid();
    const signals: SignalHead[] = [];
    const signs: SignPlate[] = [];
    const arrows: LaneArrow[] = [];
    const grates: GutterGrate[] = [];
    const minX = nsRoads[0];
    const maxX = nsRoads[nsRoads.length - 1];
    const minZ = ewRoads[0];
    const maxZ = ewRoads[ewRoads.length - 1];

    for (const rx of nsRoads) {
        for (const rz of ewRoads) {
            signs.push({
                kind: 'street',
                x: rx + SIDEWALK_POLE_OFFSET,
                z: rz + SIDEWALK_POLE_OFFSET,
                normalX: 0,
                normalZ: 1,
                doubleSided: true,
                text: `AVE ${nsRoads.indexOf(rx) + 1}`,
            });
            signs.push({
                kind: 'direction',
                x: rx - SIDEWALK_POLE_OFFSET,
                z: rz - SIDEWALK_POLE_OFFSET,
                normalX: 0,
                normalZ: -1,
                doubleSided: true,
                text: `AVE ${nsRoads.indexOf(rx) + 1} | ST ${ewRoads.indexOf(rz) + 1}`,
            });

            const nsDirs = [-1, 1].filter((d) => !(rz === minZ && d === -1) && !(rz === maxZ && d === 1));
            const ewDirs = [-1, 1].filter((d) => !(rx === minX && d === -1) && !(rx === maxX && d === 1));

            for (const dir of nsDirs) {
                for (const lane of [-1, 1]) {
                    grates.push({ x: rx + lane * (HALF_ROAD - 0.7), z: rz + dir * GRATE_DISTANCE, sx: 0.6, sz: 0.9 });
                }
                signs.push({
                    kind: 'stop',
                    x: rx + SIDEWALK_POLE_OFFSET,
                    z: rz + dir * SIGN_STOP_DISTANCE,
                    normalX: 0,
                    normalZ: dir,
                    doubleSided: true,
                    text: 'STOP',
                });
                signs.push({
                    kind: 'pedestrian',
                    x: rx + SIDEWALK_POLE_OFFSET,
                    z: rz + dir * PED_WARNING_DISTANCE,
                    normalX: 0,
                    normalZ: dir,
                    doubleSided: true,
                    text: 'PED',
                });
                const hasShelter = dir === 1 && BUS_SHELTER_ROADS.has(rx) && BUS_SHELTER_ROADS.has(rz);
                signs.push({
                    kind: 'parking',
                    x: rx + (hasShelter ? -SIDEWALK_POLE_OFFSET : SIDEWALK_POLE_OFFSET),
                    z: rz + dir * PARKING_SIGN_DISTANCE,
                    normalX: 0,
                    normalZ: dir,
                    doubleSided: true,
                    text: 'P',
                });
            }

            for (const dir of ewDirs) {
                signs.push({
                    kind: 'stop',
                    x: rx + dir * SIGN_STOP_DISTANCE,
                    z: rz + SIDEWALK_POLE_OFFSET,
                    normalX: dir,
                    normalZ: 0,
                    doubleSided: true,
                    text: 'STOP',
                });
                signs.push({
                    kind: 'pedestrian',
                    x: rx + dir * PED_WARNING_DISTANCE,
                    z: rz + SIDEWALK_POLE_OFFSET,
                    normalX: dir,
                    normalZ: 0,
                    doubleSided: true,
                    text: 'PED',
                });
            }

            for (const sx of [-1, 1]) {
                for (const sz of [-1, 1]) {
                    const px = rx + sx * SIDEWALK_POLE_OFFSET;
                    const pz = rz + sz * SIDEWALK_POLE_OFFSET;
                    signals.push({ px, pz, hx: px - sx * 0.9, hz: pz, facingX: 0, facingZ: sz, axis: 'z' });
                    signals.push({ px, pz, hx: px, hz: pz - sz * 0.9, facingX: sx, facingZ: 0, axis: 'x' });
                }
            }

            for (const lane of [-1, 1]) {
                if (nsDirs.includes(-lane)) {
                    arrows.push({ x: rx + lane * LANE_OFFSET, z: rz - lane * ARROW_DISTANCE, dirX: 0, dirZ: lane });
                }
                if (ewDirs.includes(lane)) {
                    arrows.push({ x: rx + lane * ARROW_DISTANCE, z: rz + lane * LANE_OFFSET, dirX: -lane, dirZ: 0 });
                }
            }
        }
    }

    for (const rx of nsRoads.slice(0, 2)) {
        signs.push({
            kind: 'school',
            x: rx + SIDEWALK_POLE_OFFSET,
            z: (ewRoads[0] + ewRoads[1]) / 2 + 20,
            normalX: 0,
            normalZ: 1,
            doubleSided: true,
            text: 'SCHOOL',
        });
    }

    for (const rx of nsRoads) {
        for (let i = 0; i < ewRoads.length - 1; i++) {
            const mid = (ewRoads[i] + ewRoads[i + 1]) / 2;
            signs.push({ kind: 'speed', x: rx + SIDEWALK_POLE_OFFSET, z: mid, normalX: 0, normalZ: 1, doubleSided: true, text: '40' });
        }
    }
    for (const rz of ewRoads) {
        for (let i = 0; i < nsRoads.length - 1; i++) {
            const mid = (nsRoads[i] + nsRoads[i + 1]) / 2;
            signs.push({ kind: 'speed', x: mid, z: rz + SIDEWALK_POLE_OFFSET, normalX: 1, normalZ: 0, doubleSided: true, text: '40' });
        }
    }
    return { signals, signs, arrows, grates };
}
