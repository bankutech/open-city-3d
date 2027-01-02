import { EAST_WEST_NAMES, NORTH_SOUTH_NAMES } from '../config/cityLayout';
import { NEW_ROADS } from '../freecity/worldSpec';
import { MAP_CANVAS_SIZE, worldToMapPx } from './mapRenderer';

export function centerOn(x: number, z: number, side: number): [number, number] {
    const [u, v] = worldToMapPx(x, z);
    return [(0.5 - u / MAP_CANVAS_SIZE) * side, (0.5 - v / MAP_CANVAS_SIZE) * side];
}

export function zoomAt(pan: number, anchor: number, ratio: number) {
    return anchor + (pan - anchor) * ratio;
}

export type MapPin = { id: string; x: number; y: number };
export function nearestPin(pins: MapPin[], x: number, y: number) {
    let best = 18;
    let selected: string | undefined;
    for (const pin of pins) {
        const distance = Math.hypot(pin.x - x, pin.y - y);
        if (distance < best) {
            selected = pin.id;
            best = distance;
        }
    }
    return selected;
}

type Project = (x: number, z: number) => [number, number];

export function streetNames(ctx: CanvasRenderingContext2D, project: Project, width: number, height: number) {
    ctx.save();
    ctx.font = '600 11px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#101a25';
    ctx.fillStyle = '#dee7ef';
    function label(text: string, a: [number, number], b: [number, number]) {
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (length < ctx.measureText(text).width + 26) return;
        const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
        if (x < -40 || y < -40 || x > width + 40 || y > height + 40) return;
        ctx.save();
        ctx.translate(x, y);
        const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
        ctx.rotate(Math.abs(angle) >= Math.PI / 2 ? angle - Math.sign(angle) * Math.PI : angle);
        ctx.strokeText(text, 0, 0);
        ctx.fillText(text, 0, 0);
        ctx.restore();
    }
    for (const [x, name] of NORTH_SOUTH_NAMES) {
        for (let z = -540; z < 420; z += 240) label(name, project(x, z), project(x, z + 240));
    }
    for (const [z, name] of EAST_WEST_NAMES) {
        if (z > 420) continue;
        for (let x = -540; x < 540; x += 240) label(name, project(x, z), project(Math.min(540, x + 240), z));
    }
    for (const road of NEW_ROADS) {
        road.pts.slice(1).forEach((point, i) => label(road.name, project(...road.pts[i]), project(...point)));
    }
    ctx.restore();
}
