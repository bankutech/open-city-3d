import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import {
    RefCountedTemplateCache,
    computeSafeUniformScale,
} from '../world/BlenderCityReplacement';
import {
    clearActiveBlenderLocations,
    getActiveBlenderLocationCount,
    isBlenderLocationActive,
    setBlenderLocationActive,
} from '../world/blenderCityStore';
import { GROUND_FLOOR_GLB_MAP, HERO_INTERIOR_GLB_MAP } from '../interiors/HeroInteriorGltfLayer';

const PUBLIC_DIR = join(process.cwd(), 'public');

describe('BlenderCityReplacement', () => {
    it('keeps uniform fit scale clamped to safe real-world bounds', () => {
        expect(computeSafeUniformScale([56, 12, 34], [56, 12, 34])).toBeCloseTo(1, 5);
        expect(computeSafeUniformScale([20, 12, 20], [200, 100, 200])).toBe(0.45);
        expect(computeSafeUniformScale([100, 12, 100], [10, 10, 10])).toBe(1.85);
        expect(computeSafeUniformScale([30, 10, 30], undefined)).toBe(1);
    });

    it('never disposes live referenced templates under cache pressure and retries failed loads safely', () => {
        const disposed: string[] = [];
        const cache = new RefCountedTemplateCache<string>(2, (v) => disposed.push(v));

        cache.acquire('/a.glb', 'A', 1);
        cache.acquire('/b.glb', 'B', 2);
        // Both A and B have refCount === 1: adding C must NOT dispose A or B
        cache.acquire('/c.glb', 'C', 3);
        expect(disposed).toEqual([]);
        expect(cache.getSize()).toBe(3);
        expect(cache.getRefCount('/a.glb')).toBe(1);

        // Releasing A allows eviction to bring size back to maxTemplates (2)
        cache.release('/a.glb', 4);
        expect(disposed).toEqual(['A']);
        expect(cache.has('/a.glb')).toBe(false);
        expect(cache.has('/b.glb')).toBe(true);
        expect(cache.has('/c.glb')).toBe(true);

        // Failed load clears inflight and enforces cooldown before retrying
        cache.markInflight('/d.glb');
        expect(cache.isInflight('/d.glb')).toBe(true);
        expect(cache.canAttempt('/d.glb', 100)).toBe(false);
        cache.markFailed('/d.glb', 5000, 100);
        expect(cache.isInflight('/d.glb')).toBe(false);
        expect(cache.canAttempt('/d.glb', 1000)).toBe(false);
        expect(cache.canAttempt('/d.glb', 5200)).toBe(true);

        // Cleanup
        cache.clear();
        expect(cache.getSize()).toBe(0);
    });

    it('tracks active Blender replacement IDs accurately for legacy shell suppression', () => {
        const listener = vi.fn();
        clearActiveBlenderLocations();
        expect(getActiveBlenderLocationCount()).toBe(0);

        setBlenderLocationActive('personal-hq', true);
        expect(isBlenderLocationActive('personal-hq')).toBe(true);
        expect(getActiveBlenderLocationCount()).toBe(1);

        setBlenderLocationActive('personal-hq', false);
        expect(isBlenderLocationActive('personal-hq')).toBe(false);
        expect(getActiveBlenderLocationCount()).toBe(0);
        expect(listener).not.toHaveBeenCalled();
    });

    it('maps all 11 hero interior GLBs and 17 ground-floor GLBs to real files on disk', () => {
        const ids = Object.keys(HERO_INTERIOR_GLB_MAP);
        expect(ids.length).toBe(11);
        for (const id of ids) {
            const url = HERO_INTERIOR_GLB_MAP[id];
            const diskPath = join(PUBLIC_DIR, url.replace(/^\//, ''));
            expect(existsSync(diskPath), `missing hero interior GLB: ${diskPath}`).toBe(true);
        }
        const gfIds = Object.keys(GROUND_FLOOR_GLB_MAP);
        expect(gfIds.length).toBe(17);
        for (const id of gfIds) {
            const url = GROUND_FLOOR_GLB_MAP[id];
            const diskPath = join(PUBLIC_DIR, url.replace(/^\//, ''));
            expect(existsSync(diskPath), `missing ground-floor GLB: ${diskPath}`).toBe(true);
        }
    });

    it('has deterministic bounded fit overrides for all 300 locations with <=2.0x XZ stretch', () => {
        const fitPath = join(process.cwd(), 'src', 'world', 'blenderFitOverrides.json');
        expect(existsSync(fitPath)).toBe(true);
        const fit = JSON.parse(readFileSync(fitPath, 'utf8')) as Record<string, { sx: number; sy: number; sz: number; rotOffset: number }>;
        expect(Object.keys(fit).length).toBe(300);
        for (const [id, v] of Object.entries(fit)) {
            expect(v.sx, id).toBeGreaterThanOrEqual(0.35);
            expect(v.sx, id).toBeLessThanOrEqual(2.2);
            expect(v.sy, id).toBeGreaterThanOrEqual(0.35);
            expect(v.sy, id).toBeLessThanOrEqual(2.4);
            expect(v.sz, id).toBeGreaterThanOrEqual(0.35);
            expect(v.sz, id).toBeLessThanOrEqual(2.2);
            const stretch = Math.max(v.sx / v.sz, v.sz / v.sx);
            expect(stretch, `${id} XZ stretch`).toBeLessThanOrEqual(2.01);
        }
    });

    it('keeps compressed storefronts_shells.glb under 4 MB', () => {
        const p = join(PUBLIC_DIR, 'models', 'showcase', 'storefronts_shells.glb');
        expect(existsSync(p)).toBe(true);
        const stat = require('node:fs').statSync(p);
        expect(stat.size / 1048576).toBeLessThan(4.0);
    });

    it('exports all 75 extended Blender assets (54 catalog + 17 ground floors + 1 district + 3 storefronts)', () => {
        const extPath = join(PUBLIC_DIR, 'models', 'blender', 'manifest_extended.json');
        expect(existsSync(extPath)).toBe(true);
        const ext = JSON.parse(readFileSync(extPath, 'utf8'));
        expect(ext.totalJobs).toBe(75);
        expect(ext.okCount).toBe(75);
        expect(ext.failCount).toBe(0);
        for (const e of ext.entries) {
            const diskPath = join(PUBLIC_DIR, e.url.replace(/^\//, ''));
            expect(existsSync(diskPath), `missing extended GLB: ${diskPath}`).toBe(true);
        }
    });

    it('exports all 317 Blender GLBs (300 locations + 11 interiors + 6 kits) on disk', () => {
        const manifestPath = join(PUBLIC_DIR, 'models', 'blender', 'manifest.json');
        expect(existsSync(manifestPath)).toBe(true);
        const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
        expect(manifest.totalRegistered).toBe(317);
        expect(manifest.okCount).toBe(317);
        expect(manifest.failCount).toBe(0);

        const placeIds = new Set(ALL_CITY_PLACES.map((p) => p.id));
        const seen = new Set<string>();
        let locations = 0;
        let interiors = 0;
        let kits = 0;

        for (const e of manifest.entries) {
            expect(seen.has(e.id), `duplicate manifest id ${e.id}`).toBe(false);
            seen.add(e.id);
            expect(e.status).toBe('OK');
            const diskPath = join(PUBLIC_DIR, e.url.replace(/^\//, ''));
            expect(existsSync(diskPath), `missing GLB: ${diskPath}`).toBe(true);
            if (e.kind === 'location') {
                locations++;
                expect(placeIds.has(e.id), `location id not in ALL_CITY_PLACES: ${e.id}`).toBe(true);
            } else if (e.kind === 'interior') {
                interiors++;
            } else if (e.kind === 'kit') {
                kits++;
            }
        }
        expect(locations).toBe(300);
        expect(interiors).toBe(11);
        expect(kits).toBe(6);
    });
});
