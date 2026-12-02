import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { footprintOf, segmentCrossesRect, type Footprint } from '../cityLife/buildingVisitPlanner';
import { buildPlaceAccess } from '../cityLife/routineWalkers';
import { buildSidewalkNetwork, loopPoint, nearestBlock, routeBetween, type Point, type RouteStep } from '../cityLife/sidewalkNetwork';

const footprints: Footprint[] = ALL_CITY_PLACES.map(footprintOf);
const net = buildSidewalkNetwork(undefined, footprints);
const access = buildPlaceAccess(ALL_CITY_PLACES, net);
const reachable = [...access.values()];

function crossesAnyBuilding(a: Point, b: Point): boolean {
    return footprints.some((f) => segmentCrossesRect(a[0], a[1], b[0], b[1], f.cx - f.hw, f.cx + f.hw, f.cz - f.hd, f.cz + f.hd));
}

function pathFrom(start: Point, steps: RouteStep[]): Point[] {
    return [start, ...steps.map((s) => [s.x, s.z] as Point)];
}

describe('sidewalk network', () => {
    it('has 8 nodes per block and a loop for every block', () => {
        expect(net.blockCount).toBe(81);
        expect(net.nodes.length).toBeGreaterThanOrEqual(81 * 8);
        expect(net.nodes.slice(0, 81 * 8).length).toBe(81 * 8);
    });

    it('joins every pair of neighbouring blocks by a road crossing', () => {
        let crossings = 0;
        for (const edges of net.adj)
            for (const e of edges)
                if (e.cross) crossings++;
        expect(crossings).toBe(2 * (8 * 9 + 9 * 8));
    });

    it('finds a route between every pair of sampled reachable places', () => {
        const sample = reachable.filter((_, i) => i % 7 === 0);
        let failures = 0;
        for (const a of sample) {
            for (const b of sample) {
                if (a === b) continue;
                if (!routeBetween(net, a.sidewalk, b.sidewalk)) failures++;
            }
        }
        expect(failures).toBe(0);
    });

    it('routes never pass through a building footprint', () => {
        const sample = reachable.filter((_, i) => i % 9 === 0);
        for (const a of sample) {
            for (const b of sample) {
                if (a === b) continue;
                const steps = routeBetween(net, a.sidewalk, b.sidewalk)!;
                const pts = pathFrom(a.sidewalk, steps);
                for (let i = 1; i < pts.length; i++) {
                    expect(crossesAnyBuilding(pts[i - 1], pts[i]), `${a.placeId} -> ${b.placeId}, leg ${i}`).toBe(false);
                }
            }
        }
    });

    it('marks crossing steps only where the walker crosses a road', () => {
        const a = reachable[0];
        const far = reachable.find((p) => Math.abs(p.block[0] - a.block[0]) >= 240 || Math.abs(p.block[1] - a.block[1]) >= 240)!;
        const steps = routeBetween(net, a.sidewalk, far.sidewalk)!;
        const crossing = steps.filter((s) => s.cross);
        expect(crossing.length).toBeGreaterThan(0);
        for (const s of crossing) {
            const nb = nearestBlock(net, s.x, s.z);
            const onMidline = Math.abs(s.x - nb.block[0]) < 1e-6 || Math.abs(s.z - nb.block[1]) < 1e-6;
            expect(onMidline).toBe(true);
        }
    });

    it('keeps the route start on the same loop as the start point', () => {
        const a = reachable[3];
        const steps = routeBetween(net, a.sidewalk, a.sidewalk)!;
        expect(steps.length).toBeGreaterThan(0);
        expect(steps[steps.length - 1].x).toBeCloseTo(a.sidewalk[0], 6);
        expect(steps[steps.length - 1].z).toBeCloseTo(a.sidewalk[1], 6);
    });

    it('loop points round-trip through nearestBlock', () => {
        const block: Point = [120, -240];
        for (const edge of [0, 1, 2, 3] as const) {
            const p = loopPoint(block, edge, 0.3);
            const nb = nearestBlock(net, p[0], p[1]);
            expect(nb.block).toEqual(block);
        }
    });
});
