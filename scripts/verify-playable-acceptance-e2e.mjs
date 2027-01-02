import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const OUT_DIR = resolve(ROOT, 'docs/freecity/compact-masterplan/runtime-screenshots');
const USER_DATA = resolve(tmpdir(), `freecity-accept-e2e-${process.pid}`);
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 4192;
const CDP_PORT = 9262;

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(USER_DATA, { recursive: true });

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForUrl(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {}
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
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.text}`);
    }
    return res.result?.value;
  }
  async screenshot(filename) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    const full = resolve(OUT_DIR, filename);
    writeFileSync(full, Buffer.from(data, 'base64'));
    return full;
  }
  close() {
    this.ws.close();
  }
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

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?region=compact` });

    const start = Date.now();
    let ready = false;
    while (Date.now() - start < 120000) {
      ready = await cdp.eval(`Boolean(window.__compactRegion && window.__compactRegion.getState().telemetry.T1 && window.__compactRegion.getState().telemetry.T2)`);
      if (ready) break;
      await sleep(750);
    }
    assert.equal(ready, true, 'Compact region failed to initialize');
    gates.compactInit = true;

    async function waitRaf(n = 2) {
      await cdp.eval(`new Promise(r => { let c = 0; const s = () => (++c >= ${n} ? r(true) : requestAnimationFrame(s)); requestAnimationFrame(s); })`);
    }
    async function clickBtn(label) {
      return await cdp.eval(`(() => {
        const b = Array.from(document.querySelectorAll('button')).find(x => !x.disabled && x.innerText.includes(${JSON.stringify(label)}));
        if (!b) return false;
        b.click();
        return true;
      })()`);
    }

    // GATE 1: Complete T1 underground journey FreeCity Central (0) -> Neon Arts (1)
    await clickBtn('Map & Rail');
    await sleep(120);
    assert.equal(await clickBtn('FreeCity Central Interchange'), true, 'T1 stop 0 button missing');
    await cdp.eval(`window.__compactRegion.setTimeScale(1)`);
    await waitRaf(3);
    assert.equal(await clickBtn('Board Train'), true, 'Could not board T1 at FreeCity Central');
    await waitRaf(2);

    await cdp.eval(`(() => {
      const sel = document.querySelector('select');
      if (sel) { sel.value = '1'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    })()`);
    const t1Dest = await cdp.eval(`window.__compactRegion.getState().journey.destination`);
    assert.equal(t1Dest, 1, 'T1 destination was not set to Neon Arts (1)');
    gates.t1BoardedToNeonArts = true;

    // Advance continuously using accelerated simulation time (no warp back to departure)
    await cdp.eval(`window.__compactRegion.setTimeScale(18)`);
    let sawMoving = false;
    let arrivedNeon = false;
    const t1Deadline = Date.now() + 90000;
    while (Date.now() < t1Deadline) {
      await waitRaf(2);
      const tel = await cdp.eval(`window.__compactRegion.getState().telemetry.T1`);
      if (!tel) continue;
      if (!sawMoving && !tel.doorsOpen && tel.speedKmh > 0 && tel.inTunnel) {
        sawMoving = true;
        result.t1Midride = tel;
        const shortcutResult = await cdp.eval(`window.__compactRegion.visitPersonalHqLifts()`);
        gates.inTransitTeleportResult = shortcutResult;
        gates.teleportWasBlocked = shortcutResult === false;
        assert.equal(gates.teleportWasBlocked, true, 'In-transit shortcut MUST be blocked');
      }
      if (sawMoving && tel.station === 1 && tel.doorsOpen && tel.arrived) {
        arrivedNeon = true;
        result.t1NeonArtsArrival = tel;
        break;
      }
    }
    await cdp.eval(`window.__compactRegion.setTimeScale(1)`);
    assert.equal(sawMoving, true, 'T1 never entered moving tunnel state');
    assert.equal(arrivedNeon, true, 'T1 never arrived at Neon Arts Station (stop 1) with doors open');
    gates.t1ArrivedNeonArts = true;
    result.screenshots.t1Arrival = await cdp.screenshot('accept-t1-neon-arts-arrival.png');

    assert.equal(await clickBtn('Disembark'), true, 'Could not disembark T1 at Neon Arts');
    await waitRaf(2);
    const afterNeon = await cdp.eval(`({ level: window.__compactRegion.getState().playerLevel, stop: window.__compactRegion.getState().activeStopIndex, pos: window.__compactRegion.getState().playerPos })`);
    assert.equal(afterNeon.level, 'T1');
    assert.equal(afterNeon.stop, 1);
    result.afterNeonArtsDisembark = afterNeon;
    gates.t1DisembarkedAtNeonArts = true;

    // Exit Neon Arts T1 platform back to street via Ramp button
    assert.equal(await clickBtn('Exit via Ramp to Street'), true, 'Ramp exit button missing');
    await waitRaf(2);
    const onStreet = await cdp.eval(`window.__compactRegion.getState().playerLevel`);
    assert.equal(onStreet, 'surface');
    gates.t1RampExitToStreet = true;

    // GATE 2: Proximity guard + both independent lifts A & B at personal-hq
    const farEnterResult = await cdp.eval(`window.__compactRegion.enterLift('A')`);
    assert.equal(farEnterResult, false, 'enterLift MUST fail when player is far from landing');
    gates.liftProximityGuardBlocked = true;

    await clickBtn('Map & Rail');
    await sleep(120);
    const shortcutLabelOk = await clickBtn('Shortcut: Dream House (Lifts A & B)');
    assert.equal(shortcutLabelOk, true, 'Shortcut button must be explicitly labeled Shortcut:');
    gates.shortcutExplicitlyLabeled = true;
    await waitRaf(3);

    // Call Lift B from Floor 1 (it starts on Floor 6) and confirm entering while moving is blocked
    const callBRes = await cdp.eval(`window.__compactRegion.callLift('B', 1)`);
    await waitRaf(2);
    const enterBWhileMoving = await cdp.eval(`window.__compactRegion.enterLift('B')`);
    assert.equal(enterBWhileMoving, false, 'Entering Lift B while moving/closing MUST fail');
    gates.liftBBlockedWhileMoving = true;

    // Enter Lift A (already idle at Floor 1) -> ride to Floor 5 -> block shortcut while inside -> exit -> walk on Floor 5 -> return to Floor G
    assert.equal(await clickBtn('Enter'), true, 'Could not enter aligned Lift A at Floor G');
    await waitRaf(2);
    const shortcutInLift = await cdp.eval(`window.__compactRegion.visitPersonalHqLifts()`);
    assert.equal(shortcutInLift, false, 'Shortcut MUST be blocked while riding a lift');
    gates.shortcutBlockedInLift = true;

    const pressed5 = await cdp.eval(`(() => {
      const b = Array.from(document.querySelectorAll('button')).find(x => x.innerText.trim() === '5' && !x.disabled);
      if (!b) return false; b.click(); return true;
    })()`);
    assert.equal(pressed5, true, 'Could not press floor 5 button');
    await waitRaf(2);
    const lockedLift = await cdp.eval(`Array.from(document.querySelectorAll('button')).some(b => b.innerText.includes('Doors Locked') && b.disabled)`);
    assert.equal(lockedLift, true, 'Exit must be locked while lift is closing/moving');
    gates.liftALockedWhileMoving = true;

    let liftAAt5 = false;
    const liftDeadline = Date.now() + 90000;
    while (Date.now() < liftDeadline) {
      await waitRaf(2);
      const stA = await cdp.eval(`window.__compactRegion.getState().lifts.A`);
      if (stA && stA.floor === 5 && stA.phase === 'idle') {
        liftAAt5 = true;
        break;
      }
    }
    assert.equal(liftAAt5, true, 'Lift A did not arrive at floor 5');
    assert.equal(await clickBtn('Exit Lift'), true, 'Could not exit Lift A on floor 5');
    await waitRaf(2);
    const beforeWalk5 = await cdp.eval(`window.__compactRegion.getState().playerPos`);
    await cdp.eval(`window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))`);
    await waitRaf(3);
    await cdp.eval(`window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))`);
    const afterWalk5 = await cdp.eval(`({ pos: window.__compactRegion.getState().playerPos, floor: window.__compactRegion.getState().activeBuildingFloor })`);
    assert.equal(afterWalk5.floor, 5);
    assert.ok(afterWalk5.pos[1] >= beforeWalk5[1] - 0.1, `Player fell on floor 5: ${beforeWalk5[1]} -> ${afterWalk5.pos[1]}`);
    result.floor5WalkCheck = { beforeWalk5, afterWalk5 };
    gates.liftAFloor5WalkNoFall = true;
    result.screenshots.liftsFloor5 = await cdp.screenshot('accept-lifts-floor5.png');

    // Also verify Lift B reached Floor 1 independently
    const liftBFinal = await cdp.eval(`window.__compactRegion.getState().lifts.B`);
    assert.equal(liftBFinal.floor, 1, 'Lift B did not complete its independent call to floor 1');
    gates.liftBIndependentArrival = true;

    // Return Lift A back to Floor G
    assert.equal(await clickBtn('Enter'), true, 'Could not re-enter Lift A on floor 5');
    await waitRaf(2);
    await cdp.eval(`(() => {
      const b = Array.from(document.querySelectorAll('button')).find(x => x.innerText.trim() === 'G' && !x.disabled);
      if (b) b.click();
    })()`);
    let liftAAt1 = false;
    const retDeadline = Date.now() + 90000;
    while (Date.now() < retDeadline) {
      await waitRaf(2);
      const stA = await cdp.eval(`window.__compactRegion.getState().lifts.A`);
      if (stA && stA.floor === 1 && stA.phase === 'idle') {
        liftAAt1 = true;
        break;
      }
    }
    assert.equal(liftAAt1, true, 'Lift A did not return to Floor G');
    assert.equal(await clickBtn('Exit Lift'), true, 'Could not exit Lift A at Floor G');
    gates.liftAReturnedToGround = true;

    // GATE 3: Classic route `/` still renders cleanly
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    let classicReady = false;
    const classicDeadline = Date.now() + 60000;
    while (Date.now() < classicDeadline) {
      classicReady = await cdp.eval(`Boolean(document.querySelector('canvas') && document.body.innerText.trim().length > 0)`);
      if (classicReady) break;
      await sleep(750);
    }
    assert.equal(classicReady, true, 'Classic route / did not render');
    gates.classicRouteReady = true;
    result.screenshots.classic = await cdp.screenshot('accept-classic.png');

    const errors = cdp.events
      .filter((ev) => ev.method === 'Runtime.exceptionThrown' || (ev.method === 'Log.entryAdded' && ev.params?.entry?.level === 'error'))
      .map((ev) => ev.method === 'Runtime.exceptionThrown' ? ev.params?.exceptionDetails?.text : ev.params?.entry?.text);
    result.errors = errors;
    assert.equal(errors.length, 0, `Runtime/console errors detected: ${JSON.stringify(errors)}`);
    gates.zeroRuntimeErrors = true;

    const outJson = resolve(OUT_DIR, 'playable-acceptance-results.json');
    writeFileSync(outJson, JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result, null, 2));
  } finally {
    cdp?.close();
    if (edge.pid) spawn('taskkill', ['/F', '/T', '/PID', String(edge.pid)], { stdio: 'ignore' });
    if (vite.pid) spawn('taskkill', ['/F', '/T', '/PID', String(vite.pid)], { stdio: 'ignore' });
  }
}

run().catch((err) => {
  console.error('ACCEPTANCE_E2E_FAILED:', err);
  process.exit(1);
});
