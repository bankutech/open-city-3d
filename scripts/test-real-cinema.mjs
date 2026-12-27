import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9227;
const URL = process.argv[2] ?? 'http://localhost:3000/?autostart=1';
const SHOT = join(process.cwd(), 'docs', 'assets', 'evidence_cinema.png');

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

async function tapKey(cdp, code, key, ms = 120) {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
    await delay(ms);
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
            '--user-data-dir=C:\\Users\\Sagni\\AppData\\Local\\Temp\\fc-edge-cinema',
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

        // Wait for boot
        for (let i = 0; i < 25; i++) {
            await delay(1000);
            const ok = await evalExpr(`Boolean(window.__FC_RENDER_INFO__)`);
            if (ok) break;
        }

        // Open Map, filter Landmarks, click Grand Cinema, click Fast Travel / Enter
        await tapKey(cdp, 'KeyM', 'm');
        await delay(900);
        // Type "Grand Cinema" into the Map search box to select it cleanly
        const pickedCinema = await evalExpr(`(() => {
            const inp = document.querySelector('input[type="search"], input[type="text"], input');
            if (!inp) return false;
            inp.focus();
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            setter.call(inp, 'Grand Cinema');
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            inp.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
        })()`);
        await delay(900);
        const clickedCinema = await evalExpr(`(() => {
            const btns = [...document.querySelectorAll('button, [role="option"]')];
            const gc = btns.find((b) => /grand cinema/i.test(b.textContent || ''));
            if (!gc) return false;
            gc.click();
            return true;
        })()`);
        await delay(900);
        const warped = await evalExpr(`(() => {
            const btns = [...document.querySelectorAll('button')];
            const go = btns.find((b) => /fast travel/i.test(b.textContent || ''));
            if (go) { go.click(); return go.textContent.trim(); }
            return null;
        })()`);
        await delay(3000);

        // Press E to enter Grand Cinema (and walk slightly forward if prompt not yet hit)
        let entered = false;
        let interiorId = null;
        for (let attempt = 0; attempt < 5; attempt++) {
            await tapKey(cdp, 'KeyE', 'e');
            await delay(1200);
            const info = await evalExpr(`window.__FC_RENDER_INFO__ || null`);
            if (info?.activeInteriorId) {
                entered = true;
                interiorId = info.activeInteriorId;
                break;
            }
            await tapKey(cdp, 'KeyW', 'w', 700);
            await delay(500);
        }

        // Walk up the auditorium aisle & capture screenshot
        if (entered) {
            await tapKey(cdp, 'KeyW', 'w', 1800);
            await delay(900);
        }
        const insideInfo = await evalExpr(`window.__FC_RENDER_INFO__ || null`);
        const shotData = await cdp.send('Page.captureScreenshot', { format: 'png' });
        mkdirSync(join(process.cwd(), 'docs', 'assets'), { recursive: true });
        writeFileSync(SHOT, Buffer.from(shotData.data, 'base64'));

        // Exit via real button or Escape/E
        let exited = false;
        if (entered) {
            await evalExpr(`(() => {
                const btns = [...document.querySelectorAll('button')];
                const ex = btns.find((b) => /exit|leave/i.test(b.textContent || ''));
                ex?.click();
            })()`);
            await delay(1200);
            const afterExit = await evalExpr(`window.__FC_RENDER_INFO__ || null`);
            exited = afterExit?.activeInteriorId === null;
        }

        console.log(JSON.stringify({
            pickedCinema,
            clickedCinema,
            warped,
            entered,
            interiorId,
            insideInfo,
            exited,
            screenshot: SHOT,
            consoleErrors: cdp.consoleErrors,
        }, null, 2));
        ws.close();
    } finally {
        proc.kill();
    }
}

main().catch((e) => {
    console.error('CINEMA_ERR', e.message);
    process.exit(1);
});
