import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import {
    BUILDING_ASSETS,
    getBuildingAsset,
    lodForDistance,
    qualityScore,
    requireBuildingAsset,
    summarizeAssetRegistry,
} from '../config/assetRegistry';
import { buildBuildingDetailChunks } from '../world/BuildingDetailSystem';
import { forecourtFootprints, onCarriageway, planForecourt } from '../world/forecourtLayout';

describe('centralised building asset registry', () => {
    it('registers every catalogue building exactly once', () => {
        expect(BUILDING_ASSETS.length).toBe(ALL_CITY_PLACES.length);
        const ids = new Set<string>();
        for (const asset of BUILDING_ASSETS) {
            expect(ids.has(asset.buildingId)).toBe(false);
            ids.add(asset.buildingId);
        }
        for (const place of ALL_CITY_PLACES) {
            expect(ids.has(place.id)).toBe(true);
            expect(getBuildingAsset(place.id)?.name).toBe(place.name);
        }
        expect(() => requireBuildingAsset('not-a-real-building')).toThrow();
    });

    it('redistributes no third-party model files', () => {
        const summary = summarizeAssetRegistry();
        expect(summary.externalModels).toBe(0);
        for (const asset of BUILDING_ASSETS) {
            expect(asset.provenance.externalModel).toBe(false);
            expect(asset.provenance.sourceUrl).toBeNull();
            expect(asset.provenance.licence.length).toBeGreaterThan(0);
            expect(asset.provenance.attribution.length).toBeGreaterThan(0);
        }
    });

    it('gives every building a distinct, deterministic asset identity', () => {
        const signatures = new Set(
            BUILDING_ASSETS.map(
                (a) => `${a.massing.family}|${a.massing.variant}|${a.massing.crown}|${a.massing.roof}|${a.massing.entrance}|${a.massing.bays}x${a.massing.floors}`,
            ),
        );
        // Many combinations exist across the catalogue rather than one generic building.
        expect(signatures.size).toBeGreaterThan(200);
        const first = BUILDING_ASSETS[0];
        expect(getBuildingAsset(first.buildingId)?.massing).toEqual(first.massing);
    });

    it('records ordered LOD tiers and sensible triangle budgets', () => {
        for (const asset of BUILDING_ASSETS) {
            expect(asset.lod.near).toBeLessThan(asset.lod.mid);
            expect(asset.lod.mid).toBeLessThan(asset.lod.far);
            expect(asset.lod.trianglesNear).toBeGreaterThan(0);
            expect(asset.lod.trianglesNear).toBeGreaterThanOrEqual(asset.lod.trianglesMid);
            expect(lodForDistance(asset, 0)).toBe('near');
            expect(lodForDistance(asset, asset.lod.near + 1)).toBe('mid');
            expect(lodForDistance(asset, asset.lod.far + 1)).toBe('none');
        }
    });

    it('scores every asset inside the documented 1-100 range', () => {
        for (const asset of BUILDING_ASSETS) {
            const score = qualityScore(asset);
            expect(score).toBeGreaterThanOrEqual(1);
            expect(score).toBeLessThanOrEqual(100);
            expect(asset.signs.length).toBeGreaterThan(0);
        }
        const summary = summarizeAssetRegistry();
        expect(summary.averageQuality).toBeGreaterThan(70);
    });

    it('builds merged per-district detail chunks for facilities and shell towers', () => {
        const chunks = buildBuildingDetailChunks();
        expect(chunks.length).toBeGreaterThan(0);
        const withGeometry = chunks.filter((c) => c.structures || c.coarseStructures);
        expect(withGeometry.length).toBe(chunks.length);
        const totalVertices = chunks.reduce((sum, c) => sum + (c.structures?.attributes.position.count ?? 0), 0);
        expect(totalVertices).toBeGreaterThan(1000);
        // Two LOD tiers must be authored so the far view can drop fine detail.
        expect(chunks.some((c) => c.coarseStructures)).toBe(true);
    });

    it('keeps every planned forecourt on the pavement', () => {
        let planned = 0;
        for (const asset of BUILDING_ASSETS) {
            if (asset.assetClass !== 'bespoke-facility' && asset.assetClass !== 'shell-tower')
                continue;
            const plan = planForecourt(asset);
            if (!plan)
                continue;
            planned += 1;
            expect(plan.reach).toBeGreaterThanOrEqual(1.6);
            for (const footprint of forecourtFootprints(plan)) {
                for (const [x, z] of footprint.corners)
                    expect(onCarriageway(x, z), `${asset.buildingId} ${footprint.kind}`).toBe(false);
            }
        }
        expect(planned).toBeGreaterThan(250);
    });

    it('uses the shell-tower facade treatment for the placeholder massing towers', () => {
        const shells = BUILDING_ASSETS.filter((a) => a.assetClass === 'shell-tower');
        expect(shells.length).toBeGreaterThan(0);
        for (const shell of shells) {
            expect(shell.provenance.generator).toContain('BuildingDetailSystem');
            expect(shell.lod.near).toBeGreaterThan(0);
        }
    });
});
