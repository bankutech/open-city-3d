import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9225;
const URL = process.argv[2] ?? 'http://localhost:3000/?autostart=1';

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
    throw new Error('Could not connect to Edge CDP port');
}

function createCdp(ws) {
    let nextId = 1;
    const pending = new Map();
    const consoleErrors = [];
    ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(String(ev.data));
        if (msg.id && pending.has(msg.id)) {
            const { resolve, reject } = pending.get(msg.id);
            pending.delete(msg.id);
            if (msg.error) reject(new Error(msg.error.message));
            else resolve(msg.result);
        } else if (msg.method === 'Runtime.exceptionThrown') {
            consoleErrors.push(msg.params?.exceptionDetails?.text ?? 'exception');
        }
    });
    return {
        send: (method, params = {}) =>
            new Promise((resolve, reject) => {
                const id = nextId++;
                pending.set(id, { resolve, reject });
                ws.send(JSON.stringify({ id, method, params }));
            }),
        consoleErrors,
    };
}

async function main() {
    const proc = spawn(
        EDGE,
        [
            `--remote-debugging-port=${PORT}`,
            '--headless=new',
            '--ignore-gpu-blocklist',
            '--window-size=1366,768',
            '--user-data-dir=C:\\Users\\Sagni\\AppData\\Local\\Temp\\fc-edge-ctx-test',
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

        await delay(14000);

        const evalExpr = async (expression) => {
            const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
            return r?.result?.value;
        };

        const before = await evalExpr(`(() => ({
            paused: document.body.innerText.includes('3D GRAPHICS CONTEXT PAUSED') || document.body.innerText.includes('3D Graphics Context Paused'),
            info: window.__FC_RENDER_INFO__ || null,
        }))()`);

        // Dispatch REAL WEBGL_lose_context -> loseContext()
        const lostResult = await evalExpr(`(async () => {
            const c = document.querySelector('canvas');
            const gl = c ? (c.getContext('webgl2') || c.getContext('webgl')) : null;
            if (!gl) return { ok: false, reason: 'no gl context' };
            const ext = gl.getExtension('WEBGL_lose_context');
            if (!ext) return { ok: false, reason: 'no WEBGL_lose_context ext' };
            window.__FC_LOSE_EXT__ = ext;
            ext.loseContext();
            await new Promise((r) => setTimeout(r, 1200));
            return {
                ok: true,
                isContextLost: gl.isContextLost(),
                overlayVisible: Boolean(document.getElementById('gl-lost-title')),
                storeFlag: window.__FC_RENDER_INFO__?.webglContextLost ?? null,
            };
        })()`);

        // Restore via REAL restoreContext()
        const restoreResult = await evalExpr(`(async () => {
            const ext = window.__FC_LOSE_EXT__;
            if (!ext) return { ok: false, reason: 'missing ext' };
            ext.restoreContext();
            await new Promise((r) => setTimeout(r, 2500));
            const c = document.querySelector('canvas');
            const gl = c ? (c.getContext('webgl2') || c.getContext('webgl')) : null;
            return {
                ok: true,
                isContextLost: gl ? gl.isContextLost() : null,
                overlayVisible: Boolean(document.getElementById('gl-lost-title')),
                info: window.__FC_RENDER_INFO__ || null,
            };
        })()`);

        const framesAfter = await evalExpr(`(async () => {
            let count = 0;
            const t0 = performance.now();
            await new Promise((resolve) => {
                function step(now) {
                    count++;
                    if (now - t0 >= 2500 || count >= 120) resolve();
                    else requestAnimationFrame(step);
                }
                requestAnimationFrame(step);
            });
            return count;
        })()`);

        console.log(JSON.stringify({
            before,
            lostResult,
            restoreResult,
            framesRenderedAfterRestore: framesAfter,
            posPreserved: JSON.stringify(before?.info?.playerPos) === JSON.stringify(restoreResult?.info?.playerPos),
            consoleErrors: cdp.consoleErrors,
        }, null, 2));
        ws.close();
    } finally {
        proc.kill();
    }
}

main().catch((e) => {
    console.error('CTX_TEST_ERR', e.message);
    process.exit(1);
});
