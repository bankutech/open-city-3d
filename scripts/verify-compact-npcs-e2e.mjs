import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const OUT_DIR = resolve(ROOT, 'docs/freecity/compact-masterplan/runtime-screenshots');
const USER_DATA = resolve(tmpdir(), `freecity-npc-e2e-${process.pid}`);
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 4196;
const CDP_PORT = 9266;

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(USER_DATA, { recursive: true });

async function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
async function waitForUrl(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try { const res = await fetch(url); if (res.ok) return true; } catch {}
    await sleep(300);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error(`Eval error: ${res.exceptionDetails.text}`);
    return res.result?.value;
  }
  async screenshot(filename) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    const full = resolve(OUT_DIR, filename);
    writeFileSync(full, Buffer.from(data, 'base64'));
    return full;
  }
  close() { this.ws.close(); }
}

async function run() {
  const viteBin = resolve(ROOT, 'node_modules/vite/bin/vite.js');
  const vite = spawn(process.execPath, [viteBin, '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  vite.stderr.on('data', (d) => process.stderr.write(`[vite] ${d}`));

  const edge = spawn(EDGE, [
    '--headless=new',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${USER_DATA}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-unsafe-swiftshader',
    '--disable-gpu-sandbox',
    '--window-size=1280,720',
    'about:blank',
  ], { stdio: 'ignore' });

  let cdp;
  try {
    await waitForUrl(`http://127.0.0.1:${PORT}/`);
    await waitForUrl(`http://127.0.0.1:${CDP_PORT}/json/version`);
    await Promise.all([
      fetch(`http://127.0.0.1:${PORT}/src/main.tsx`).catch(() => {}),
      fetch(`http://127.0.0.1:${PORT}/src/region/CompactRegionApp.tsx`).catch(() => {}),
    ]);
    const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json();
    const page = targets.find((t) => t.type === 'page') || targets[0];
    cdp = new CDPClient(page.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Log.enable');

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?region=compact` });

    const start = Date.now();
    let ready = false;
    while (Date.now() - start < 150000) {
      ready = await cdp.eval(`Boolean(window.__compactNpcs && window.__compactRegion && window.__compactNpcs.getCounts().modelsLoaded === 5 && window.__compactNpcs.getCounts().rocketboxActive > 0)`);
      if (ready) break;
      await sleep(750);
    }
    assert.equal(ready, true, 'All 5 NPC models (3 Tevy + 2 Rocketbox lite) did not finish loading/spawning in time');

    async function waitRaf(n = 3) {
      await cdp.eval(`new Promise(r => { let c = 0; const s = () => (++c >= ${n} ? r(true) : requestAnimationFrame(s)); requestAnimationFrame(s); })`);
    }

    await waitRaf(4);
    const countsPlatform = await cdp.eval(`window.__compactNpcs.getCounts()`);
    const roster = await cdp.eval(`window.__compactNpcs.getRoster()`);
    const cities = [...new Set(roster.map((r) => r.city))].sort();
    assert.deepEqual(cities, ['freecity', 'harbor', 'hillcrest'], 'NPCs must populate all 3 cities');

    const platformNearShot = await cdp.screenshot('npc-platform-near.png');

    // Visit personal-hq plaza to capture close-up Rocketbox avatars (Arjun & Priya) + greeting wave
    await cdp.eval(`window.__compactRegion.visitPersonalHqLifts()`);
    await waitRaf(5);
    const nearCheck = await cdp.eval(`(() => {
      const s = window.__compactRegion.getState();
      const r = window.__compactNpcs.getRoster().filter(x => x.id.startsWith('npc-dreamhouse'));
      return { player: s.playerPos, dreamhouse: r.map(x => ({ id: x.id, name: x.name, model: x.modelId, dist: Math.hypot(x.x - s.playerPos[0], x.z - s.playerPos[2]) })) };
    })()`);
    console.log('NEAR_CHECK:', JSON.stringify(nearCheck));
    const dreamhouseShot = await cdp.screenshot('npc-rocketbox-closeup.png');
    const greeted = await cdp.eval(`window.__compactNpcs.interactNearest()`);

    const errors = cdp.events
      .filter((ev) => ev.method === 'Runtime.exceptionThrown' || (ev.method === 'Log.entryAdded' && ev.params?.entry?.level === 'error'))
      .map((ev) => ev.method === 'Runtime.exceptionThrown' ? ev.params?.exceptionDetails?.text : ev.params?.entry?.text);
    assert.equal(errors.length, 0, `Runtime/console errors: ${JSON.stringify(errors)}`);

    const report = {
      timestamp: new Date().toISOString(),
      countsPlatform,
      cities,
      modelsLoaded: countsPlatform.modelsLoaded,
      rosterTotal: countsPlatform.rosterTotal,
      spawned: countsPlatform.spawned,
      visibleAtPlatform: countsPlatform.visible,
      greeted,
      screenshots: { platformNearShot, dreamhouseShot },
      errors,
    };
    writeFileSync(resolve(OUT_DIR, 'npc-e2e-results.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    cdp?.close();
    if (edge.pid) spawn('taskkill', ['/F', '/T', '/PID', String(edge.pid)], { stdio: 'ignore' });
    if (vite.pid) spawn('taskkill', ['/F', '/T', '/PID', String(vite.pid)], { stdio: 'ignore' });
  }
}

run().catch((err) => {
  console.error('NPC_E2E_FAILED:', err);
  process.exit(1);
});
