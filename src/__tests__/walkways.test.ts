import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { ARCH_CAUSEWAY_X, ARCH_DECK_LAND_Z, ARCH_RAIL_CLEAR_HALF, BAYVIEW_ISLAND_CENTER, archCausewayHeight, getSurfaceHeight } from '../config/cityLayout';
import { WALKWAYS, subdividePolyline } from '../config/walkways';
import { buildSidewalkNetwork, hasSidewalkAccess, routeBetween } from '../cityLife/sidewalkNetwork';
import { resolveEntranceConnection } from '../cityLife/entranceConnector';
import { footprintOf } from '../cityLife/buildingVisitPlanner';
import { resolveWorldMovement } from '../physics/cityCollision';
import { walkwaySlabs } from '../world/walkwayGeometry';

const net = buildSidewalkNetwork(undefined, ALL_CITY_PLACES.map(footprintOf));
const byId = (id: string) => ALL_CITY_PLACES.find((p) => p.id === id)!;

describe('arch causeway', () => {
    it('starts at mainland ground and ends at the island ground level', () => {
        expect(archCausewayHeight(430)).toBeCloseTo(0.16, 2);
        expect(archCausewayHeight(ARCH_DECK_LAND_Z)).toBeCloseTo(1.4, 2);
        expect(getSurfaceHeight(ARCH_CAUSEWAY_X, ARCH_DECK_LAND_Z + 1)).toBeCloseTo(1.4, 2);
    });

    it('never climbs steeper than about 8 percent', () => {
        let worst = 0;
        for (let z = 430; z < ARCH_DECK_LAND_Z; z += 0.5) {
            worst = Math.max(worst, Math.abs(archCausewayHeight(z + 0.5) - archCausewayHeight(z)) / 0.5);
        }
        expect(worst).toBeLessThan(0.08);
    });

    it('is joined to both the mainland sidewalks and the island promenade in the graph', () => {
        const mainland: [number, number] = [-360 + 46.8, 480 - 46.8];
        const island: [number, number] = [BAYVIEW_ISLAND_CENTER[0], BAYVIEW_ISLAND_CENTER[1] - 60];
        expect(routeBetween(net, mainland, island)).not.toBeNull();
    });

    it('keeps the player between the rail posts on the deck', () => {
        const [nx] = resolveWorldMovement(ARCH_CAUSEWAY_X - 9, 600, 0.4, 0.5);
        expect(nx).toBeGreaterThanOrEqual(ARCH_CAUSEWAY_X - ARCH_RAIL_CLEAR_HALF - 1e-6);
        const [mid] = resolveWorldMovement(ARCH_CAUSEWAY_X, 600, 0.4, 0.5);
        expect(mid).toBeCloseTo(ARCH_CAUSEWAY_X, 3);
    });
});

describe('island buildings', () => {
    it('connect to the island promenade, not a block loop', () => {
        for (const id of ['fac-bayview-island-villa', 'fac-bayview-island-resort']) {
            const r = resolveEntranceConnection(byId(id), ALL_CITY_PLACES, (pt) => hasSidewalkAccess(net, pt));
            expect(r.ok, id).toBe(true);
            if (r.ok) expect(r.onBlockLoop, id).toBe(false);
        }
    });
});

describe('cargo terminal approach', () => {
    it('reaches the terminal entrance by the bent approach path', () => {
        const approach = WALKWAYS.find((w) => w.serves === 'fac-air-cargo-terminal')!;
        const r = resolveEntranceConnection(byId('fac-air-cargo-terminal'), ALL_CITY_PLACES, (pt) => hasSidewalkAccess(net, pt));
        expect(r.ok).toBe(true);
        if (r.ok) {
            expect(r.path.length).toBe(approach.points.length);
            expect(r.path[0]).toEqual(byId('fac-air-cargo-terminal').entrance);
        }
    });
});

describe('walkway definitions', () => {
    it('builds graph nodes for every walkway vertex', () => {
        for (const w of WALKWAYS) {
            for (const p of subdividePolyline(w.closed ? [...w.points, w.points[0]] : w.points, 20)) {
                expect(net.nodes.some((n) => Math.abs(n[0] - p[0]) < 0.01 && Math.abs(n[1] - p[1]) < 0.01), `${w.id} ${p}`).toBe(true);
            }
        }
    });

    it('lays slabs on the ground with finite heights for every walkway', () => {
        for (const w of WALKWAYS.filter((x) => x.kind !== 'bridge')) {
            const slabs = walkwaySlabs(w);
            expect(slabs.length, w.id).toBeGreaterThan(0);
            for (const s of slabs) expect(Number.isFinite(s.groundY), w.id).toBe(true);
        }
    });

    it('island promenade is a closed ring of about 377 m', () => {
        const ring = WALKWAYS.find((w) => w.id === 'island-promenade')!;
        const total = walkwaySlabs(ring).reduce((s, slab) => s + slab.length, 0);
        expect(Math.abs(total - 2 * Math.PI * 60)).toBeLessThan(2);
    });
});
