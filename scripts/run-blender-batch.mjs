import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const ROOT = process.cwd();
const BLENDER = 'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe';
const CSV_PATH = join(ROOT, 'blender-assets', 'realism-expansion', 'runtime_asset_mapping.csv');
const OUT_ROOT = join(ROOT, 'public', 'models', 'blender');
const MANIFEST_PATH = join(OUT_ROOT, 'manifest.json');
const SCRIPT = join(ROOT, 'scripts', 'export-blender-library.py');

const args = process.argv.slice(2);
function getArg(name, fallback) {
    const idx = args.indexOf(name);
    return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
}
const concurrency = Math.max(1, Math.min(6, Number(getArg('--concurrency', '4'))));
const limit = Number(getArg('--limit', '0')); // 0 = all
const skipExisting = !args.includes('--force');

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

function buildJobs() {
    const jobs = [];
    // 1. All 300 mapped locations
    const raw = readFileSync(CSV_PATH, 'utf8').trim().split(/\r?\n/);
    const header = parseCsvLine(raw[0]);
    for (const line of raw.slice(1).filter(Boolean)) {
        const cols = parseCsvLine(line);
        const row = {};
        header.forEach((h, i) => (row[h] = cols[i] ?? ''));
        const blendAbs = join(ROOT, 'blender-assets', row.blend_path);
        const outGlb = join(OUT_ROOT, 'locations', `${row.runtime_id}.glb`);
        jobs.push({
            id: row.runtime_id,
            name: row.name,
            kind: 'location',
            source: row.source,
            blendAbs,
            outGlb,
            url: `/models/blender/locations/${row.runtime_id}.glb`,
        });
    }
    // 2. All 11 standalone hero interiors
    const interiorsDir = join(ROOT, 'blender-assets', 'interiors');
    const interiorFiles = [
        '001_developer_dream_house_interior.blend',
        '002_youtube_studio_interior.blend',
        '003_ai_research_center_interior.blend',
        '004_project_lab_interior.blend',
        '005_tech_innovation_campus_interior.blend',
        '006_gaming_center_interior.blend',
        '007_grand_cinema_HERO_auditorium.blend',
        '008_social_media_hub_interior.blend',
        '009_audio_soundstage_interior.blend',
        '010_open_university_interior.blend',
        '011_harbor_commerce_center_interior.blend',
    ];
    for (const f of interiorFiles) {
        const slug = f.replace(/\.blend$/, '');
        jobs.push({
            id: slug,
            name: slug,
            kind: 'interior',
            source: 'hero-interior',
            blendAbs: join(interiorsDir, f),
            outGlb: join(OUT_ROOT, 'interiors', `${slug}.glb`),
            url: `/models/blender/interiors/${slug}.glb`,
        });
    }
    // 3. All 6 environment kits
    const kitFiles = [
        '355_detailed_four_way_road_junction.blend',
        '356_organic_leaf_canopy_tree_variants.blend',
        '357_street_storefront_and_shopfront_modules.blend',
        '358_multi_floor_stair_and_elevator_core.blend',
        '359_utility_cabinets_street_lamps_and_drainage.blend',
        '360_furnished_retail_and_office_prop_kit.blend',
    ];
    for (const f of kitFiles) {
        const slug = f.replace(/\.blend$/, '');
        jobs.push({
            id: slug,
            name: slug,
            kind: 'kit',
            source: 'env-kit',
            blendAbs: join(ROOT, 'blender-assets', 'realism-expansion', 'models', f),
            outGlb: join(OUT_ROOT, 'kits', `${slug}.glb`),
            url: `/models/blender/kits/${slug}.glb`,
        });
    }
    return jobs;
}

function runOne(job) {
    return new Promise((resolve) => {
        if (!existsSync(job.blendAbs)) {
            resolve({ id: job.id, kind: job.kind, status: 'MISSING_BLEND', url: job.url });
            return;
        }
        const proc = spawn(
            BLENDER,
            ['--background', '--python-exit-code', '1', job.blendAbs, '--python', SCRIPT, '--', job.outGlb, job.id, job.kind],
            { stdio: ['ignore', 'pipe', 'pipe'] },
        );
        let stdout = '';
        proc.stdout.on('data', (d) => (stdout += d.toString()));
        proc.on('close', (code) => {
            const match = stdout.match(/META_JSON=(\{[^\r\n]+\})/);
            if (code === 0 && match) {
                try {
                    const meta = JSON.parse(match[1]);
                    resolve({ ...meta, name: job.name, source: job.source, url: job.url });
                    return;
                } catch {
                    // fall through
                }
            }
            resolve({ id: job.id, name: job.name, kind: job.kind, source: job.source, url: job.url, status: `FAIL_CODE_${code}` });
        });
        proc.on('error', () => {
            resolve({ id: job.id, name: job.name, kind: job.kind, source: job.source, url: job.url, status: 'SPAWN_ERR' });
        });
    });
}

async function main() {
    mkdirSync(join(OUT_ROOT, 'locations'), { recursive: true });
    mkdirSync(join(OUT_ROOT, 'interiors'), { recursive: true });
    mkdirSync(join(OUT_ROOT, 'kits'), { recursive: true });

    let existing = {};
    if (existsSync(MANIFEST_PATH)) {
        try {
            const prev = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
            for (const item of prev.entries ?? []) {
                existing[item.id] = item;
            }
        } catch {
            existing = {};
        }
    }

    const allJobs = buildJobs();
    const pending = allJobs.filter((j) => {
        if (skipExisting && existsSync(j.outGlb) && existing[j.id]?.status === 'OK') return false;
        return true;
    });
    const toRun = limit > 0 ? pending.slice(0, limit) : pending;
    console.log(`TOTAL_JOBS=${allJobs.length} SKIPPED_EXISTING=${allJobs.length - pending.length} TO_RUN=${toRun.length} CONCURRENCY=${concurrency}`);

    let done = 0;
    let ok = 0;
    let fail = 0;
    const queue = [...toRun];

    async function worker() {
        while (queue.length > 0) {
            const job = queue.shift();
            if (!job) break;
            const res = await runOne(job);
            existing[job.id] = res;
            done++;
            if (res.status === 'OK') ok++;
            else fail++;
            if (done % 15 === 0 || done === toRun.length) {
                console.log(`PROGRESS ${done}/${toRun.length} OK=${ok} FAIL=${fail} last=${job.id}(${res.status})`);
                const entries = Object.values(existing);
                writeFileSync(
                    MANIFEST_PATH,
                    JSON.stringify(
                        {
                            generatedAt: new Date().toISOString(),
                            totalRegistered: allJobs.length,
                            okCount: entries.filter((e) => e.status === 'OK').length,
                            failCount: entries.filter((e) => e.status !== 'OK').length,
                            entries,
                        },
                        null,
                        2,
                    ) + '\n',
                );
            }
        }
    }

    const t0 = Date.now();
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    const entries = Object.values(existing);
    const totalKB = entries.reduce((sum, e) => sum + (e.sizeKB || 0), 0);
    writeFileSync(
        MANIFEST_PATH,
        JSON.stringify(
            {
                generatedAt: new Date().toISOString(),
                totalRegistered: allJobs.length,
                okCount: entries.filter((e) => e.status === 'OK').length,
                failCount: entries.filter((e) => e.status !== 'OK').length,
                totalSizeMB: Number((totalKB / 1024).toFixed(1)),
                entries,
            },
            null,
            2,
        ) + '\n',
    );
    console.log(`DONE elapsed_s=${((Date.now() - t0) / 1000).toFixed(1)} total_ok=${entries.filter((e) => e.status === 'OK').length} total_fail=${entries.filter((e) => e.status !== 'OK').length} total_mb=${(totalKB / 1024).toFixed(1)}`);
}

void main();
