import { ALL_CITY_PLACES, type CityPlace } from '../config/cityPlaces';
import { BLOCK_COORDS, SIDEWALK_OUTER } from '../config/cityLayout';
import { WALKWAYS, walkwaySegments, type Point } from '../config/walkways';
import { footprintOf, segmentCrossesRect, type Footprint } from './buildingVisitPlanner';

export const SIDEWALK_LOOP_OFFSET = SIDEWALK_OUTER - 2.2;

export const MAX_CONNECTOR_LENGTH = 175;
const SAMPLE_STEP = 1.5;

export type EntranceConnection = {
    ok: true;
    block: [number, number];
    onBlockLoop: boolean;
    sidewalk: [number, number];
    connector: [[number, number], [number, number]];
    path: Point[];
} | {
    ok: false;
    reason: string;
};

export function nearestLoopPoint(x: number, z: number, block: [number, number]): [number, number] {
    const off = SIDEWALK_LOOP_OFFSET;
    const [bx, bz] = block;
    const cx = Math.min(Math.max(x, bx - off), bx + off);
    const cz = Math.min(Math.max(z, bz - off), bz + off);
    const inside = cx > bx - off && cx < bx + off && cz > bz - off && cz < bz + off;
    if (!inside)
        return [cx, cz];
    const dLeft = cx - (bx - off);
    const dRight = bx + off - cx;
    const dTop = cz - (bz - off);
    const dBottom = bz + off - cz;
    const m = Math.min(dLeft, dRight, dTop, dBottom);
    if (m === dLeft)
        return [bx - off, cz];
    if (m === dRight)
        return [bx + off, cz];
    if (m === dTop)
        return [cx, bz - off];
    return [cx, bz + off];
}

function insideAnyFootprint(x: number, z: number, footprints: Footprint[]): boolean {
    return footprints.some((f) => Math.abs(x - f.cx) < f.hw && Math.abs(z - f.cz) < f.hd);
}

function nearestBlocks(x: number, z: number, count: number): [number, number][] {
    const all: {
        b: [number, number];
        d: number;
    }[] = [];
    for (const bx of BLOCK_COORDS)
        for (const bz of BLOCK_COORDS)
            all.push({ b: [bx, bz], d: Math.hypot(x - bx, z - bz) });
    return all.sort((a, b) => a.d - b.d).slice(0, count).map((e) => e.b);
}

function blockLoopSamples(block: [number, number]): Point[] {
    const off = SIDEWALK_LOOP_OFFSET;
    const [bx, bz] = block;
    const pts: Point[] = [];
    for (let t = -off; t <= off + 1e-6; t += SAMPLE_STEP) {
        pts.push([bx + t, bz - off], [bx + t, bz + off], [bx - off, bz + t], [bx + off, bz + t]);
    }
    return pts;
}

function walkwaySamples(kind: 'promenade'): Point[] {
    const pts: Point[] = [];
    for (const w of WALKWAYS) {
        if (w.kind !== kind)
            continue;
        for (const [[ax, az], [bx, bz]] of walkwaySegments(w)) {
            const len = Math.hypot(bx - ax, bz - az);
            const steps = Math.max(1, Math.ceil(len / SAMPLE_STEP));
            for (let k = 0; k <= steps; k++) {
                const t = k / steps;
                pts.push([ax + (bx - ax) * t, az + (bz - az) * t]);
            }
        }
    }
    return pts;
}

export function routeFromSidewalk(conn: Extract<EntranceConnection, { ok: true }>): Point[] {
    return [...conn.path].reverse();
}

function approachPathFor(placeId: string): Point[] | null {
    const w = WALKWAYS.find((x) => x.kind === 'approach' && x.serves === placeId);
    return w ? w.points.map((p) => [p[0], p[1]] as Point) : null;
}

export function resolveEntranceConnection(place: Pick<CityPlace, 'id' | 'position' | 'entrance' | 'size'>, places: readonly Pick<CityPlace, 'id' | 'position' | 'size'>[] = ALL_CITY_PLACES, accept?: (sidewalk: [number, number]) => boolean): EntranceConnection {
    const [ex, ez] = place.entrance;
    const others = places.filter((p) => p.id !== place.id).map(footprintOf);
    const own = footprintOf(place);
    const all = [...others, own];
    const crossedBy = (sx: number, sz: number, fp: Footprint) => segmentCrossesRect(ex, ez, sx, sz, fp.cx - fp.hw, fp.cx + fp.hw, fp.cz - fp.hd, fp.cz + fp.hd);

    const approach = approachPathFor(place.id);
    if (approach) {
        for (let i = 0; i < approach.length - 1; i++) {
            const [ax, az] = approach[i];
            const [bx, bz] = approach[i + 1];
            const hit = all.find((fp) => segmentCrossesRect(ax, az, bx, bz, fp.cx - fp.hw, fp.cx + fp.hw, fp.cz - fp.hd, fp.cz + fp.hd));
            if (hit)
                return { ok: false, reason: 'approach path crosses a building' };
        }
        const sidewalk = approach[approach.length - 1];
        if (accept && !accept(sidewalk))
            return { ok: false, reason: 'approach path end is not on the walkable graph' };
        const block = nearestBlocks(sidewalk[0], sidewalk[1], 1)[0];
        return {
            ok: true,
            block,
            onBlockLoop: true,
            sidewalk,
            connector: [[ex, ez], sidewalk],
            path: approach,
        };
    }

    const candidates: {
        p: Point;
        block: [number, number];
        onBlockLoop: boolean;
        len: number;
    }[] = [];
    const addCandidate = (p: Point, block: [number, number], onBlockLoop: boolean) => {
        const len = Math.hypot(p[0] - ex, p[1] - ez);
        if (len <= MAX_CONNECTOR_LENGTH)
            candidates.push({ p, block, onBlockLoop, len });
    };
    for (const block of nearestBlocks(place.position[0], place.position[2], 3))
        for (const p of blockLoopSamples(block))
            addCandidate(p, block, true);
    for (const p of walkwaySamples('promenade'))
        addCandidate(p, nearestBlocks(p[0], p[1], 1)[0], false);
    candidates.sort((a, b) => a.len - b.len);

    let reason = 'entrance is too far from any sidewalk';
    for (const c of candidates) {
        const sidewalk: Point = c.p;
        if (insideAnyFootprint(sidewalk[0], sidewalk[1], all)) {
            reason = 'sidewalk point falls inside a building';
            continue;
        }
        if (crossedBy(sidewalk[0], sidewalk[1], own)) {
            reason = 'connector crosses its own building';
            continue;
        }
        if (others.some((fp) => crossedBy(sidewalk[0], sidewalk[1], fp))) {
            reason = 'connector crosses another building';
            continue;
        }
        if (accept && !accept(sidewalk)) {
            reason = 'sidewalk point is not on the walkable graph';
            continue;
        }
        return {
            ok: true,
            block: c.block,
            onBlockLoop: c.onBlockLoop,
            sidewalk,
            connector: [[ex, ez], sidewalk],
            path: [[ex, ez], sidewalk],
        };
    }
    return { ok: false, reason };
}
