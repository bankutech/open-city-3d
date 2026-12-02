import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES, computePlaceExitPose } from '../config/cityPlaces';
import { resolveEntranceConnection, routeFromSidewalk } from '../cityLife/entranceConnector';
import { buildSidewalkNetwork, hasSidewalkAccess } from '../cityLife/sidewalkNetwork';
import { footprintOf } from '../cityLife/buildingVisitPlanner';

const net = buildSidewalkNetwork(undefined, ALL_CITY_PLACES.map(footprintOf));

describe('entrance coverage', () => {
    it('connects every building to the walkable sidewalk graph', () => {
        const failures = ALL_CITY_PLACES
            .map((p) => ({ id: p.id, r: resolveEntranceConnection(p, ALL_CITY_PLACES, (pt) => hasSidewalkAccess(net, pt)) }))
            .filter((e) => !e.r.ok)
            .map((e) => `${e.id}: ${e.r.ok ? '' : e.r.reason}`);
        expect(failures).toEqual([]);
    });

    it('keeps every entrance out of every other building footprint', () => {
        const blocked: string[] = [];
        for (const p of ALL_CITY_PLACES) {
            const [ex, ez] = p.entrance;
            for (const q of ALL_CITY_PLACES) {
                if (q.id === p.id) continue;
                const f = footprintOf(q);
                if (Math.abs(ex - f.cx) < f.hw + 0.5 && Math.abs(ez - f.cz) < f.hd + 0.5) blocked.push(`${p.id} inside ${q.id}`);
            }
        }
        expect(blocked).toEqual([]);
    });

    it('walks every connection path without crossing a building', () => {
        const bad: string[] = [];
        for (const p of ALL_CITY_PLACES) {
            const r = resolveEntranceConnection(p, ALL_CITY_PLACES, (pt) => hasSidewalkAccess(net, pt));
            if (!r.ok) continue;
            const route = routeFromSidewalk(r);
            for (let i = 0; i < route.length - 1; i++) {
                const [ax, az] = route[i];
                const [bx, bz] = route[i + 1];
                for (const q of ALL_CITY_PLACES) {
                    if (q.id === p.id) continue;
                    const f = footprintOf(q);
                    const minX = f.cx - f.hw, maxX = f.cx + f.hw, minZ = f.cz - f.hd, maxZ = f.cz + f.hd;
                    const inside = (x: number, z: number) => x > minX + 0.01 && x < maxX - 0.01 && z > minZ + 0.01 && z < maxZ - 0.01;
                    for (let t = 0; t <= 1; t += 0.02) {
                        if (inside(ax + (bx - ax) * t, az + (bz - az) * t)) { bad.push(`${p.id} path through ${q.id}`); break; }
                    }
                }
            }
        }
        expect([...new Set(bad)]).toEqual([]);
    });

    it('points every entrance outward from its building, matching the facing', () => {
        const yawVector: Record<string, [number, number]> = { south: [0, 1], north: [0, -1], east: [1, 0], west: [-1, 0] };
        const wrong: string[] = [];
        for (const p of ALL_CITY_PLACES) {
            const facing = (p as { facilitySpec?: { facing: string } }).facilitySpec?.facing;
            if (!facing) continue;
            const [ex, ez] = p.entrance;
            const dx = ex - p.position[0];
            const dz = ez - p.position[2];
            const want = yawVector[facing];
            if (dx * want[0] + dz * want[1] <= 0) wrong.push(`${p.id} faces ${facing} but entrance is elsewhere`);
            const exit = computePlaceExitPose(p);
            const ox = exit.pos[0] - p.position[0];
            const oz = exit.pos[2] - p.position[2];
            if (ox * want[0] + oz * want[1] <= 0) wrong.push(`${p.id} exit does not lead out`);
        }
        expect(wrong).toEqual([]);
    });
});
