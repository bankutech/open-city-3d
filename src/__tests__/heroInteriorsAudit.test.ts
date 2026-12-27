import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CINEMA_FOOTPRINT, CINEMA_ROWS, getCinemaFloorY } from '../interiors/cinemaLayout';
import { DREAM_HOUSE_FOOTPRINT } from '../config/dreamHouseData';
import { clampDreamHouseFloor, getDreamHouseFloorMeta } from '../config/buildingFloors';
import { GROUND_FLOOR_GLB_MAP, HERO_INTERIOR_GLB_MAP } from '../interiors/HeroInteriorGltfLayer';

const PUBLIC_DIR = join(process.cwd(), 'public');

describe('FREECITY 05/10 — Real interior experience audit', () => {
    it('keeps Grand Cinema stepped rows monotonic with clear central aisle and valid floor queries', () => {
        expect(CINEMA_ROWS.length).toBe(9);
        expect(CINEMA_FOOTPRINT.width).toBeGreaterThan(20);
        expect(CINEMA_FOOTPRINT.depth).toBeGreaterThan(20);

        let prevY = -1;
        let prevAisleY = -1;
        for (const row of CINEMA_ROWS) {
            expect(row.y).toBeGreaterThan(prevY);
            prevY = row.y;
            const seatFloorY = getCinemaFloorY(row.seatXs[0], row.seatZ);
            expect(seatFloorY).toBeCloseTo(row.y, 2);
            // Central aisle (x = 0) smoothly ramps monotonically upward toward VIP rear
            const aisleY = getCinemaFloorY(0, row.seatZ);
            expect(aisleY).toBeGreaterThanOrEqual(prevAisleY);
            prevAisleY = aisleY;
            for (const sx of row.seatXs) {
                expect(Math.abs(sx)).toBeGreaterThanOrEqual(2.0);
            }
        }
    });

    it('keeps Developer Dream House floor clamping and metadata valid', () => {
        expect(DREAM_HOUSE_FOOTPRINT.width).toBeGreaterThan(10);
        expect(DREAM_HOUSE_FOOTPRINT.depth).toBeGreaterThan(10);
        const low = clampDreamHouseFloor(-99);
        const high = clampDreamHouseFloor(999);
        expect(low).toBeLessThanOrEqual(high);
        expect(getDreamHouseFloorMeta(low)).toBeDefined();
        expect(getDreamHouseFloorMeta(high)).toBeDefined();
    });

    it('maps 11 hero interiors and 17 expansion ground floors to real GLBs on disk', () => {
        const heroUrls = Object.values(HERO_INTERIOR_GLB_MAP);
        const gfUrls = Object.values(GROUND_FLOOR_GLB_MAP);
        expect(heroUrls.length).toBe(11);
        expect(gfUrls.length).toBe(17);
        for (const url of [...heroUrls, ...gfUrls]) {
            const diskPath = join(PUBLIC_DIR, url.replace(/^\//, ''));
            expect(existsSync(diskPath), `missing interior GLB: ${diskPath}`).toBe(true);
        }
    });
});
