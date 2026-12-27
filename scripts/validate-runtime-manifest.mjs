import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const CSV_PATH = join(ROOT, 'blender-assets', 'realism-expansion', 'runtime_asset_mapping.csv');
const OUT_PATH = join(ROOT, 'docs', 'assets', 'BLENDER_RUNTIME_MANIFEST_CHECK.json');

function parseCsvLine(line) {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
                cur += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === ',' && !inQuotes) {
            out.push(cur);
            cur = '';
        } else {
            cur += ch;
        }
    }
    out.push(cur);
    return out;
}

const raw = readFileSync(CSV_PATH, 'utf8').trim().split(/\r?\n/);
const header = parseCsvLine(raw[0]);
const rows = raw.slice(1).filter(Boolean).map((line) => {
    const cols = parseCsvLine(line);
    const obj = {};
    header.forEach((h, idx) => {
        obj[h] = cols[idx] ?? '';
    });
    return obj;
});

const seenIds = new Set();
const duplicateIds = [];
const missingBlendFiles = [];
const missingInteriorFiles = [];
const highRatioEntries = [];
const bySource = {};

for (const row of rows) {
    const id = row.runtime_id;
    if (seenIds.has(id)) duplicateIds.push(id);
    seenIds.add(id);

    bySource[row.source] = (bySource[row.source] ?? 0) + 1;

    const blendAbs = join(ROOT, 'blender-assets', row.blend_path);
    if (!existsSync(blendAbs)) {
        missingBlendFiles.push({ id, blend_path: row.blend_path });
    }

    if (row.interior && row.interior.endsWith('.blend')) {
        const intAbs = join(ROOT, 'blender-assets', row.interior);
        if (!existsSync(intAbs)) {
            missingInteriorFiles.push({ id, interior: row.interior });
        }
    }

    const ratio = Number.parseFloat(row.axis_ratio);
    if (Number.isFinite(ratio) && ratio > 1.5) {
        highRatioEntries.push({
            id,
            name: row.name,
            axis_ratio: ratio,
            game_dimensions_XYZ: row.game_dimensions_XYZ,
            catalog_blender_dimensions_XYZ: row.catalog_blender_dimensions_XYZ,
        });
    }
}

highRatioEntries.sort((a, b) => b.axis_ratio - a.axis_ratio);

const report = {
    generatedAt: new Date().toISOString(),
    sourceCsv: 'blender-assets/realism-expansion/runtime_asset_mapping.csv',
    totalRows: rows.length,
    uniqueRuntimeIds: seenIds.size,
    duplicateIds,
    bySource,
    missingBlendFiles,
    missingInteriorFiles,
    axisRatioOver1_5Count: highRatioEntries.length,
    topAxisMismatches: highRatioEntries.slice(0, 15),
    valid: duplicateIds.length === 0 && missingBlendFiles.length === 0 && missingInteriorFiles.length === 0,
};

mkdirSync(join(ROOT, 'docs', 'assets'), { recursive: true });
writeFileSync(OUT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log(`Manifest rows=${report.totalRows} unique=${report.uniqueRuntimeIds} dups=${duplicateIds.length} missingBlend=${missingBlendFiles.length} missingInterior=${missingInteriorFiles.length} ratio>1.5=${highRatioEntries.length} valid=${report.valid}`);
console.log(`Report written to ${OUT_PATH}`);
if (!report.valid) process.exit(1);
