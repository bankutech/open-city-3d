import { describe, expect, it } from 'vitest';
import { ROAD_COORDS, ROAD_WIDTH } from '../config/cityLayout';
import { STOP_LINE_DEPTH, STOP_LINE_OFFSET, buildRoadMarkingLayout, roadGrid } from '../world/roadMarkingLayout';

const isStopLine = (p: { sx: number; sz: number }) => Math.abs(Math.min(p.sx, p.sz) - STOP_LINE_DEPTH) < 1e-9;

const HALF = ROAD_WIDTH / 2;
const layout = buildRoadMarkingLayout();
const { ewRoads } = roadGrid();

const inIntersection = (x: number, z: number, margin = 0) =>
    ROAD_COORDS.some((rx) => ewRoads.some((rz) => Math.abs(x - rx) < HALF + margin && Math.abs(z - rz) < HALF + margin));

describe('road markings', () => {
    it('lays down edge lines, stop lines and studs', () => {
        expect(layout.paint.length).toBeGreaterThan(100);
        expect(layout.studs.length).toBeGreaterThan(100);
    });

    it('keeps every painted line out of the intersections', () => {
        for (const p of layout.paint) {
            const corners = [
                [p.x - p.sx / 2, p.z - p.sz / 2],
                [p.x + p.sx / 2, p.z - p.sz / 2],
                [p.x - p.sx / 2, p.z + p.sz / 2],
                [p.x + p.sx / 2, p.z + p.sz / 2],
            ];
            for (const [cx, cz] of corners) {
                expect(inIntersection(cx, cz), `paint at ${p.x},${p.z} enters an intersection`).toBe(false);
            }
        }
    });

    it('keeps the studs off the intersections', () => {
        for (const s of layout.studs) {
            expect(inIntersection(s.x, s.z), `stud at ${s.x},${s.z}`).toBe(false);
        }
    });

    it('places stop lines beyond the zebra crossings, not on them', () => {
        const stops = layout.paint.filter(isStopLine);
        expect(stops.length).toBeGreaterThan(0);
        for (const p of stops) {
            const northSouth = p.sz === STOP_LINE_DEPTH;
            const offset = northSouth
                ? Math.min(...ewRoads.map((rz) => Math.abs(p.z - rz)))
                : Math.min(...ROAD_COORDS.map((rx) => Math.abs(p.x - rx)));
            expect(Math.abs(offset - STOP_LINE_OFFSET), `stop line at offset ${offset}`).toBeLessThan(0.01);
            expect(offset, 'beyond the crossing band').toBeGreaterThan(10.9);
        }
    });

    it('keeps every stop line within a single lane (half the road width)', () => {
        for (const p of layout.paint.filter(isStopLine)) {
            const laneSpan = Math.max(p.sx, p.sz);
            expect(laneSpan, 'stop line lane width').toBeLessThanOrEqual(HALF);
        }
    });

    it('adds double-amber centerlines and turn arrows outside intersections', () => {
        expect(layout.centerLines.length).toBeGreaterThan(50);
        for (const c of layout.centerLines) {
            expect(Number.isFinite(c.x) && Number.isFinite(c.z)).toBe(true);
            expect(c.sx).toBeGreaterThan(0);
            expect(c.sz).toBeGreaterThan(0);
        }
        expect(layout.turnArrows.length).toBeGreaterThan(20);
        for (const a of layout.turnArrows) {
            expect(inIntersection(a.x, a.z), `turn arrow at ${a.x},${a.z} enters an intersection`).toBe(false);
        }
    });
});
