import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const BLENDER = 'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe';
const SCRIPT = join(ROOT, 'scripts', 'export-targeted-blender.py');
const OUT_BLENDER = join(ROOT, 'public', 'models', 'blender');
const OUT_SHOWCASE = join(ROOT, 'public', 'models', 'showcase');
const MANIFEST_PATH = join(OUT_BLENDER, 'manifest_extended.json');

const concurrency = 6;

function buildJobs() {
    const jobs = [];

    // 1. Original catalog IDs 281-334
    const cat = JSON.parse(readFileSync(join(ROOT, 'blender-assets', 'asset_catalog.json'), 'utf8'));
    for (const entry of cat.entries) {
        if (entry.id < 281 || entry.id > 334) continue;
        const slug = entry.blend_file.replace(/^models\//, '').replace(/\.blend$/, '');
        const maxTex = entry.id >= 288 && entry.id <= 314 ? 512 : 256;
        jobs.push({
            id: `cat-${entry.id}`,
            name: entry.name,
            category: entry.category,
            kind: 'catalog',
            blendAbs: join(ROOT, 'blender-assets', entry.blend_file),
            outGlb: join(OUT_BLENDER, 'catalog', `${slug}.glb`),
            url: `/models/blender/catalog/${slug}.glb`,
            mode: 'all',
            maxTex,
        });
    }

    // 2. 17 furnished ground-floor collections inside expansion blends
    const exp = JSON.parse(readFileSync(join(ROOT, 'blender-assets', 'realism-expansion', 'expansion_catalog.json'), 'utf8'));
    for (const entry of exp) {
        const gfCol = (entry.asset_collections || []).find((c) => c.toLowerCase().includes('ground floor'));
        if (!gfCol) continue;
        jobs.push({
            id: `gf-${entry.runtime_id}`,
            runtimeId: entry.runtime_id,
            name: `${entry.name} (Ground Floor)`,
            category: 'Ground Floor Furnishing',
            kind: 'ground-floor',
            blendAbs: join(ROOT, 'blender-assets', entry.blend_file),
            outGlb: join(OUT_BLENDER, 'ground-floors', `${entry.runtime_id}.glb`),
            url: `/models/blender/ground-floors/${entry.runtime_id}.glb`,
            mode: `collection:${gfCol}`,
            maxTex: 512,
        });
    }

    // 3. Meridian Boulevard street/sidewalk/landscaping district layer
    jobs.push({
        id: 'district-meridian-boulevard-street',
        name: 'Meridian Boulevard Street & Landscaping',
        category: 'District Showcase',
        kind: 'district',
        blendAbs: join(ROOT, 'blender-assets', 'environment', 'FreeCity_Meridian_Boulevard.blend'),
        outGlb: join(OUT_BLENDER, 'districts', 'meridian_boulevard_street.glb'),
        url: '/models/blender/districts/meridian_boulevard_street.glb',
        mode: 'collection:FC | road, sidewalk and landscaping',
        maxTex: 512,
    });

    // 4. Segmented Meridian High Street storefront interiors (avoids Blender resize crash by using maxTex=0)
    const hsBlend = join(ROOT, 'blender-assets', 'photoreal-showcase', 'FreeCity_Meridian_HighStreet_PHOTOREAL.blend');
    for (const sub of ['shells', 'furniture', 'stock']) {
        jobs.push({
            id: `showcase-storefronts-${sub}`,
            name: `Meridian High Street Storefronts (${sub})`,
            category: 'Photoreal Showcase',
            kind: 'showcase',
            blendAbs: hsBlend,
            outGlb: join(OUT_SHOWCASE, `storefronts_${sub}.glb`),
            url: `/models/showcase/storefronts_${sub}.glb`,
            mode: `sf:${sub}`,
            maxTex: 0,
        });
    }

    return jobs;
}

function runOne(job) {
    return new Promise((resolve) => {
        if (!existsSync(job.blendAbs)) {
            resolve({ ...job, status: 'MISSING_BLEND' });
            return;
        }
        const proc = spawn(
            BLENDER,
            ['--background', '--python-exit-code', '1', job.blendAbs, '--python', SCRIPT, '--', job.outGlb, job.id, job.mode, String(job.maxTex)],
            { stdio: ['ignore', 'pipe', 'pipe'] },
        );
        let stdout = '';
        proc.stdout.on('data', (d) => (stdout += d.toString()));
        proc.on('close', (code) => {
            const match = stdout.match(/META_JSON=(\{[^\r\n]+\})/);
            if (code === 0 && match) {
                try {
                    const meta = JSON.parse(match[1]);
                    resolve({
                        id: job.id,
                        runtimeId: job.runtimeId,
                        name: job.name,
                        category: job.category,
                        kind: job.kind,
                        url: job.url,
                        ...meta,
                    });
                    return;
                } catch {
                    // fall through
                }
            }
            resolve({ id: job.id, name: job.name, kind: job.kind, url: job.url, status: `FAIL_CODE_${code}` });
        });
        proc.on('error', () => {
            resolve({ id: job.id, name: job.name, kind: job.kind, url: job.url, status: 'SPAWN_ERR' });
        });
    });
}

async function main() {
    mkdirSync(join(OUT_BLENDER, 'catalog'), { recursive: true });
    mkdirSync(join(OUT_BLENDER, 'ground-floors'), { recursive: true });
    mkdirSync(join(OUT_BLENDER, 'districts'), { recursive: true });
    mkdirSync(OUT_SHOWCASE, { recursive: true });

    const jobs = buildJobs();
    console.log(`TOTAL_EXTENDED_JOBS=${jobs.length} CONCURRENCY=${concurrency}`);
    const queue = [...jobs];
    const results = [];
    let ok = 0;
    let fail = 0;

    async function worker() {
        while (queue.length > 0) {
            const job = queue.shift();
            if (!job) break;
            const res = await runOne(job);
            results.push(res);
            if (res.status === 'OK') ok++;
            else fail++;
            if (results.length % 10 === 0 || results.length === jobs.length) {
                console.log(`PROGRESS ${results.length}/${jobs.length} OK=${ok} FAIL=${fail} last=${job.id}(${res.status})`);
            }
        }
    }

    const t0 = Date.now();
    await Promise.all(Array.from({ length: concurrency }, () => worker()));

    const totalKB = results.reduce((s, r) => s + (r.sizeKB || 0), 0);
    writeFileSync(
        MANIFEST_PATH,
        JSON.stringify(
            {
                generatedAt: new Date().toISOString(),
                totalJobs: jobs.length,
                okCount: ok,
                failCount: fail,
                totalSizeMB: Number((totalKB / 1024).toFixed(1)),
                entries: results.sort((a, b) => a.id.localeCompare(b.id)),
            },
            null,
            2,
        ) + '\n',
    );
    console.log(`DONE elapsed_s=${((Date.now() - t0) / 1000).toFixed(1)} ok=${ok} fail=${fail} total_mb=${(totalKB / 1024).toFixed(1)}`);
}

void main();
