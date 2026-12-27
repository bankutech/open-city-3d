import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const MANIFEST_PATH = join(ROOT, 'public', 'models', 'blender', 'manifest.json');
const CSV_PATH = join(ROOT, 'blender-assets', 'realism-expansion', 'runtime_asset_mapping.csv');
const OUT_PATH = join(ROOT, 'src', 'world', 'blenderFitOverrides.json');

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

const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
const rawCsv = readFileSync(CSV_PATH, 'utf8').trim().split(/\r?\n/);
const header = parseCsvLine(rawCsv[0]);
const csvById = new Map();
for (const line of rawCsv.slice(1).filter(Boolean)) {
    const cols = parseCsvLine(line);
    const row = {};
    header.forEach((h, i) => (row[h] = cols[i] ?? ''));
    csvById.set(row.runtime_id, row);
}

const overrides = {};
let adjustedCount = 0;

for (const entry of manifest.entries) {
    if (entry.kind !== 'location' || entry.status !== 'OK' || !entry.dims) continue;
    const row = csvById.get(entry.id);
    if (!row) continue;

    // Parse "W x H x D" runtime lot dimensions
    const gameDims = row.game_dimensions_XYZ.split('x').map((s) => Number.parseFloat(s.trim()));
    if (gameDims.length !== 3 || gameDims.some((n) => !Number.isFinite(n) || n <= 0)) continue;

    const [gw, gh, gd] = gameDims;
    const [bx, by, bz] = entry.dims;
    if (bx <= 0.1 || by <= 0.1 || bz <= 0.1) continue;

    // Determine if rotating 90° improves horizontal lot aspect fit
    const err0 = Math.abs(Math.log((gw / gd) / (bx / bz)));
    const err90 = Math.abs(Math.log((gw / gd) / (bz / bx)));
    const rotOffset = err90 + 0.12 < err0 ? Math.PI / 2 : 0;

    const effX = rotOffset === 0 ? bx : bz;
    const effZ = rotOffset === 0 ? bz : bx;

    // Deterministic bounded anisotropic fit: eliminates oversized overhang and
    // extreme aspect mismatch while keeping architectural proportions realistic
    const clampScale = (v, min, max) => Number(Math.max(min, Math.min(max, v)).toFixed(4));
    let rawSx = Math.max(0.35, Math.min(2.2, (gw * 0.94) / effX));
    let rawSz = Math.max(0.35, Math.min(2.2, (gd * 0.94) / effZ));
    // Cap horizontal aspect stretch to <= 2.0x so doors/windows never distort
    if (rawSx / rawSz > 2.0) rawSx = rawSz * 2.0;
    if (rawSz / rawSx > 2.0) rawSz = rawSx * 2.0;
    const sx = clampScale(rawSx, 0.35, 2.2);
    const sz = clampScale(rawSz, 0.35, 2.2);
    // Keep vertical scale anchored near horizontal average to avoid pancake/needle distortion
    const horizAvg = (sx + sz) * 0.5;
    const rawSy = gh / by;
    const sy = clampScale(
        Math.max(horizAvg * 0.55, Math.min(horizAvg * 1.45, rawSy)),
        0.35,
        2.4,
    );

    const ratio = Number.parseFloat(row.axis_ratio);
    const highRatio = Number.isFinite(ratio) && ratio > 1.5;
    if (highRatio || rotOffset !== 0) adjustedCount++;

    overrides[entry.id] = {
        sx,
        sy,
        sz,
        rotOffset: Number(rotOffset.toFixed(4)),
        highRatio,
    };
}

mkdirSync(join(ROOT, 'src', 'world'), { recursive: true });
writeFileSync(OUT_PATH, JSON.stringify(overrides, null, 2) + '\n', 'utf8');
console.log(`Generated fit overrides: total=${Object.keys(overrides).length} adjustedOrHighRatio=${adjustedCount} -> ${OUT_PATH}`);
