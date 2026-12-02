import * as THREE from 'three';
import { ROAD_COORDS, ROAD_WIDTH } from '../config/cityLayout';

export const MARKING_Y = 0.055;
export const STUD_Y = 0.065;
const HALF = ROAD_WIDTH * 0.5;
export const EDGE_LINE_WIDTH = 0.16;
export const STOP_LINE_DEPTH = 0.45;
export const STOP_LINE_OFFSET = 12;
const INTERSECTION_CLEAR = 13;

export interface MarkingBox {
    x: number;
    z: number;
    sx: number;
    sz: number;
}

export interface RoadMarkingLayout {
    paint: MarkingBox[];
    studs: Array<{ x: number; z: number }>;
}

export function roadGrid(): { nsRoads: readonly number[]; ewRoads: readonly number[] } {
    return { nsRoads: ROAD_COORDS, ewRoads: ROAD_COORDS.filter((z) => z <= 420) };
}

export function buildRoadMarkingLayout(): RoadMarkingLayout {
    const { nsRoads, ewRoads } = roadGrid();
    const paint: MarkingBox[] = [];
    const studs: RoadMarkingLayout['studs'] = [];
    const edgeOffset = HALF - 0.5;
    const minX = nsRoads[0];
    const maxX = nsRoads[nsRoads.length - 1];
    const minZ = ewRoads[0];
    const maxZ = ewRoads[ewRoads.length - 1];

    for (const rx of nsRoads) {
        for (let i = 0; i < ewRoads.length - 1; i++) {
            const z0 = ewRoads[i] + INTERSECTION_CLEAR;
            const z1 = ewRoads[i + 1] - INTERSECTION_CLEAR;
            if (z1 <= z0)
                continue;
            for (const side of [-1, 1]) {
                paint.push({ x: rx + side * edgeOffset, z: (z0 + z1) / 2, sx: EDGE_LINE_WIDTH, sz: z1 - z0 });
            }
            for (let z = z0 + 6; z <= z1 - 6; z += 12) {
                for (const side of [-1, 1]) {
                    studs.push({ x: rx + side * edgeOffset, z });
                }
            }
        }
    }

    for (const rz of ewRoads) {
        for (let i = 0; i < nsRoads.length - 1; i++) {
            const x0 = nsRoads[i] + INTERSECTION_CLEAR;
            const x1 = nsRoads[i + 1] - INTERSECTION_CLEAR;
            if (x1 <= x0)
                continue;
            for (const side of [-1, 1]) {
                paint.push({ x: (x0 + x1) / 2, z: rz + side * edgeOffset, sx: x1 - x0, sz: EDGE_LINE_WIDTH });
            }
            for (let x = x0 + 6; x <= x1 - 6; x += 12) {
                for (const side of [-1, 1]) {
                    studs.push({ x, z: rz + side * edgeOffset });
                }
            }
        }
    }

    for (const rx of nsRoads) {
        for (const rz of ewRoads) {
            const nsDirs = [-1, 1].filter((d) => !(rz === minZ && d === -1) && !(rz === maxZ && d === 1));
            const ewDirs = [-1, 1].filter((d) => !(rx === minX && d === -1) && !(rx === maxX && d === 1));
            for (const dir of nsDirs) {
                for (const lane of [-1, 1]) {
                    paint.push({ x: rx + lane * HALF * 0.5, z: rz + dir * STOP_LINE_OFFSET, sx: HALF - 0.3, sz: STOP_LINE_DEPTH });
                }
            }
            for (const dir of ewDirs) {
                for (const lane of [-1, 1]) {
                    paint.push({ x: rx + dir * STOP_LINE_OFFSET, z: rz + lane * HALF * 0.5, sx: STOP_LINE_DEPTH, sz: HALF - 0.3 });
                }
            }
        }
    }

    return { paint, studs };
}

export function paintMatrix(box: MarkingBox, y = MARKING_Y): THREE.Matrix4 {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    m.compose(new THREE.Vector3(box.x, y, box.z), q, new THREE.Vector3(box.sx, box.sz, 1));
    return m;
}

export function studMatrix(s: { x: number; z: number }): THREE.Matrix4 {
    return new THREE.Matrix4().makeTranslation(s.x, STUD_Y, s.z);
}
