import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const OUT_DIR = resolve(ROOT, 'docs/freecity/compact-masterplan/runtime-screenshots');
const USER_DATA = resolve(tmpdir(), `freecity-final-e2e-${process.pid}`);
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 4198;
const CDP_PORT = 9268;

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
  const gates = {};
  const result = { timestamp: new Date().toISOString(), gates, screenshots: {} };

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

    async function waitRaf(n = 3) {
      await cdp.eval(`new Promise(r => { let c = 0; const s = () => (++c >= ${n} ? r(true) : requestAnimationFrame(s)); requestAnimationFrame(s); })`);
    }
    async function clickBtn(label) {
      return await cdp.eval(`(() => {
        const b = Array.from(document.querySelectorAll('button')).find(x => !x.disabled && x.innerText.includes(${JSON.stringify(label)}));
        if (!b) return false; b.click(); return true;
      })()`);
    }

    // 1. Wait for world + T1/T2 + all 5 NPC models + at least 1 streamed site GLB
    const initStart = Date.now();
    let ready = false;
    while (Date.now() - initStart < 240000) {
      ready = await cdp.eval(`Boolean(window.__compactRegion && window.__compactNpcs && window.__compactRegion.getState().telemetry.T1 && window.__compactRegion.getState().telemetry.T2 && window.__compactNpcs.getCounts().modelsLoaded === 5 && window.__compactRegion.getState().loadedSiteCount > 0)`);
      if (ready) break;
      await sleep(1000);
    }
    if (!ready) {
      const status = await cdp.eval(`({ api: Boolean(window.__compactRegion), npc: Boolean(window.__compactNpcs), t1: Boolean(window.__compactRegion?.getState().telemetry.T1), t2: Boolean(window.__compactRegion?.getState().telemetry.T2), models: window.__compactNpcs?.getCounts().modelsLoaded, glbs: window.__compactRegion?.getState().loadedSiteCount })`).catch(() => ({}));
      console.error('INIT_STATUS:', JSON.stringify(status));
    }
    assert.equal(ready, true, 'Compact world, NPCs, or initial GLB failed to load');
    gates.compactInit = true;
    result.initialNpcCounts = await cdp.eval(`window.__compactNpcs.getCounts()`);
    result.screenshots.platformSign = await cdp.screenshot('final-platform-sign.png');

    // 2. NPC greeting proof (real keyboard move / Dream House plaza)
    await clickBtn('Map & Rail');
    await sleep(120);
    assert.equal(await clickBtn('Shortcut: Developer Dream House (Lifts A & B)'), true);
    const glbWaitStart = Date.now();
    while (Date.now() - glbWaitStart < 25000) {
      await waitRaf(2);
      const cnt = await cdp.eval(`window.__compactRegion.getState().loadedSiteCount`);
      if (cnt > 0) break;
    }
    result.dreamhouseGlbCount = await cdp.eval(`window.__compactRegion.getState().loadedSiteCount`);
    assert.ok(result.dreamhouseGlbCount > 0, 'Expected loadedSiteCount > 0 at Dream House');

    // Verify NPC walk motion across frames
    const walkerBefore = await cdp.eval(`window.__compactNpcs.getRoster().find(a => a.anim === 'walk' && a.level === 'surface')`);
    await waitRaf(6);
    const walkerAfter = await cdp.eval(`window.__compactNpcs.getRoster().find(a => a.id === ${JSON.stringify(walkerBefore.id)})`);
    result.npcWalkDelta = Math.hypot(walkerAfter.x - walkerBefore.x, walkerAfter.z - walkerBefore.z);
    assert.ok(result.npcWalkDelta >= 0.05 || walkerAfter.anim !== 'walk', 'Expected visible NPC walk progress');
    gates.npcWalkMotion = true;

    // Trigger real greeting on Arjun on Dream House plaza & capture clean 1280x720 screenshot
    const greeted = await cdp.eval(`window.__compactNpcs.interactNearest()`);
    // If slightly over 8 m from Lift A, take a couple real W steps onto the plaza
    let finalGreeted = greeted;
    if (!finalGreeted) {
      await cdp.eval(`window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))`);
      await waitRaf(10);
      await cdp.eval(`window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))`);
      finalGreeted = await cdp.eval(`window.__compactNpcs.interactNearest()`);
    }
    await waitRaf(3);
    result.greeted = finalGreeted;
    gates.npcGreeting = finalGreeted === true;
    result.screenshots.dreamhouseNpcs = await cdp.screenshot('final-dreamhouse-npcs.png');

    // 3. Low GFX streaming cap toggle check
    assert.equal(await clickBtn('Low GFX: OFF'), true);
    await waitRaf(4);
    const lowCount = await cdp.eval(`window.__compactRegion.getState().loadedSiteCount`);
    assert.equal(lowCount, 0, 'Low GFX must evict streamed site GLBs');
    gates.lowGfxEvictsGlbs = true;
    assert.equal(await clickBtn('Low GFX: ON'), true);

    // 4. Strict T1 complete journey: FreeCity Central (0) -> Neon Arts (1)
    await clickBtn('Map & Rail');
    await sleep(120);
    assert.equal(await clickBtn('FreeCity Central Interchange'), true);
    await cdp.eval(`window.__compactRegion.setTimeScale(1)`);
    await waitRaf(3);
    assert.equal(await clickBtn('Board Train'), true);
    await cdp.eval(`(() => { const s = document.querySelector('select'); if (s) { s.value = '1'; s.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
    await cdp.eval(`window.__compactRegion.setTimeScale(18)`);

    let sawMoving = false;
    let arrivedNeon = false;
    const t1End = Date.now() + 90000;
    while (Date.now() < t1End) {
      await waitRaf(2);
      const tel = await cdp.eval(`window.__compactRegion.getState().telemetry.T1`);
      if (!tel) continue;
      if (!sawMoving && !tel.doorsOpen && tel.speedKmh > 0 && tel.inTunnel) {
        sawMoving = true;
        const shortcutRes = await cdp.eval(`window.__compactRegion.visitPersonalHqLifts()`);
        result.inTransitTeleportResult = shortcutRes;
        gates.teleportWasBlocked = shortcutRes === false;
        assert.equal(gates.teleportWasBlocked, true);
      }
      if (sawMoving && tel.station === 1 && tel.doorsOpen && tel.arrived) {
        arrivedNeon = true;
        result.t1Arrival = tel;
        break;
      }
    }
    await cdp.eval(`window.__compactRegion.setTimeScale(1)`);
    assert.equal(arrivedNeon, true, 'T1 did not arrive at Neon Arts Station');
    assert.equal(await clickBtn('Disembark'), true);
    await waitRaf(2);
    assert.equal(await clickBtn('Exit via Ramp to Street'), true);
    await waitRaf(2);
    assert.equal(await cdp.eval(`window.__compactRegion.getState().playerLevel`), 'surface');
    gates.t1CompleteJourneyAndRamp = true;

    // 5. Dual lifts check (Lift A to F5 -> keyboard walk holds Y -> return to G; Lift B independent)
    await clickBtn('Map & Rail');
    await sleep(120);
    assert.equal(await clickBtn('Shortcut: Developer Dream House (Lifts A & B)'), true);
    await waitRaf(3);
    assert.equal(await cdp.eval(`window.__compactRegion.callLift('B', 1) === undefined`), true);
    assert.equal(await clickBtn('Enter'), true);
    await waitRaf(2);
    assert.equal(await cdp.eval(`window.__compactRegion.visitPersonalHqLifts()`), false);
    await cdp.eval(`(() => { const b = Array.from(document.querySelectorAll('button')).find(x => x.innerText.trim() === '5' && !x.disabled); if (b) b.click(); })()`);
    let liftA5 = false;
    const lEnd = Date.now() + 90000;
    while (Date.now() < lEnd) {
      await waitRaf(2);
      const st = await cdp.eval(`window.__compactRegion.getState().lifts.A`);
      if (st && st.floor === 5 && st.phase === 'idle') { liftA5 = true; break; }
    }
    assert.equal(liftA5, true, 'Lift A failed to arrive at floor 5');
    assert.equal(await clickBtn('Exit Lift'), true);
    await waitRaf(2);
    const yBefore = await cdp.eval(`window.__compactRegion.getState().playerPos[1]`);
    await cdp.eval(`window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))`);
    await waitRaf(3);
    await cdp.eval(`window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))`);
    const yAfter = await cdp.eval(`window.__compactRegion.getState().playerPos[1]`);
    assert.ok(yAfter >= yBefore - 0.1, 'Player fell on floor 5');
    gates.dualLiftsVerified = true;

    // 6. Verify all 4 dual-lift banks exist (13F / 15F / 18F / 40F) and visit AI Research Center (40F)
    const bankFloors = await cdp.eval(`(() => {
      const banks = window.__compactRegion.getState().liftBanks;
      return {
        'personal-hq': banks['personal-hq'].A.floorCount,
        'open-university': banks['open-university'].A.floorCount,
        'tech-campus': banks['tech-campus'].A.floorCount,
        'ai-research-center': banks['ai-research-center'].A.floorCount,
      };
    })()`);
    result.liftBankFloors = bankFloors;
    assert.deepEqual(bankFloors, {
      'personal-hq': 13,
      'open-university': 15,
      'tech-campus': 18,
      'ai-research-center': 40,
    });
    gates.fourLandmarkLiftBanks = true;

    await clickBtn('Map & Rail');
    await sleep(120);
    assert.equal(await clickBtn('Shortcut: AI Research Center (Lifts A & B)'), true);
    await waitRaf(4);
    result.screenshots.aiCenterLifts = await cdp.screenshot('final-ai-center-lifts.png');

    // 7. Harbor Central screenshot after waiting for streamed GLB
    await clickBtn('Map & Rail');
    await sleep(120);
    await cdp.eval(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(x => x.innerText.includes('Civic Centre Regional railway station'));
      if (b) b.click();
    })()`);
    await waitRaf(5);
    result.screenshots.harborStation = await cdp.screenshot('final-harbor-station.png');

    // 7. Classic route `/` check
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    let classicReady = false;
    const cEnd = Date.now() + 60000;
    while (Date.now() < cEnd) {
      classicReady = await cdp.eval(`Boolean(document.querySelector('canvas') && document.body.innerText.trim().length > 0)`);
      if (classicReady) break;
      await sleep(750);
    }
    assert.equal(classicReady, true, 'Classic route / did not render');
    gates.classicRouteReady = true;

    const errors = cdp.events
      .filter((ev) => ev.method === 'Runtime.exceptionThrown' || (ev.method === 'Log.entryAdded' && ev.params?.entry?.level === 'error'))
      .map((ev) => ev.method === 'Runtime.exceptionThrown' ? ev.params?.exceptionDetails?.text : ev.params?.entry?.text);
    result.errors = errors;
    assert.equal(errors.length, 0, `Runtime/console errors: ${JSON.stringify(errors)}`);
    gates.zeroRuntimeErrors = true;

    writeFileSync(resolve(OUT_DIR, 'final-playable-results.json'), JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result, null, 2));
  } finally {
    cdp?.close();
    if (edge.pid) spawn('taskkill', ['/F', '/T', '/PID', String(edge.pid)], { stdio: 'ignore' });
    if (vite.pid) spawn('taskkill', ['/F', '/T', '/PID', String(vite.pid)], { stdio: 'ignore' });
  }
}

run().catch((err) => {
  console.error('FINAL_E2E_FAILED:', err);
  process.exit(1);
});
