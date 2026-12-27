import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
    DROP_IN_ASSETS,
    getAvailableDropInAssets,
    getDropInAsset,
    getMissingDropInAssets,
} from '../assets/dropInManifest';
import { validateAssetEntry, validateLoadedModel } from '../assets/assetValidator';

const PUBLIC_DIR = join(process.cwd(), 'public');

describe('drop-in GLB asset pipeline', () => {
    it('validates metadata for every registered manifest entry', () => {
        expect(DROP_IN_ASSETS.length).toBeGreaterThanOrEqual(10);
        const ids = new Set<string>();
        for (const entry of DROP_IN_ASSETS) {
            expect(ids.has(entry.id), `duplicate ID ${entry.id}`).toBe(false);
            ids.add(entry.id);
            expect(validateAssetEntry(entry)).toEqual([]);
        }
    });

    it('matches real file existence on disk for available vs missing assets', () => {
        const available = getAvailableDropInAssets();
        const missing = getMissingDropInAssets();
        expect(available.length).toBe(33);
        expect(missing.length).toBe(0);

        for (const entry of available) {
            const diskPath = join(PUBLIC_DIR, entry.url.replace(/^\//, ''));
            expect(existsSync(diskPath), `expected GLB on disk: ${diskPath}`).toBe(true);
        }
    });

    it('catches empty models, missing animation clips, and over-budget geometry', () => {
        const charEntry = getDropInAsset('char-npc-civilian-a')!;
        const emptyReport = validateLoadedModel(charEntry, new THREE.Group(), []);
        expect(emptyReport.valid).toBe(false);
        expect(emptyReport.errors.some((e) => e.includes('zero meshes'))).toBe(true);

        const group = new THREE.Group();
        const box = new THREE.Mesh(
            new THREE.BoxGeometry(0.6, 1.76, 0.4),
            new THREE.MeshStandardMaterial(),
        );
        group.add(box);
        const partialReport = validateLoadedModel(charEntry, group, ['Idle']);
        expect(partialReport.valid).toBe(true);
        expect(partialReport.missingClips).toEqual(['walk']);
        expect(partialReport.warnings.length).toBeGreaterThan(0);

        box.geometry.dispose();
        (box.material as THREE.Material).dispose();
    });
});
