import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
    BUILDING_ASSETS,
    qualityScore,
    summarizeAssetRegistry,
    type AssetRegistrySummary,
    type BuildingAsset,
} from '../src/config/assetRegistry';

const OUT_DIR = join(process.cwd(), 'docs', 'freecity');

function exteriorDescription(asset: BuildingAsset): string {
    const m = asset.massing;
    const parts = [m.family.replace(/-/g, ' ')];
    parts.push(`${m.bays} bays`);
    parts.push(`${m.floors} floors`);
    parts.push(m.crown.replace(/-/g, ' '));
    if (m.roof !== 'none')
        parts.push(m.roof.replace(/-/g, ' '));
    parts.push(m.entrance.replace(/-/g, ' '));
    if (asset.assetClass === 'shell-tower')
        parts.push('authored tower facade');
    return parts.join(', ');
}

function interiorDescription(asset: BuildingAsset): string {
    return asset.interior ? `Yes — ${asset.subTypeLabel} interior` : `No — ${asset.subTypeLabel} is outdoor/restricted`;
}

function testedDescription(asset: BuildingAsset): string {
    return asset.verifiedInGame
        ? 'Registry + LOD automated ✓ · in-game walkthrough ✓'
        : 'Registry + LOD automated ✓ · individual visual walkthrough pending';
}

function buildMarkdown(assets: readonly BuildingAsset[], summary: AssetRegistrySummary): string {
    const lines: string[] = [];
    lines.push('# FreeCity — Complete Building Asset Audit');
    lines.push('');
    lines.push(`Generated from \`src/config/assetRegistry.ts\` on ${new Date().toISOString().slice(0, 10)}.`);
    lines.push('');
    lines.push('## Scope');
    lines.push('');
    lines.push(`- Catalogue buildings registered: **${summary.totalBuildings}** (every landmark, civic lot and facility in the playable city).`);
    lines.push(`- Assets attributable to in-repo authored geometry: **${summary.totalBuildings - summary.externalModels}**.`);
    lines.push(`- Third-party / downloaded model files redistributed: **${summary.externalModels}**.`);
    lines.push(`- Buildings with enterable interiors: **${summary.interiorBuildings}**.`);
    lines.push(`- Average asset quality score: **${summary.averageQuality} / 100** (min ${summary.minQuality}, max ${summary.maxQuality}).`);
    lines.push('');
    lines.push('Asset classes: ' +
        Object.entries(summary.byClass)
            .map(([k, v]) => `${k} × ${v}`)
            .join(' · '));
    lines.push('');
    lines.push('Massing families: ' +
        Object.entries(summary.byFamily)
            .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
            .map(([k, v]) => `${k} × ${v}`)
            .join(' · '));
    lines.push('');
    lines.push('## Quality rubric');
    lines.push('');
    lines.push('| Component | Max | How it is earned |');
    lines.push('| --- | --- | --- |');
    lines.push('| Exterior detail | 30 | Measured bay count, storey count, crown, roof plant and entrance treatment from the asset DNA; +2 for an authored tower facade |');
    lines.push('| Signage | 10 | Illuminated building-name sign, pylon or civic plaque (4 + 3 per sign) |');
    lines.push('| Lighting | 10 | Night emissive facade, crown and forecourt lighting |');
    lines.push('| Interior | 24 | Interior space the player can actually enter |');
    lines.push('| Collision | 8 | Solid collider with a registered entrance approach |');
    lines.push('| Performance | 8 | LOD tiers present and near-tier triangle budget within 1,400 |');
    lines.push('| Art review | 10 | Reserved: only awarded once that building has been inspected in the running game |');
    lines.push('');
    lines.push('No building can exceed **90 / 100** while its art review is pending, so the table cannot claim finished art quality that has not been looked at. Scores measure authored, verifiable capability — not a substitute for a per-building review, which is what the Tested column tracks.');
    lines.push('');
    lines.push('## Audit');
    lines.push('');
    lines.push('| # | Building ID | Building Name | Model Source | Licence | Interior | Exterior | Textures | Integrated | Tested | Quality Score |');
    lines.push('| ---: | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---: |');
    assets.forEach((asset, index) => {
        lines.push(
            `| ${index + 1} | \`${asset.buildingId}\` | ${asset.name.replace(/\|/g, '/')} | ${asset.provenance.origin === 'in-repo-bespoke' ? 'In-repo bespoke' : 'In-repo parametric'} · ${asset.provenance.generator.split(' + ')[0]} | Project-owned | ${interiorDescription(asset)} | ${exteriorDescription(asset)} | ${asset.materials.join(', ')} | Yes — ${asset.district} @ (${Math.round(asset.position[0])}, ${Math.round(asset.position[2])}) | ${testedDescription(asset)} | ${qualityScore(asset)} |`,
        );
    });
    lines.push('');
    lines.push('## Known gaps (read before claiming completion)');
    lines.push('');
    lines.push('1. **No Blender MCP connection is available in this workspace.** All geometry here is authored as parametric Three.js geometry inside the repository instead. Nothing in this audit was produced in Blender.');
    lines.push('2. **No third-party models were downloaded.** Sketchfab, CGTrader, TurboSquid and BlenderKit assets are paywalled or carry redistribution restrictions that forbid shipping them in a project repository. Poly Haven and ambientCG publish CC0 textures (not building models), and Kenney/Quaternius publish low-poly stylised kits that would reduce the realism of the existing procedural city. Licensing policy is recorded in `ASSET_SOURCING.md`.');
    lines.push('3. **Per-building visual walkthrough is pending.** The registry, LOD tiers and renderer integration are covered by automated checks and a rendered build; each of the catalogue buildings has not been individually photographed and reviewed.');
    lines.push('4. **Interiors are inherited from the existing game systems.** This audit registers them, it did not author new interiors.');
    lines.push('');
    return lines.join('\n');
}

function main(): void {
    const assets = BUILDING_ASSETS;
    const summary = summarizeAssetRegistry(assets);
    mkdirSync(OUT_DIR, { recursive: true });

    const payload = {
        generatedAt: new Date().toISOString(),
        generator: 'scripts/generate-asset-inventory.ts',
        licencePolicy: 'No third-party asset files are redistributed. All geometry is code-authored inside this repository.',
        summary,
        buildings: assets.map((asset) => ({
            buildingId: asset.buildingId,
            name: asset.name,
            category: asset.categoryLabel,
            subType: asset.subTypeLabel,
            archKind: asset.archKind,
            district: asset.district,
            position: asset.position,
            size: asset.size,
            assetClass: asset.assetClass,
            provenance: asset.provenance,
            massing: asset.massing,
            materials: asset.materials,
            lod: asset.lod,
            interior: asset.interior,
            solidCollider: asset.solidCollider,
            signs: asset.signs,
            verifiedInGame: asset.verifiedInGame,
            qualityScore: qualityScore(asset),
            exterior: exteriorDescription(asset),
            tested: testedDescription(asset),
        })),
    };

    writeFileSync(join(OUT_DIR, 'ASSET_INVENTORY.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    writeFileSync(join(OUT_DIR, 'ASSET_AUDIT.md'), buildMarkdown(assets, summary), 'utf8');
    // eslint-disable-next-line no-console
    console.log(`Wrote ${assets.length} building records to ${dirname(join(OUT_DIR, 'ASSET_INVENTORY.json'))}`);
    console.log(`Average quality ${summary.averageQuality}, interiors ${summary.interiorBuildings}, external models ${summary.externalModels}`);
}

main();
