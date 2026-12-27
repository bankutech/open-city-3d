import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9222;
const URL = process.argv[2] ?? 'http://localhost:3000/?autostart=1';

async function getWsUrl() {
    for (let i = 0; i < 30; i++) {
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

async function main() {
    const proc = spawn(
        EDGE,
        [
            `--remote-debugging-port=${PORT}`,
            '--headless=new',
            '--enable-unsafe-swiftshader',
            '--ignore-gpu-blocklist',
            '--window-size=1366,768',
            '--user-data-dir=C:\\Users\\Sagni\\AppData\\Local\\Temp\\fc-edge-prof',
            URL,
        ],
        { stdio: 'ignore' },
    );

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

        // Wait for 3D scene & initial GLBs to settle (warm-up)
        await delay(18000);

        const evalExpr = async (expression) => {
            const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
            return r?.result?.value;
        };

        const report = await evalExpr(`(async () => {
            const canvas = document.querySelector('canvas');
            let renderer = 'unknown', vendor = 'unknown';
            if (canvas) {
                const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
                if (gl) {
                    const ext = gl.getExtension('WEBGL_debug_renderer_info');
                    renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
                    vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
                }
            }
            const contextPaused = document.body.innerText.includes('3D Graphics Context Paused');
            const deltas = [];
            let last = performance.now();
            await new Promise((resolve) => {
                const t0 = last;
                function step(now) {
                    deltas.push(now - last);
                    last = now;
                    if (now - t0 >= 8000 || deltas.length >= 480) resolve();
                    else requestAnimationFrame(step);
                }
                requestAnimationFrame(step);
            });
            const valid = deltas.slice(2).filter((d) => d > 0).sort((a, b) => a - b);
            const med = valid.length ? valid[Math.floor(valid.length / 2)] : 0;
            const p95 = valid.length ? valid[Math.min(valid.length - 1, Math.floor(valid.length * 0.95))] : 0;
            return {
                renderer,
                vendor,
                contextPaused,
                renderInfo: window.__FC_RENDER_INFO__ || null,
                frames: valid.length,
                medianFrameMs: Number(med.toFixed(1)),
                p95FrameMs: Number(p95.toFixed(1)),
                medianFps: med > 0 ? Number((1000 / med).toFixed(1)) : 0,
                jsHeapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(1)) : null,
            };
        })()`);

        console.log(JSON.stringify({
            url: URL,
            ...report,
            consoleErrors: cdp.consoleErrors.slice(0, 10),
            failedReqs: cdp.failedReqs.slice(0, 10),
        }, null, 2));
        ws.close();
    } finally {
        proc.kill();
    }
}

main().catch((e) => {
    console.error('PROFILE_ERR', e.message);
    process.exit(1);
});
