import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = resolve(ROOT, 'docs/freecity/compact-masterplan/runtime-screenshots');
const USER_DATA = resolve(tmpdir(), `freecity-edge-e2e-${process.pid}`);
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 4187;
const CDP_PORT = 9257;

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
    await sleep(350);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.transferBytes = 0;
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
        if (msg.method === 'Network.loadingFinished') {
          this.transferBytes += msg.params?.encodedDataLength || 0;
        }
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
  vite.on('exit', (code) => { if (code && code !== 0) process.stderr.write(`[vite] exited ${code}\n`); });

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

  const errors = [];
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
    await cdp.send('Network.enable');

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?region=compact` });

    const start = Date.now();
    let ready = false;
    while (Date.now() - start < 150000) {
      ready = await cdp.eval(`Boolean(window.__compactRegion && window.__compactRegion.getState().telemetry.T2 && window.__compactRegion.getState().telemetry.T1)`);
      if (ready) break;
      await sleep(1000);
    }
    if (!ready) {
      const diag = cdp.events
        .filter((e) => e.method === 'Runtime.exceptionThrown' || e.method === 'Log.entryAdded')
        .slice(-15);
      const bodyInfo = await cdp.eval(`({ body: document.body?.innerText?.slice(0,300), api: Boolean(window.__compactRegion), t1: Boolean(window.__compactRegion?.getState().telemetry.T1), t2: Boolean(window.__compactRegion?.getState().telemetry.T2) })`).catch(() => ({}));
      console.error('TIMEOUT_BODY:', JSON.stringify(bodyInfo));
      console.error('TIMEOUT_DIAG:', JSON.stringify(diag, null, 2));
      throw new Error('Compact region timed out before initializing');
    }

    async function waitRaf(count = 2) {
      await cdp.eval(`new Promise(resolve => { let n = 0; const step = () => (++n >= ${count} ? resolve(true) : requestAnimationFrame(step)); requestAnimationFrame(step); })`);
    }

    async function setTimeAndSync(svcId, offset) {
      await cdp.eval(`window.__compactRegion.setTimeOffset(${offset})`);
      await waitRaf(3);
      return await cdp.eval(`window.__compactRegion.getState().telemetry.${svcId}`);
    }

    async function clickButtonByText(label) {
      return await cdp.eval(`(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const b = btns.find(x => !x.disabled && x.innerText.includes(${JSON.stringify(label)}));
        if (!b) return false;
        b.click();
        return true;
      })()`);
    }

    const report = {
      timestamp: new Date().toISOString(),
      screenshots: {},
    };

    const tFrameStart = Date.now();
    await waitRaf(3);
    report.approxFrameMsSwiftShader = Math.round((Date.now() - tFrameStart) / 3);
    report.coldTransferBytesCompact = cdp.transferBytes;
    report.minimapPresent = await cdp.eval(`Boolean(document.querySelector('[data-testid="compact-minimap"] svg'))`);
    report.skyToggleClicked = await clickButtonByText('Sky:');
    await sleep(100);
    await clickButtonByText('Sky:');
    await sleep(100);
    await clickButtonByText('Sky:');
    report.audioToggleClicked = await clickButtonByText('Audio:');
    await clickButtonByText('Audio:');
    report.services = await cdp.eval(`window.__compactRegion.getServices()`);
    report.initialState = await cdp.eval(`window.__compactRegion.getState()`);

    // 1. T2 departure via real public Board button
    await setTimeAndSync('T2', 4);
    await sleep(200);
    report.t2BoardClicked = await clickButtonByText('Board Train');
    await waitRaf(2);
    report.t2JourneyStart = await cdp.eval(`window.__compactRegion.getState().journey`);
    report.screenshots.departure = await cdp.screenshot('t2-departure.png');

    // 2. Select Harbor destination + switch to Cinematic exterior view via real UI buttons
    await cdp.eval(`(() => {
      const sel = document.querySelector('select');
      if (sel) { sel.value = '2'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    })()`);
    await clickButtonByText('Cinematic');
    await waitRaf(2);

    // 3. Mid-ride check: advance into moving phase, verify doors closed & disembark locked
    report.t2MidrideTel = await setTimeAndSync('T2', 40);
    report.disembarkLockedWhileMoving = await cdp.eval(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.some(b => b.innerText.includes('Locked While Moving') && b.disabled);
    })()`);
    report.teleportBlockedInTransit = await cdp.eval(`window.__compactRegion.moveToPlatform('T1', 3)`);
    report.screenshots.midride = await cdp.screenshot('t2-midride.png');

    // 4. Advance until T2 reaches Harbor Central (stop 2) with doors open & reversed direction
    let arrivedHarbor = false;
    for (let t = 65; t <= 420; t += 15) {
      const tel = await setTimeAndSync('T2', t);
      if (tel && tel.station === 2 && tel.doorsOpen) {
        report.t2HarborArrival = tel;
        arrivedHarbor = true;
        break;
      }
    }
    report.arrivedHarbor = arrivedHarbor;
    report.screenshots.arrival = await cdp.screenshot('t2-arrival-harbor.png');

    // 5. Real Disembark button at Harbor Central
    report.t2DisembarkClicked = await clickButtonByText('Disembark');
    await waitRaf(2);
    report.afterHarborDisembark = await cdp.eval(`({
      level: window.__compactRegion.getState().playerLevel,
      stop: window.__compactRegion.getState().activeStopIndex,
      journey: window.__compactRegion.getState().journey,
      pos: window.__compactRegion.getState().playerPos,
    })`);

    // 6. T1 underground metro boarding & tunnel transit
    await clickButtonByText('Map & Rail');
    await sleep(150);
    await cdp.eval(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(x => x.innerText.includes('FreeCity Central Interchange'));
      if (b) b.click();
    })()`);
    await setTimeAndSync('T1', 4);
    await sleep(150);
    report.t1BoardClicked = await clickButtonByText('Board Train');
    report.t1TunnelTel = await setTimeAndSync('T1', 32);
    report.screenshots.t1Tunnel = await cdp.screenshot('t1-tunnel.png');
    await setTimeAndSync('T1', 4);
    await clickButtonByText('Disembark');

    // 7. Test real dual elevator flow at Developer Dream House (personal-hq)
    await clickButtonByText('Map & Rail');
    await sleep(150);
    await clickButtonByText('Developer Dream House (Lifts A & B)');
    await waitRaf(2);
    report.liftEntered = await clickButtonByText('Enter');
    await waitRaf(2);
    report.liftFloor5Pressed = await cdp.eval(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(x => x.innerText.trim() === '5' && !x.disabled);
      if (!b) return false;
      b.click();
      return true;
    })()`);
    await waitRaf(2);
    report.liftLockedWhileMoving = await cdp.eval(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.some(b => b.innerText.includes('Doors Locked') && b.disabled);
    })()`);
    report.screenshots.personalHqLifts = await cdp.screenshot('personal-hq-lifts.png');
    const liftWaitStart = Date.now();
    let liftArrivedF5 = false;
    while (Date.now() - liftWaitStart < 25000) {
      await waitRaf(2);
      const st = await cdp.eval(`window.__compactRegion.getState().lifts.A`);
      if (st && st.floor === 5 && st.phase === 'idle') {
        liftArrivedF5 = true;
        break;
      }
    }
    report.liftArrivedFloor5 = liftArrivedF5;
    report.liftExitClicked = await clickButtonByText('Exit Lift');
    await waitRaf(2);
    report.afterLiftExit = await cdp.eval(`({
      insideLift: window.__compactRegion.getState().insideLift,
      floor: window.__compactRegion.getState().activeBuildingFloor,
      pos: window.__compactRegion.getState().playerPos,
    })`);

    // 8. Capture streaming stats
    report.streamingStats = await cdp.eval(`({
      loadedSiteCount: window.__compactRegion.getState().loadedSiteCount,
      loadedSiteBytes: window.__compactRegion.getState().loadedSiteBytes,
      compiledColliderCount: window.__compactRegion.getState().compiledColliderCount,
      activeInteriorLights: window.__compactRegion.getState().activeInteriorLights,
      doorOpenRatio: window.__compactRegion.getState().doorOpenRatio,
    })`);

    // 8. Check classic route `/` and wait properly for canvas/root content
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const classicStart = Date.now();
    let classicReady = false;
    while (Date.now() - classicStart < 60000) {
      classicReady = await cdp.eval(`Boolean(document.querySelector('canvas') && document.body.innerText.trim().length > 0)`);
      if (classicReady) break;
      await sleep(750);
    }
    report.classicRouteReady = classicReady;
    report.screenshots.classic = await cdp.screenshot('classic-route.png');

    for (const ev of cdp.events) {
      if (ev.method === 'Runtime.exceptionThrown') {
        errors.push(ev.params?.exceptionDetails?.text || 'Runtime exception');
      } else if (ev.method === 'Log.entryAdded' && ev.params?.entry?.level === 'error') {
        errors.push(ev.params.entry.text);
      }
    }
    report.errors = errors;

    const outJson = resolve(OUT_DIR, 'e2e-results.json');
    writeFileSync(outJson, JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    cdp?.close();
    if (edge.pid) spawn('taskkill', ['/F', '/T', '/PID', String(edge.pid)], { stdio: 'ignore' });
    if (vite.pid) spawn('taskkill', ['/F', '/T', '/PID', String(vite.pid)], { stdio: 'ignore' });
  }
}

run().catch((err) => {
  console.error('E2E_FAILED:', err);
  process.exit(1);
});
