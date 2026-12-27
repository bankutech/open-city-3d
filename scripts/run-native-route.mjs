import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9223;
const URL = process.argv[2] ?? 'http://localhost:3000/?autostart=1';
const OUT = join(process.cwd(), 'docs', 'assets', 'NATIVE_PLAYABLE_ROUTE_REPORT.json');

async function getWsUrl() {
    for (let i = 0; i < 40; i++) {
        try {
            const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
            const tabs = await res.json();
            const page = tabs.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
            if (page) return page.webSocketDebuggerUrl;
        } catch {}
        await delay(300);
    }
    throw new Error('Could not connect to Edge remote debugging port');
}

function createCdp(ws) {
    let nextId = 1;
    const pending = new Map();
    const consoleErrors = [];
    const failedReqs = [];

    ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(String(ev.data));
        if (msg.id && pending.has(msg.id)) {
            const { resolve, reject } = pending.get(msg.id);
            pending.delete(msg.id);
            if (msg.error) reject(new Error(msg.error.message));
            else resolve(msg.result);
        } else if (msg.method === 'Runtime.exceptionThrown') {
            consoleErrors.push(msg.params?.exceptionDetails?.text ?? 'exception');
        } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
            consoleErrors.push((msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' '));
        } else if (msg.method === 'Network.responseReceived' && msg.params?.response?.status >= 400) {
            failedReqs.push(`${msg.params.response.status} ${msg.params.response.url}`);
        }
    });

    const send = (method, params = {}) =>
        new Promise((resolve, reject) => {
            const id = nextId++;
            pending.set(id, { resolve, reject });
            ws.send(JSON.stringify({ id, method, params }));
        });

    return { send, consoleErrors, failedReqs };
}

async function holdKey(cdp, code, key, ms) {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
    await delay(ms);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
}

async function tapKey(cdp, code, key) {
    await holdKey(cdp, code, key, 100);
}

async function sampleLeg(evalExpr, ms = 3000) {
    return evalExpr(`(async () => {
        const deltas = [];
        let last = performance.now();
        await new Promise((resolve) => {
            const t0 = last;
            function step(now) {
                deltas.push(now - last);
                last = now;
                if (now - t0 >= ${ms} || deltas.length >= 240) resolve();
                else requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
        });
        const valid = deltas.slice(1).filter((d) => d > 0).sort((a, b) => a - b);
        const med = valid.length ? valid[Math.floor(valid.length / 2)] : 0;
        const p95 = valid.length ? valid[Math.min(valid.length - 1, Math.floor(valid.length * 0.95))] : 0;
        return {
            frames: valid.length,
            medianFrameMs: Number(med.toFixed(1)),
            p95FrameMs: Number(p95.toFixed(1)),
            medianFps: med > 0 ? Number((1000 / med).toFixed(1)) : 0,
            jsHeapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(1)) : null,
            renderInfo: window.__FC_RENDER_INFO__ || null,
        };
    })()`);
}

async function clickButtonByText(evalExpr, label) {
    return evalExpr(`(() => {
        const btns = [...document.querySelectorAll('button')];
        const target = btns.find((b) => (b.textContent || '').trim().toLowerCase().includes(${JSON.stringify(label.toLowerCase())}));
        if (!target) return false;
        target.click();
        return true;
    })()`);
}

async function main() {
    const proc = spawn(
        EDGE,
        [
            `--remote-debugging-port=${PORT}`,
            '--headless=new',
            '--enable-unsafe-swiftshader',
            '--ignore-gpu-blocklist',
            '--window-size=1366,768',
            '--user-data-dir=C:\\Users\\Sagni\\AppData\\Local\\Temp\\fc-edge-route',
            URL,
        ],
        { stdio: 'ignore' },
    );

    const legs = [];
    try {
        const wsUrl = await getWsUrl();
        const ws = new WebSocket(wsUrl);
        await new Promise((res, rej) => {
            ws.addEventListener('open', res, { once: true });
            ws.addEventListener('error', rej, { once: true });
        });

        const cdp = createCdp(ws);
        await cdp.send('Runtime.enable');
        await cdp.send('Network.enable');

        const evalExpr = async (expression) => {
            const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
            return r?.result?.value;
        };

        // Wait for boot & initial streaming settle
        await delay(18000);

        const gpu = await evalExpr(`(() => {
            const c = document.querySelector('canvas');
            const gl = c ? (c.getContext('webgl2') || c.getContext('webgl')) : null;
            if (!gl) return { renderer: 'missing', vendor: 'missing' };
            const ext = gl.getExtension('WEBGL_debug_renderer_info');
            return {
                renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
                vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
            };
        })()`);

        // Focus canvas
        await evalExpr(`document.querySelector('canvas')?.focus()`);
        const base = await sampleLeg(evalExpr, 3500);
        legs.push({ leg: '0_spawn_baseline', ...base });

        // Leg 1: Real keyboard walk forward (Shift + W)
        const pBeforeWalk = base.renderInfo?.playerPos ?? [0, 0, 0];
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'ShiftLeft', key: 'Shift' });
        await holdKey(cdp, 'KeyW', 'w', 2400);
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'ShiftLeft', key: 'Shift' });
        await delay(1200);
        const legWalk = await sampleLeg(evalExpr, 2500);
        const pAfterWalk = legWalk.renderInfo?.playerPos ?? [0, 0, 0];
        const walkDist = Math.hypot(pAfterWalk[0] - pBeforeWalk[0], pAfterWalk[2] - pBeforeWalk[2]);
        legs.push({ leg: '1_real_walk', movedMeters: Number(walkDist.toFixed(2)), pass: walkDist > 1.0, ...legWalk });

        // Leg 2: Open Map -> Meridian High Street -> walk
        await tapKey(cdp, 'KeyM', 'm');
        await delay(800);
        const clickedHs = await clickButtonByText(evalExpr, 'Meridian High Street');
        await delay(6500);
        const legHs1 = await sampleLeg(evalExpr, 3000);
        const pHs = legHs1.renderInfo?.playerPos ?? [0, 0, 0];
        const nearHs = Math.hypot(pHs[0] - (-120), pHs[2] - (-580)) < 25;
        await holdKey(cdp, 'KeyW', 'w', 1800);
        await delay(1000);
        const legHsWalk = await sampleLeg(evalExpr, 2000);
        legs.push({
            leg: '2_high_street_arrival_walk',
            clickedButton: clickedHs,
            nearHighStreet: nearHs,
            ...legHsWalk,
        });

        // Leg 3: Stream out to Beach (>1100m away) -> check memory -> Return #1
        await tapKey(cdp, 'KeyM', 'm');
        await delay(700);
        await clickButtonByText(evalExpr, 'Beach Slides & Sea');
        await delay(4500);
        const out1 = await sampleLeg(evalExpr, 2500);
        legs.push({ leg: '3_stream_out_1', ...out1 });

        await tapKey(cdp, 'KeyM', 'm');
        await delay(700);
        await clickButtonByText(evalExpr, 'Meridian High Street');
        await delay(5000);
        const ret1 = await sampleLeg(evalExpr, 2500);
        legs.push({ leg: '4_return_1', ...ret1 });

        // Leg 4: Stream out #2 -> Return #2 (plateau check)
        await tapKey(cdp, 'KeyM', 'm');
        await delay(700);
        await clickButtonByText(evalExpr, 'Beach Slides & Sea');
        await delay(4500);
        const out2 = await sampleLeg(evalExpr, 2500);
        legs.push({ leg: '5_stream_out_2', ...out2 });

        await tapKey(cdp, 'KeyM', 'm');
        await delay(700);
        await clickButtonByText(evalExpr, 'Meridian High Street');
        await delay(5000);
        const ret2 = await sampleLeg(evalExpr, 2500);
        legs.push({ leg: '6_return_2', ...ret2 });

        const contextPaused = await evalExpr(`document.body.innerText.includes('3D Graphics Context Paused')`);

        const plateau = {
            out1Geom: out1.renderInfo?.geometries ?? null,
            out2Geom: out2.renderInfo?.geometries ?? null,
            out1Tex: out1.renderInfo?.textures ?? null,
            out2Tex: out2.renderInfo?.textures ?? null,
            out1HeapMB: out1.jsHeapMB,
            out2HeapMB: out2.jsHeapMB,
            ret1Geom: ret1.renderInfo?.geometries ?? null,
            ret2Geom: ret2.renderInfo?.geometries ?? null,
            ret1Tex: ret1.renderInfo?.textures ?? null,
            ret2Tex: ret2.renderInfo?.textures ?? null,
        };

        const report = {
            generatedAt: new Date().toISOString(),
            url: URL,
            gpu,
            contextPaused,
            consoleErrors: cdp.consoleErrors.slice(0, 15),
            failedReqs: cdp.failedReqs.slice(0, 15),
            plateau,
            legs,
        };

        mkdirSync(join(process.cwd(), 'docs', 'assets'), { recursive: true });
        writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n', 'utf8');
        console.log(JSON.stringify(report, null, 2));
        ws.close();
    } finally {
        proc.kill();
    }
}

main().catch((e) => {
    console.error('ROUTE_ERR', e.message);
    process.exit(1);
});
