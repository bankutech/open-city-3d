import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SHOWCASE_DIR = join(ROOT, 'public', 'models', 'showcase');

describe('Meridian High Street showcase export & manifest', () => {
    it('keeps all 300 Blender runtime mappings valid and unique', () => {
        const checkPath = join(ROOT, 'docs', 'assets', 'BLENDER_RUNTIME_MANIFEST_CHECK.json');
        expect(existsSync(checkPath)).toBe(true);
        const report = JSON.parse(readFileSync(checkPath, 'utf8'));
        expect(report.totalRows).toBe(300);
        expect(report.uniqueRuntimeIds).toBe(300);
        expect(report.duplicateIds).toEqual([]);
        expect(report.missingBlendFiles).toEqual([]);
        expect(report.missingInteriorFiles).toEqual([]);
        expect(report.valid).toBe(true);
    });

    it('has all manifest-listed split showcase GLBs on disk within sane size limits', () => {
        const manifestPath = join(SHOWCASE_DIR, 'showcase_manifest.json');
        expect(existsSync(manifestPath)).toBe(true);
        const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
        expect(manifest.exports.length).toBeGreaterThanOrEqual(8);
        for (const item of manifest.exports) {
            const glbPath = join(SHOWCASE_DIR, item.file);
            expect(existsSync(glbPath), `missing ${item.file}`).toBe(true);
            expect(item.sizeKB).toBeGreaterThan(10);
            expect(item.sizeKB).toBeLessThan(8000);
        }
    });

    it('exports 59 Three.js Y-up collision proxies with positive dimensions', () => {
        const proxiesPath = join(SHOWCASE_DIR, 'collision_proxies.json');
        expect(existsSync(proxiesPath)).toBe(true);
        const data = JSON.parse(readFileSync(proxiesPath, 'utf8'));
        expect(data.coordinateSystem).toBe('three-y-up');
        expect(data.count).toBe(59);
        expect(data.proxies.length).toBe(59);
        for (const p of data.proxies) {
            expect(p.size[0]).toBeGreaterThan(0);
            expect(p.size[1]).toBeGreaterThan(0);
            expect(p.size[2]).toBeGreaterThan(0);
        }
    });
});
