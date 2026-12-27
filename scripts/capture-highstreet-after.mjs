import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9229;
const URL = process.argv[2] ?? 'http://localhost:3000/?autostart=1';
const SHOT = join(process.cwd(), 'docs', 'assets', 'evidence_highstreet_after.png');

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
    ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(String(ev.data));
        if (msg.id && pending.has(msg.id)) {
            const { resolve, reject } = pending.get(msg.id);
            pending.delete(msg.id);
            if (msg.error) reject(new Error(msg.error.message));
            else resolve(msg.result);
        }
    });
    return {
        send: (method, params = {}) =>
            new Promise((resolve, reject) => {
                const id = nextId++;
                pending.set(id, { resolve, reject });
                ws.send(JSON.stringify({ id, method, params }));
            }),
    };
}

async function tapKey(cdp, code, key) {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
    await delay(100);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
}

async function main() {
    const proc = spawn(
        EDGE,
        [
            `--remote-debugging-port=${PORT}`,
            '--headless=new',
            '--ignore-gpu-blocklist',
            '--window-size=1366,768',
            '--user-data-dir=C:\\Users\\Sagni\\AppData\\Local\\Temp\\fc-edge-hs-after',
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
        await cdp.send('Page.enable');

        const evalExpr = async (expression) => {
            const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
            return r?.result?.value;
        };

        for (let i = 0; i < 25; i++) {
            await delay(1000);
            if (await evalExpr(`Boolean(window.__FC_RENDER_INFO__)`)) break;
        }
        // Dismiss Quick Guide if shown
        await evalExpr(`(() => { const b = [...document.querySelectorAll('button')].find(x => /got it/i.test(x.textContent||'')); b?.click(); })()`);
        await delay(400);

        await tapKey(cdp, 'KeyM', 'm');
        for (let i = 0; i < 15; i++) {
            await delay(800);
            const clicked = await evalExpr(`(() => { const b = [...document.querySelectorAll('button')].find(x => /meridian high street/i.test(x.textContent||'')); if (!b) return false; b.click(); return true; })()`);
            if (clicked) break;
        }
        await delay(7500);

        const info = await evalExpr(`window.__FC_RENDER_INFO__ || null`);
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
        mkdirSync(join(process.cwd(), 'docs', 'assets'), { recursive: true });
        writeFileSync(SHOT, Buffer.from(shot.data, 'base64'));
        console.log(JSON.stringify({ screenshot: SHOT, info }, null, 2));
        ws.close();
    } finally {
        proc.kill();
    }
}

main().catch((e) => {
    console.error('HS_SHOT_ERR', e.message);
    process.exit(1);
});
