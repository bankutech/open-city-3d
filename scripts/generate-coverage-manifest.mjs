import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const PUBLIC = join(ROOT, 'public');
const OUT = join(ROOT, 'docs', 'assets', 'BLENDER_COVERAGE_MANIFEST.json');

function loadJson(path) {
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

const mainManifest = loadJson(join(PUBLIC, 'models', 'blender', 'manifest.json'));
const extManifest = loadJson(join(PUBLIC, 'models', 'blender', 'manifest_extended.json'));
const showcaseManifest = loadJson(join(PUBLIC, 'models', 'showcase', 'showcase_manifest.json'));
const fitCheck = loadJson(join(ROOT, 'docs', 'assets', 'BLENDER_RUNTIME_MANIFEST_CHECK.json'));

// Which exported assets are ACTUALLY referenced/mounted by runtime source files
const mountedSources = {
    locations300: 'src/world/BlenderCityReplacement.tsx (+ src/world/blenderFitOverrides.json)',
    heroInteriors11: 'src/interiors/HeroInteriorGltfLayer.tsx',
    groundFloors17: 'src/interiors/HeroInteriorGltfLayer.tsx',
    showcaseChunks: 'src/world/MeridianHighStreetSlice.tsx (+ SignBoard shop signage)',
    showcaseProps: 'src/world/HeroStreetProps.tsx',
    catalogExtras54: 'src/world/BlenderExtendedAssets.tsx (7 structures with colliders; 47 vehicles/NPCs/props/trees documented in BLENDER_RUNTIME_PROVENANCE.md)',
    environmentKits6: 'src/world/BlenderExtendedAssets.tsx (all 6 kits distributed to real city coordinates with distance streaming)',
    meridianBoulevard: 'src/world/BlenderExtendedAssets.tsx (placed adjacent to Meridian High Street clear of road colliders)',
};

const mainEntries = mainManifest?.entries ?? [];
const extEntries = extManifest?.entries ?? [];
const showcaseExports = showcaseManifest?.exports ?? [];

const countOk = (list, filter) => list.filter((e) => e.status === 'OK' && filter(e)).length;
const countFail = (list, filter) => list.filter((e) => e.status !== 'OK' && filter(e)).length;

const summary = {
    generatedAt: new Date().toISOString(),
    categories: {
        locations300: {
            exported: countOk(mainEntries, (e) => e.kind === 'location'),
            failed: countFail(mainEntries, (e) => e.kind === 'location'),
            mountedIn: mountedSources.locations300,
            totalSizeMB: Number((mainEntries.filter((e) => e.kind === 'location').reduce((s, e) => s + (e.sizeKB || 0), 0) / 1024).toFixed(1)),
        },
        heroInteriors11: {
            exported: countOk(mainEntries, (e) => e.kind === 'interior'),
            failed: countFail(mainEntries, (e) => e.kind === 'interior'),
            mountedIn: mountedSources.heroInteriors11,
        },
        environmentKits6: {
            exported: countOk(mainEntries, (e) => e.kind === 'kit'),
            failed: countFail(mainEntries, (e) => e.kind === 'kit'),
            mountedIn: mountedSources.environmentKits6,
        },
        catalogExtras281_334: {
            exported: countOk(extEntries, (e) => e.kind === 'catalog'),
            failed: countFail(extEntries, (e) => e.kind === 'catalog'),
            mountedIn: mountedSources.catalogExtras54,
        },
        groundFloors17: {
            exported: countOk(extEntries, (e) => e.kind === 'ground-floor'),
            failed: countFail(extEntries, (e) => e.kind === 'ground-floor'),
            mountedIn: mountedSources.groundFloors17,
        },
        meridianBoulevardStreet: {
            exported: countOk(extEntries, (e) => e.kind === 'district'),
            failed: countFail(extEntries, (e) => e.kind === 'district'),
            mountedIn: mountedSources.meridianBoulevard,
        },
        showcaseMeridianHighStreet: {
            exported: showcaseExports.length + countOk(extEntries, (e) => e.kind === 'showcase'),
            failed: countFail(extEntries, (e) => e.kind === 'showcase'),
            mountedIn: `${mountedSources.showcaseChunks} + ${mountedSources.showcaseProps}`,
        },
    },
    fitAudit: {
        totalMappedLocations: fitCheck?.totalRows ?? 0,
        uniqueIds: fitCheck?.uniqueRuntimeIds ?? 0,
        axisRatioOver1_5Count: fitCheck?.axisRatioOver1_5Count ?? 0,
        overridesGenerated: existsSync(join(ROOT, 'src', 'world', 'blenderFitOverrides.json'))
            ? Object.keys(loadJson(join(ROOT, 'src', 'world', 'blenderFitOverrides.json'))).length
            : 0,
        scaleStrategy: 'Deterministic bounded anisotropic fit (sx/sy/sz + 90deg rotOffset) + ground seating (minY) in BlenderCityReplacement.tsx',
    },
    totals: {
        exportedOk: countOk(mainEntries, () => true) + countOk(extEntries, () => true) + showcaseExports.length,
        exportedFailed: countFail(mainEntries, () => true) + countFail(extEntries, () => true),
        totalSizeMB: Number(((mainManifest?.totalSizeMB ?? 0) + (extManifest?.totalSizeMB ?? 0) + (showcaseExports.reduce((s, e) => s + (e.sizeKB || 0), 0) / 1024)).toFixed(1)),
    },
};

mkdirSync(join(ROOT, 'docs', 'assets'), { recursive: true });
writeFileSync(OUT, JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(summary, null, 2));
