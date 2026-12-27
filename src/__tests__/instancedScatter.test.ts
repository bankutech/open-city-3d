import { describe, expect, it } from 'vitest';
import { ROAD_COORDS, ROAD_WIDTH, SIDEWALK_HEIGHT } from '../config/cityLayout';
import {
    buildProceduralScatterLayout,
    getScatterCountForQuality,
} from '../world/InstancedScatter';

const ewRoads = ROAD_COORDS.filter((z) => z <= 420);
const HALF = ROAD_WIDTH * 0.5;
const inIntersection = (x: number, z: number) =>
    ROAD_COORDS.some((rx) => ewRoads.some((rz) => Math.abs(x - rx) < HALF && Math.abs(z - rz) < HALF));

describe('procedural instanced scatter', () => {
    it('generates a deterministic layout across repeated calls', () => {
        const a = buildProceduralScatterLayout(42);
        const b = buildProceduralScatterLayout(42);
        expect(a.bollards.length).toBeGreaterThan(50);
        expect(a.planters.length).toBeGreaterThan(30);
        expect(a.foliage.length).toBe(a.planters.length);
        expect(a.benches.length).toBeGreaterThan(10);
        expect(a).toEqual(b);
    });

    it('keeps every instanced prop seated on sidewalk height and out of intersections', () => {
        const layout = buildProceduralScatterLayout();
        for (const group of [layout.bollards, layout.planters, layout.foliage, layout.benches]) {
            for (const item of group) {
                expect(Number.isFinite(item.x) && Number.isFinite(item.y) && Number.isFinite(item.z)).toBe(true);
                expect(item.y).toBeGreaterThanOrEqual(SIDEWALK_HEIGHT);
                expect(inIntersection(item.x, item.z), `prop at ${item.x},${item.z} overlaps intersection`).toBe(false);
                expect(item.sx).toBeGreaterThan(0);
                expect(item.sy).toBeGreaterThan(0);
                expect(item.sz).toBeGreaterThan(0);
            }
        }
    });

    it('scales instance counts cleanly across LOW, MEDIUM, HIGH, and ULTRA', () => {
        const total = 200;
        expect(getScatterCountForQuality(total, 'LOW')).toBe(70);
        expect(getScatterCountForQuality(total, 'MEDIUM')).toBe(130);
        expect(getScatterCountForQuality(total, 'HIGH')).toBe(200);
        expect(getScatterCountForQuality(total, 'ULTRA')).toBe(200);
        expect(getScatterCountForQuality(0, 'LOW')).toBe(0);
    });
});
