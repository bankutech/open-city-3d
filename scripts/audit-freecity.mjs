import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const assets = [];
for (const root of ['blender-assets', 'public']) {
    for (const relative of readdirSync(root, { recursive: true })) {
        const file = root + '/' + relative.replaceAll('\\', '/');
        const extension = extname(file).toLowerCase();
        if (!/^\.(blend|glb|gltf|fbx|hdr|exr|png|jpg|jpeg|webp|ktx2|wav|ogg|mp3|flac)$/.test(extension)) continue;
        const stat = statSync(file);
        if (stat.isFile()) assets.push({ file, extension, bytes: stat.size, stem: basename(file, extension).toLowerCase() });
    }
}
assets.sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : 0);
const sources = assets.filter(a => a.extension === '.blend');
const models = assets.filter(a => a.extension === '.glb');
const groups = new Map();
for (const a of assets) {
    const key = a.file.split('/').slice(0, -1).slice(0, 3).join('/') + ' | ' + a.extension;
    const group = groups.get(key) ?? { count: 0, bytes: 0 };
    group.count++;
    group.bytes += a.bytes;
    groups.set(key, group);
}
const rows = [...groups].map(([key, g]) => '| ' + key + ' | ' + g.count + ' | ' + (g.bytes / 1048576).toFixed(2) + ' |');
const normalize = stem => stem.replace(/^\d+_/, '').replaceAll('_', '-');
const names = new Set(sources.map(s => normalize(s.stem)));
const manifests = ['manifest', 'manifest_extended'].flatMap(name =>
    JSON.parse(readFileSync('public/models/blender/' + name + '.json', 'utf8')).entries);
const exportsByPath = new Set(manifests.filter(entry => entry.status === 'OK').map(entry => 'public' + entry.url));
const unmatched = models.filter(m => !names.has(normalize(m.stem)) && !exportsByPath.has(m.file));
const report = [
    '# FreeCity asset baseline', '',
    'Run node scripts/audit-freecity.mjs to refresh this local file inventory. Sizes are on disk, not graphics memory estimates.', '',
    sources.length + ' Blender files and ' + models.length + ' GLB files were found. ' + unmatched.length + ' GLBs lack both a normalized Blender name match and an export manifest entry. Name and manifest matches alone cannot establish provenance, usage rights or whether a model has an editable source.', '',
    '| Folder | Type | Files | MiB |', '|---|---|---:|---:|', ...rows, '',
    '## Largest runtime models', '',
    ...models.sort((a,b) => b.bytes - a.bytes).slice(0, 10).map(m => '- ' + m.file + ' (' + (m.bytes / 1048576).toFixed(2) + ' MiB)'), '',
    '## Source matches to investigate', '', ...unmatched.map(m => '- ' + m.file), '',
];
writeFileSync('docs/freecity/ASSET_BASELINE.md', report.join('\n'));
console.log(report[4]);

// UE horizontal axes for this project are north (+X) and east (+Y), in cm.
// The source centerlines are 2D. Preserve grade and do not invent elevations.
const world = JSON.parse(readFileSync('docs/freecity/FREECITY_WORLD_LAYOUT.json', 'utf8'));
if (world.schema !== 'freecity-world-layout/1' || world.units !== 'metres, x east, z south, y up') throw Error('Unsupported layout');
const ids = new Set();
const points = ['Name,RoadId,PointIndex,NorthCm,EastCm,WidthCm,Grade'];
const cm = metres => Math.round(metres * 100);
for (const road of world.roads) {
    if (ids.has(road.id) || !/^[\w-]+$/.test(road.id) || road.pts.length < 2 || !(road.width > 0)) throw Error(road.id);
    ids.add(road.id);
    road.pts.forEach(([east, south], i) => {
        if (![east, south].every(Number.isFinite)) throw Error(road.id);
        points.push([road.id + '_' + i, road.id, i, cm(-south), cm(east), cm(road.width), road.grade].join(','));
    });
}
writeFileSync('docs/freecity/ROAD_POINTS_UE.csv', points.join('\n') + '\n');
console.log(ids.size, 'roads,', points.length - 1, 'points');
