import { describe, expect, it } from 'vitest';
import { OFFSHORE_ISLETS, sampleSmoothCoastline } from '../config/cityLayout';
import { MAP_CANVAS_SIZE, MAP_WORLD_MAX_X, MAP_WORLD_MAX_Z, MAP_WORLD_MIN_X, MAP_WORLD_MIN_Z, MAP_WORLD_SPAN, mapPxToWorld, worldToMapPx, } from '../navigation/mapRenderer';
import { getCityBlueprint } from '../world/cityData';
import { WORLD_EXTENT } from '../freecity/worldSpec';
describe('cartographic map projection and world atlas landmarks', () => {
    it('maintains square 1:1 world meters across X and Z axes for circular minimap alignment', () => {
        expect(MAP_WORLD_MAX_X - MAP_WORLD_MIN_X).toBe(MAP_WORLD_SPAN);
        expect(MAP_WORLD_MAX_Z - MAP_WORLD_MIN_Z).toBe(MAP_WORLD_SPAN);
        expect(MAP_WORLD_SPAN).toBe(3500);
    });
    it('covers the full FreeCity extent without stretching it', () => {
        expect(MAP_WORLD_MIN_X).toBeLessThanOrEqual(WORLD_EXTENT.minX);
        expect(MAP_WORLD_MAX_X).toBeGreaterThanOrEqual(WORLD_EXTENT.maxX);
        expect(MAP_WORLD_MIN_Z).toBeLessThanOrEqual(WORLD_EXTENT.minZ);
        expect(MAP_WORLD_MAX_Z).toBeGreaterThanOrEqual(WORLD_EXTENT.maxZ);
    });
    it('projects every spec corner inside the canvas', () => {
        const corners: [number, number][] = [
            [WORLD_EXTENT.minX, WORLD_EXTENT.minZ],
            [WORLD_EXTENT.maxX, WORLD_EXTENT.minZ],
            [WORLD_EXTENT.minX, WORLD_EXTENT.maxZ],
            [WORLD_EXTENT.maxX, WORLD_EXTENT.maxZ],
        ];
        for (const [wx, wz] of corners) {
            const [px, py] = worldToMapPx(wx, wz);
            expect(px).toBeGreaterThanOrEqual(0);
            expect(px).toBeLessThanOrEqual(MAP_CANVAS_SIZE);
            expect(py).toBeGreaterThanOrEqual(0);
            expect(py).toBeLessThanOrEqual(MAP_CANVAS_SIZE);
        }
    });
    it('round-trips world coordinates to map pixels cleanly', () => {
        for (const [wx, wz] of [
            [0, 0],
            [-300, 820],
            [-1050, -60],
            [695, 30],
            [480, 0],
        ] as const) {
            const [px, py] = worldToMapPx(wx, wz);
            expect(px).toBeGreaterThanOrEqual(0);
            expect(px).toBeLessThanOrEqual(MAP_CANVAS_SIZE);
            expect(py).toBeGreaterThanOrEqual(0);
            expect(py).toBeLessThanOrEqual(MAP_CANVAS_SIZE);
            const [rx, rz] = mapPxToWorld(px, py);
            expect(rx).toBeCloseTo(wx, 5);
            expect(rz).toBeCloseTo(wz, 5);
        }
    });
    it('generates sculpted smooth island coastline wrapping outside all street edges', () => {
        const poly = sampleSmoothCoastline();
        expect(poly.length).toBeGreaterThan(60);
        for (const [x, z] of poly) {
            expect(Math.hypot(x, z)).toBeGreaterThan(530);
        }
        expect(OFFSHORE_ISLETS).toHaveLength(3);
    });
    it('includes atlas map features: stadium pitch, park ponds, marina boats, and cargo freighters', () => {
        const bp = getCityBlueprint();
        expect(bp.props.some((p) => p.kind === 'stadium-field')).toBe(true);
        expect(bp.props.filter((p) => p.kind === 'park-pond')).toHaveLength(2);
        expect(bp.props.some((p) => p.kind === 'cargo-ship')).toBe(true);
        expect(bp.props.some((p) => p.kind === 'boat')).toBe(true);
    });
});
import { buildingHeightT, clampPanToMap, pickScaleBar, BUILDING_HEIGHT_MAX_M, BUILDING_HEIGHT_MIN_M, } from '../navigation/mapRenderer';
describe('2D map helpers', () => {
    it('maps building heights across the 6 m to 184 m legend range', () => {
        expect(buildingHeightT(BUILDING_HEIGHT_MIN_M)).toBe(0);
        expect(buildingHeightT(BUILDING_HEIGHT_MAX_M)).toBe(1);
        expect(buildingHeightT(1)).toBe(0);
        expect(buildingHeightT(999)).toBe(1);
    });
    it('chooses a scale bar whose width is geographically proportional', () => {
        const bar = pickScaleBar(0.5, 100);
        expect(bar.widthPx).toBeCloseTo(bar.meters * 0.5, 6);
        expect(bar.widthPx).toBeGreaterThanOrEqual(40);
        expect(bar.widthPx).toBeLessThanOrEqual(220);
    });
    it('keeps the scale bar on a round distance when zoomed in or out', () => {
        for (const ppm of [0.05, 0.2, 0.6, 1.5]) {
            const { meters } = pickScaleBar(ppm);
            expect([50, 100, 200, 250, 500, 1000, 2000]).toContain(meters);
        }
    });
    it('centres a map smaller than the viewport and limits pan otherwise', () => {
        expect(clampPanToMap([120, -90], { width: 800, height: 600 }, 400)).toEqual([0, 0]);
        const clamped = clampPanToMap([5000, -5000], { width: 600, height: 600 }, 1200);
        expect(clamped).toEqual([300, -300]);
        expect(clampPanToMap([10, 20], { width: 600, height: 600 }, 1200)).toEqual([10, 20]);
    });
});
