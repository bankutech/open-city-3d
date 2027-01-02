import { describe, expect, it } from 'vitest';
import { EAST_WEST_NAMES, NORTH_SOUTH_NAMES, ROAD_WIDTH, STREET_CORRIDOR_WIDTH } from '../config/cityLayout';
import { getCityBlueprint } from '../world/cityData';
import { roadGrid } from '../world/roadMarkingLayout';
import {
    ARROW_DISTANCE,
    LANE_OFFSET,
    PARKING_SIGN_DISTANCE,
    PED_WARNING_DISTANCE,
    SIDEWALK_POLE_OFFSET,
    SIGN_STOP_DISTANCE,
    buildTrafficControlLayout,
} from '../world/trafficControlLayout';

const HALF = ROAD_WIDTH / 2;
const CORRIDOR = STREET_CORRIDOR_WIDTH / 2;
const { nsRoads, ewRoads } = roadGrid();
const minX = nsRoads[0];
const maxX = nsRoads[nsRoads.length - 1];
const minZ = ewRoads[0];
const maxZ = ewRoads[ewRoads.length - 1];
const VALID_ARM_COUNT = nsRoads.length * (ewRoads.length - 1) * 2 + ewRoads.length * (nsRoads.length - 1) * 2;
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const layout = buildTrafficControlLayout();

const nearestCentre = (x: number, z: number) => {
    let best = Infinity;
    for (const rx of nsRoads)
        for (const rz of ewRoads)
            best = Math.min(best, Math.hypot(x - rx, z - rz));
    return best;
};

describe('traffic controls & road sign placement', () => {
    it('places corner traffic signal poles on sidewalk strips facing incoming lanes', () => {
        expect(layout.signals.length).toBe(nsRoads.length * ewRoads.length * 8);
        for (const s of layout.signals) {
            const dx = Math.min(...nsRoads.map((rx) => Math.abs(s.px - rx)));
            const dz = Math.min(...ewRoads.map((rz) => Math.abs(s.pz - rz)));
            expect(dx).toBeGreaterThan(HALF);
            expect(dx).toBeLessThan(CORRIDOR);
            expect(dz).toBeGreaterThan(HALF);
            expect(dz).toBeLessThan(CORRIDOR);
            if (s.axis === 'z')
                expect(Math.abs(s.facingZ)).toBe(1);
            else
                expect(Math.abs(s.facingX)).toBe(1);
        }
    });

    it('keeps every road sign on valid sidewalk bounds clear of intersections and bus shelters', () => {
        const shelters = getCityBlueprint().props.filter((p) => p.kind === 'bus-shelter');
        for (const s of layout.signs) {
            const dx = Math.min(...nsRoads.map((rx) => Math.abs(s.x - rx)));
            const dz = Math.min(...ewRoads.map((rz) => Math.abs(s.z - rz)));
            const onStrip = (dx > HALF && dx < CORRIDOR) || (dz > HALF && dz < CORRIDOR);
            expect(onStrip, `${s.kind} at ${s.x},${s.z}`).toBe(true);
            expect(s.x).toBeGreaterThanOrEqual(minX - CORRIDOR);
            expect(s.x).toBeLessThanOrEqual(maxX + CORRIDOR);
            expect(s.z).toBeGreaterThanOrEqual(minZ - CORRIDOR);
            expect(s.z).toBeLessThanOrEqual(maxZ + CORRIDOR);
            expect(Math.hypot(s.normalX, s.normalZ)).toBeCloseTo(1, 5);
            expect(nearestCentre(s.x, s.z)).toBeGreaterThan(HALF);
            for (const sh of shelters) {
                expect(Math.hypot(s.x - sh.x, s.z - sh.z), `sign ${s.kind} vs shelter ${sh.id}`).toBeGreaterThan(4);
            }
        }
    });

    it('enforces stop, pedestrian, speed limit, school zone, street, and direction sign rules on active arms', () => {
        const stops = layout.signs.filter((s) => s.kind === 'stop');
        expect(stops.length).toBe(VALID_ARM_COUNT);
        for (const s of stops) {
            const offset = Math.min(...ewRoads.map((rz) => Math.abs(s.z - rz)), ...nsRoads.map((rx) => Math.abs(s.x - rx)));
            expect(near(offset, SIGN_STOP_DISTANCE) || near(offset, SIDEWALK_POLE_OFFSET) || offset > 10.9).toBe(true);
        }

        const peds = layout.signs.filter((s) => s.kind === 'pedestrian');
        expect(peds.length).toBe(VALID_ARM_COUNT);
        for (const s of peds) {
            const along = Math.min(...ewRoads.map((rz) => Math.abs(s.z - rz)), ...nsRoads.map((rx) => Math.abs(s.x - rx)));
            expect(near(along, PED_WARNING_DISTANCE) || near(along, SIDEWALK_POLE_OFFSET)).toBe(true);
        }

        const speeds = layout.signs.filter((s) => s.kind === 'speed');
        expect(speeds.length).toBeGreaterThan(0);
        expect(speeds.every((s) => s.doubleSided)).toBe(true);

        const names = layout.signs.filter((s) => s.kind === 'street');
        expect(names.length).toBe(nsRoads.length * ewRoads.length);
        for (const n of names) expect(n.text).toBe(EAST_WEST_NAMES.get(Math.round(n.z - SIDEWALK_POLE_OFFSET)));

        const boards = layout.signs.filter((s) => s.kind === 'direction');
        expect(boards.length).toBe(nsRoads.length * ewRoads.length);
        for (const b of boards) expect(b.text).toBe(NORTH_SOUTH_NAMES.get(Math.round(b.x + SIDEWALK_POLE_OFFSET)));

        const schools = layout.signs.filter((s) => s.kind === 'school');
        expect(schools.length).toBe(2);
        for (const s of schools) {
            expect(Math.min(...ewRoads.map((rz) => Math.abs(s.z - rz)))).toBeGreaterThan(HALF);
            expect(s.doubleSided).toBe(true);
        }
    });

    it('aligns lane arrows, parking signs, and gutter grates on valid road segments', () => {
        expect(layout.arrows.length).toBe(VALID_ARM_COUNT);
        for (const a of layout.arrows) {
            const nsLane = Math.min(...nsRoads.map((rx) => Math.abs(a.x - rx)));
            const ewLane = Math.min(...ewRoads.map((rz) => Math.abs(a.z - rz)));
            const inLane = Math.abs(nsLane - LANE_OFFSET) < 0.01 || Math.abs(ewLane - LANE_OFFSET) < 0.01;
            expect(inLane, `arrow at ${a.x},${a.z}`).toBe(true);
            expect(nearestCentre(a.x, a.z)).toBeGreaterThan(ARROW_DISTANCE - 2);
            expect(Math.abs(a.dirX) + Math.abs(a.dirZ)).toBe(1);
        }

        const parking = layout.signs.filter((s) => s.kind === 'parking');
        expect(parking.length).toBe(nsRoads.length * (ewRoads.length - 1) * 2);
        for (const p of parking) {
            expect(near(Math.min(...ewRoads.map((rz) => Math.abs(p.z - rz))), PARKING_SIGN_DISTANCE)).toBe(true);
        }

        expect(layout.grates.length).toBe(nsRoads.length * (ewRoads.length - 1) * 4);
        for (const g of layout.grates) {
            expect(Math.min(...ewRoads.map((rz) => Math.abs(g.z - rz)))).toBeGreaterThan(12.5);
            expect(nearestCentre(g.x, g.z)).toBeGreaterThan(HALF);
            const edge = Math.min(...nsRoads.map((rx) => Math.abs(g.x - rx)));
            expect(edge).toBeGreaterThan(HALF - 1.5);
            expect(edge).toBeLessThan(HALF);
        }
    });
});
