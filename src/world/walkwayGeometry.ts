import { getSurfaceHeight } from '../config/cityLayout';
import { subdividePolyline, type Walkway } from '../config/walkways';

export interface WalkwaySlab {
    x: number;
    z: number;
    groundY: number;
    length: number;
    yaw: number;
    width: number;
}

export const DECK_TOP = 0.12;
export const DECK_THICKNESS = 0.3;
export const KERB_HEIGHT = 0.14;
export const KERB_WIDTH = 0.3;
const SLAB_LEN = 4;

export function walkwaySlabs(w: Walkway): WalkwaySlab[] {
    const pts = w.closed ? [...w.points, w.points[0]] : w.points;
    const fine = subdividePolyline(pts, SLAB_LEN);
    const out: WalkwaySlab[] = [];
    for (let i = 1; i < fine.length; i++) {
        const [ax, az] = fine[i - 1];
        const [bx, bz] = fine[i];
        const length = Math.hypot(bx - ax, bz - az);
        if (length < 1e-3)
            continue;
        const x = (ax + bx) / 2;
        const z = (az + bz) / 2;
        out.push({ x, z, groundY: getSurfaceHeight(x, z), length, yaw: Math.atan2(bx - ax, bz - az), width: w.width });
    }
    return out;
}
