import { describe, expect, it } from 'vitest';
import { ROAD_WIDTH, STREET_CORRIDOR_WIDTH } from '../config/cityLayout';
import { roadGrid } from '../world/roadMarkingLayout';
import { ARROW_DISTANCE, LANE_OFFSET, PARKING_SIGN_DISTANCE, PED_WARNING_DISTANCE, SIDEWALK_POLE_OFFSET, SIGN_STOP_DISTANCE, buildTrafficControlLayout } from '../world/trafficControlLayout';

const HALF = ROAD_WIDTH / 2;
const CORRIDOR = STREET_CORRIDOR_WIDTH / 2;
const { nsRoads, ewRoads } = roadGrid();
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const layout = buildTrafficControlLayout();

const nearestCentre = (x: number, z: number) => {
    let best = Infinity;
    for (const rx of nsRoads)
        for (const rz of ewRoads)
            best = Math.min(best, Math.hypot(x - rx, z - rz));
    return best;
};

describe('traffic signals', () => {
    it('places four corner poles per intersection with two heads each', () => {
        expect(layout.signals.length).toBe(nsRoads.length * ewRoads.length * 8);
    });

    it('keeps every pole and head on the sidewalk strip, not on the road or crossings', () => {
        for (const s of layout.signals) {
            const dx = Math.min(...nsRoads.map((rx) => Math.abs(s.px - rx)));
            const dz = Math.min(...ewRoads.map((rz) => Math.abs(s.pz - rz)));
            expect(dx, 'pole x offset').toBeGreaterThan(HALF);
            expect(dx, 'pole x offset').toBeLessThan(CORRIDOR);
            expect(dz, 'pole z offset').toBeGreaterThan(HALF);
            expect(dz, 'pole z offset').toBeLessThan(CORRIDOR);
        }
    });

    it('faces each head back toward the traffic it controls', () => {
        for (const s of layout.signals) {
            if (s.axis === 'z')
                expect(Math.abs(s.facingZ)).toBe(1);
            else
                expect(Math.abs(s.facingX)).toBe(1);
        }
    });
});

describe('signs', () => {
    it('places every sign on the kerb side, clear of the road and the crossings', () => {
        for (const s of layout.signs) {
            const dx = Math.min(...nsRoads.map((rx) => Math.abs(s.x - rx)));
            const dz = Math.min(...ewRoads.map((rz) => Math.abs(s.z - rz)));
            const onStrip = (dx > HALF && dx < CORRIDOR) || (dz > HALF && dz < CORRIDOR);
            expect(onStrip, `${s.kind} at ${s.x},${s.z}`).toBe(true);
        }
    });

    it('keeps stop signs beyond the stop line and clear of the crossings', () => {
        const stops = layout.signs.filter((s) => s.kind === 'stop');
        expect(stops.length).toBe(nsRoads.length * ewRoads.length * 4);
        for (const s of stops) {
            const offset = Math.min(
                ...ewRoads.map((rz) => Math.abs(s.z - rz)),
                ...nsRoads.map((rx) => Math.abs(s.x - rx)),
            );
            expect(near(offset, SIGN_STOP_DISTANCE) || near(offset, SIDEWALK_POLE_OFFSET) || offset > 10.9).toBe(true);
        }
    });

    it('places pedestrian warnings upstream of the crossings', () => {
        for (const s of layout.signs.filter((s) => s.kind === 'pedestrian')) {
            const along = Math.min(...ewRoads.map((rz) => Math.abs(s.z - rz)), ...nsRoads.map((rx) => Math.abs(s.x - rx)));
            expect(near(along, PED_WARNING_DISTANCE) || near(along, SIDEWALK_POLE_OFFSET)).toBe(true);
        }
    });

    it('does not place any sign inside an intersection', () => {
        for (const s of layout.signs)
            expect(nearestCentre(s.x, s.z)).toBeGreaterThan(HALF);
    });

    it('makes speed limits double-sided on two-way roads', () => {
        const speeds = layout.signs.filter((s) => s.kind === 'speed');
        expect(speeds.length).toBeGreaterThan(0);
        expect(speeds.every((s) => s.doubleSided)).toBe(true);
    });
});

describe('lane arrows', () => {
    it('paints one arrow per lane on each approach, before the stop line', () => {
        expect(layout.arrows.length).toBe(nsRoads.length * ewRoads.length * 4);
        for (const a of layout.arrows) {
            const nsLane = Math.min(...nsRoads.map((rx) => Math.abs(a.x - rx)));
            const ewLane = Math.min(...ewRoads.map((rz) => Math.abs(a.z - rz)));
            const inLane = Math.abs(nsLane - LANE_OFFSET) < 0.01 || Math.abs(ewLane - LANE_OFFSET) < 0.01;
            expect(inLane, `arrow at ${a.x},${a.z}`).toBe(true);
            expect(nearestCentre(a.x, a.z)).toBeGreaterThan(ARROW_DISTANCE - 2);
        }
    });

    it('points every arrow along its lane direction', () => {
        for (const a of layout.arrows)
            expect(Math.abs(a.dirX) + Math.abs(a.dirZ)).toBe(1);
    });
});

describe('street names, parking and gutter grates', () => {
    it('names every intersection pole with a street board', () => {
        const names = layout.signs.filter((s) => s.kind === 'street');
        expect(names.length).toBe(nsRoads.length * ewRoads.length);
        for (const n of names) expect(n.text).toMatch(/^AVE \d+$/);
    });

    it('places parking signs on the kerb, clear of the intersections', () => {
        const parking = layout.signs.filter((s) => s.kind === 'parking');
        expect(parking.length).toBe(nsRoads.length * ewRoads.length * 2);
        for (const p of parking) {
            const off = Math.min(...ewRoads.map((rz) => Math.abs(p.z - rz)));
            expect(near(off, PARKING_SIGN_DISTANCE), `parking offset ${off}`).toBe(true);
        }
    });

    it('sets gutter grates in the kerb-side lane, clear of stop lines and crossings', () => {
        expect(layout.grates.length).toBe(nsRoads.length * ewRoads.length * 4);
        for (const g of layout.grates) {
            const off = Math.min(...ewRoads.map((rz) => Math.abs(g.z - rz)));
            expect(off).toBeGreaterThan(12.5);
            expect(nearestCentre(g.x, g.z)).toBeGreaterThan(HALF);
            const edge = Math.min(...nsRoads.map((rx) => Math.abs(g.x - rx)));
            expect(edge).toBeGreaterThan(HALF - 1.5);
            expect(edge).toBeLessThan(HALF);
        }
    });
});

describe('direction boards and school zones', () => {
    it('places one direction board per intersection, on the far corner pole', () => {
        const boards = layout.signs.filter((s) => s.kind === 'direction');
        expect(boards.length).toBe(nsRoads.length * ewRoads.length);
        for (const b of boards) {
            expect(nearestCentre(b.x, b.z)).toBeGreaterThan(HALF);
            expect(b.text).toMatch(/^AVE \d+ \| ST \d+$/);
        }
    });

    it('places school zone signs on the kerb of the first block, away from intersections', () => {
        const schools = layout.signs.filter((s) => s.kind === 'school');
        expect(schools.length).toBe(2);
        for (const s of schools) {
            const off = Math.min(...ewRoads.map((rz) => Math.abs(s.z - rz)));
            expect(off).toBeGreaterThan(HALF);
            expect(s.doubleSided).toBe(true);
        }
    });
});
