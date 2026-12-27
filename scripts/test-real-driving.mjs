import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9226;
const URL = process.argv[2] ?? 'http://localhost:3000/?autostart=1';
const SHOT = join(process.cwd(), 'docs', 'assets', 'evidence_driving.png');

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

async function holdKey(cdp, code, key, ms) {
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
            '--user-data-dir=C:\\Users\\Sagni\\AppData\\Local\\Temp\\fc-edge-drive',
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

        // Wait for telemetry & spawn settle
        let startInfo = null;
        for (let i = 0; i < 30; i++) {
            await delay(1000);
            startInfo = await evalExpr(`window.__FC_RENDER_INFO__ || null`);
            if (startInfo?.nearestVehicle) break;
        }
        await evalExpr(`document.querySelector('canvas')?.focus()`);

        // Physically walk toward the nearest parked vehicle using real W/A/D keys
        let entered = false;
        let activeVehId = null;
        for (let step = 0; step < 12; step++) {
            const cur = await evalExpr(`window.__FC_RENDER_INFO__ || null`);
            if (!cur?.nearestVehicle) break;
            if (cur.activeVehicleId) {
                entered = true;
                activeVehId = cur.activeVehicleId;
                break;
            }
            const dx = cur.nearestVehicle.pos[0] - cur.playerPos[0];
            const dz = cur.nearestVehicle.pos[2] - cur.playerPos[2];
            const dist = Math.hypot(dx, dz);
            if (dist < 6.0) {
                await holdKey(cdp, 'KeyF', 'f', 120);
                await delay(1100);
                const afterF = await evalExpr(`window.__FC_RENDER_INFO__ || null`);
                if (afterF?.activeVehicleId) {
                    entered = true;
                    activeVehId = afterF.activeVehicleId;
                    break;
                }
            }
            // Camera initially faces north (-Z), right is +X
            if (Math.abs(dx) > 1.5) {
                await holdKey(cdp, dx > 0 ? 'KeyD' : 'KeyA', dx > 0 ? 'd' : 'a', Math.min(900, Math.abs(dx) * 180));
            }
            if (Math.abs(dz) > 1.5) {
                await holdKey(cdp, dz < 0 ? 'KeyW' : 'KeyS', dz < 0 ? 'w' : 's', Math.min(900, Math.abs(dz) * 180));
            }
            await delay(900);
        }

        const beforeDrive = await evalExpr(`window.__FC_RENDER_INFO__ || null`);

        // Accelerate & steer forward (W + slight D), capture live driving screenshot!
        if (entered) {
            await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyW', key: 'w' });
            await delay(1800);
            await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyD', key: 'd' });
            await delay(800);
            await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyD', key: 'd' });
            await delay(600);
            await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyW', key: 'w' });
        }

        const afterDrive = await evalExpr(`window.__FC_RENDER_INFO__ || null`);
        const shotData = await cdp.send('Page.captureScreenshot', { format: 'png' });
        mkdirSync(join(process.cwd(), 'docs', 'assets'), { recursive: true });
        writeFileSync(SHOT, Buffer.from(shotData.data, 'base64'));

        // Brake & exit with real KeyF
        let exited = false;
        if (entered) {
            await holdKey(cdp, 'KeyS', 's', 1200);
            await delay(500);
            await holdKey(cdp, 'KeyF', 'f', 120);
            await delay(1200);
            const afterExit = await evalExpr(`window.__FC_RENDER_INFO__ || null`);
            exited = afterExit?.activeVehicleId === null;
        }

        const droveMeters =
            beforeDrive?.playerPos && afterDrive?.playerPos
                ? Number(Math.hypot(afterDrive.playerPos[0] - beforeDrive.playerPos[0], afterDrive.playerPos[2] - beforeDrive.playerPos[2]).toFixed(2))
                : 0;

        console.log(JSON.stringify({
            startNearest: startInfo?.nearestVehicle ?? null,
            entered,
            activeVehId,
            beforeDrivePos: beforeDrive?.playerPos ?? null,
            afterDrivePos: afterDrive?.playerPos ?? null,
            droveMeters,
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
    console.error('DRIVE_ERR', e.message);
    process.exit(1);
});
