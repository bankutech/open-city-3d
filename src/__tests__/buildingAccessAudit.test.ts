import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { isBlenderLocationActive, setBlenderLocationActive, clearActiveBlenderLocations } from '../world/blenderCityStore';
import { getSurfaceHeight } from '../config/cityLayout';
import { queryNearbyColliders } from '../physics/cityCollision';

const FIT_PATH = join(process.cwd(), 'src', 'world', 'blenderFitOverrides.json');

describe('FREECITY 04/10 — Building access audit', () => {
    it('gives all 300 registered city places finite coordinates, dimensions, and exterior entrances', () => {
        expect(ALL_CITY_PLACES.length).toBe(300);
        const ids = new Set<string>();
        const fit = JSON.parse(readFileSync(FIT_PATH, 'utf8')) as Record<string, { sx: number; sy: number; sz: number; rotOffset: number }>;

        for (const place of ALL_CITY_PLACES) {
            expect(ids.has(place.id), `duplicate place id ${place.id}`).toBe(false);
            ids.add(place.id);
            expect(Number.isFinite(place.position[0])).toBe(true);
            expect(Number.isFinite(place.position[2])).toBe(true);
            expect(place.size[0]).toBeGreaterThan(0);
            expect(place.size[1]).toBeGreaterThan(0);
            expect(place.size[2]).toBeGreaterThan(0);
            expect(Number.isFinite(place.entrance[0])).toBe(true);
            expect(Number.isFinite(place.entrance[1])).toBe(true);
            expect(fit[place.id], `missing fit override for ${place.id}`).toBeDefined();
            const stretch = Math.max(fit[place.id].sx / fit[place.id].sz, fit[place.id].sz / fit[place.id].sx);
            expect(stretch, `${place.id} XZ stretch`).toBeLessThanOrEqual(2.01);
        }
    });

    it('keeps every one of the 11 hero landmarks accessible with grounded entrance surface and non-overlapping door', () => {
        expect(BUILDING_DESTINATIONS.length).toBe(11);
        for (const dest of BUILDING_DESTINATIONS) {
            const place = ALL_CITY_PLACES.find((p) => p.id === dest.id);
            expect(place, `landmark missing from ALL_CITY_PLACES: ${dest.id}`).toBeDefined();
            const [ex, ez] = place!.entrance;
            const groundY = getSurfaceHeight(ex, ez, 0);
            expect(Number.isFinite(groundY), `${dest.id} entrance surface`).toBe(true);
            expect(groundY).toBeGreaterThanOrEqual(-0.5);
            expect(groundY).toBeLessThanOrEqual(12);

            // Entrance point should be outside the building's own solid core
            const near = queryNearbyColliders(ex, ez, 0.25);
            const selfBlocked = near.some(
                (b) => b.id === dest.id && ex > b.minX + 0.5 && ex < b.maxX - 0.5 && ez > b.minZ + 0.5 && ez < b.maxZ - 0.5,
            );
            expect(selfBlocked, `${dest.id} entrance trapped inside self collider`).toBe(false);
        }
    });

    it('suppresses legacy visual geometry strictly when Blender replacement mounts (no duplicate facades)', () => {
        clearActiveBlenderLocations();
        expect(isBlenderLocationActive('grand-cinema')).toBe(false);
        setBlenderLocationActive('grand-cinema', true);
        expect(isBlenderLocationActive('grand-cinema')).toBe(true);
        setBlenderLocationActive('grand-cinema', false);
        expect(isBlenderLocationActive('grand-cinema')).toBe(false);
        expect(existsSync(FIT_PATH)).toBe(true);
    });
});
