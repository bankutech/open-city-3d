import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9228;
const URL = process.argv[2] ?? 'http://localhost:3000/?autostart=1';
const OUT = join(process.cwd(), 'docs', 'assets', 'FIVE_CYCLE_BUDGET_REPORT.json');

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

async function tapKey(cdp, code, key) {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
    await delay(100);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
}

async function clickByText(evalExpr, label) {
    return evalExpr(`(() => {
        const b = [...document.querySelectorAll('button')].find((el) => (el.textContent || '').toLowerCase().includes(${JSON.stringify(label.toLowerCase())}));
        if (!b) return false;
        b.click();
        return true;
    })()`);
}

async function main() {
    const proc = spawn(
        EDGE,
        [
            `--remote-debugging-port=${PORT}`,
            '--headless=new',
            '--ignore-gpu-blocklist',
            '--window-size=1366,768',
            '--user-data-dir=C:\\Users\\Sagni\\AppData\\Local\\Temp\\fc-edge-5cycle',
            URL,
        ],
        { stdio: 'ignore' },
    );

    const cycles = [];
    try {
        const wsUrl = await getWsUrl();
        const ws = new WebSocket(wsUrl);
        await new Promise((res, rej) => {
            ws.addEventListener('open', res, { once: true });
            ws.addEventListener('error', rej, { once: true });
        });
        const cdp = createCdp(ws);
        await cdp.send('Runtime.enable');

        const evalExpr = async (expression) => {
            const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
            return r?.result?.value;
        };

        await delay(14000);

        for (let c = 1; c <= 5; c++) {
            await tapKey(cdp, 'KeyM', 'm');
            await delay(700);
            await clickByText(evalExpr, 'Meridian High Street');
            await delay(3800);
            const inHs = await evalExpr(`(() => ({
                heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(1)) : null,
                info: window.__FC_RENDER_INFO__ || null,
            }))()`);

            await tapKey(cdp, 'KeyM', 'm');
            await delay(700);
            await clickByText(evalExpr, 'Beach Slides & Sea');
            await delay(3200);
            const outBeach = await evalExpr(`(() => ({
                heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(1)) : null,
                info: window.__FC_RENDER_INFO__ || null,
            }))()`);

            cycles.push({
                cycle: c,
                hsGeom: inHs?.info?.geometries ?? null,
                hsTex: inHs?.info?.textures ?? null,
                hsCalls: inHs?.info?.calls ?? null,
                hsHeapMB: inHs?.heapMB ?? null,
                beachGeom: outBeach?.info?.geometries ?? null,
                beachTex: outBeach?.info?.textures ?? null,
                beachCalls: outBeach?.info?.calls ?? null,
                beachHeapMB: outBeach?.heapMB ?? null,
            });
        }

        const contextPaused = await evalExpr(`document.body.innerText.includes('3D Graphics Context Paused')`);
        const report = { generatedAt: new Date().toISOString(), contextPaused, consoleErrors: cdp.consoleErrors, cycles };
        mkdirSync(join(process.cwd(), 'docs', 'assets'), { recursive: true });
        writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n', 'utf8');
        console.log(JSON.stringify(report, null, 2));
        ws.close();
    } finally {
        proc.kill();
    }
}

main().catch((e) => {
    console.error('5CYCLE_ERR', e.message);
    process.exit(1);
});
