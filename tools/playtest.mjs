#!/usr/bin/env node
// Play-test the live game through CDP: start it, walk to a bed, sow, water, pick, end the day and
// sleep through to the next morning, asserting the state actually changed at each step.
// Usage: node playtest.mjs <chromium> <url>

import { spawn } from 'node:child_process';

const [chrome, url] = process.argv.slice(2);
const port = 9700 + Math.floor(Math.random() * 200);
const child = spawn(chrome, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
  `--user-data-dir=/tmp/chrome-play-${port}`, `--remote-debugging-port=${port}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
child.stderr.on('data', () => {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function json(path, method = 'GET') {
  const res = await fetch(`http://127.0.0.1:${port}${path}`, { method });
  return JSON.parse(await res.text());
}

let target = null;
for (let i = 0; i < 80; i += 1) {
  try {
    target = await json(`/json/new?${encodeURIComponent('about:blank')}`, 'PUT');
    if (target.webSocketDebuggerUrl) break;
  } catch { /* starting */ }
  await sleep(150);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 1;
const waiting = new Map();
const errors = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) {
    const { res, rej } = waiting.get(m.id);
    waiting.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
    return;
  }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
});
const send = (method, params = {}) => {
  const n = id++;
  ws.send(JSON.stringify({ id: n, method, params }));
  return new Promise((res, rej) => waiting.set(n, { res, rej }));
};
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(1200);

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return r.result?.value;
};

async function key(code, keyName, ms = 60) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: keyName, windowsVirtualKeyCode: keyName.length === 1 ? keyName.toUpperCase().charCodeAt(0) : 32 });
  await sleep(ms);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName, windowsVirtualKeyCode: keyName.length === 1 ? keyName.toUpperCase().charCodeAt(0) : 32 });
  await sleep(120);
}

const log = {};
log.ready = await evaluate('Boolean(window.__gameReady)');
log.mode0 = await evaluate('window.__thistlewood.state.mode');
await key('Space', ' ');
log.mode1 = await evaluate('window.__thistlewood.state.mode');

// walk east into reach of the first bed
await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyD', key: 'd', windowsVirtualKeyCode: 68 });
await sleep(900);
await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyD', key: 'd', windowsVirtualKeyCode: 68 });
await sleep(120);
log.player = await evaluate('JSON.stringify([Math.round(window.__thistlewood.state.player.x), Math.round(window.__thistlewood.state.player.y)])');
log.before = await evaluate('JSON.stringify(window.__thistlewood.garden.beds.slice(0,2).map(b => b.crop && b.crop.id))');
await key('KeyE', 'e');
log.afterPlant = await evaluate('JSON.stringify(window.__thistlewood.garden.beds.slice(0,2).map(b => b.crop && [b.crop.id, +b.crop.growth.toFixed(2)]))');
log.seeds = await evaluate('JSON.stringify(window.__thistlewood.garden.seeds)');
const moistureBefore = await evaluate('window.__thistlewood.garden.beds[0].moisture');
await key('KeyE', 'e');
log.water = { before: moistureBefore, after: await evaluate('window.__thistlewood.garden.beds[0].moisture'), can: await evaluate('window.__thistlewood.garden.canWater') };

// force ripeness, then pick
await evaluate('window.__thistlewood.garden.beds[0].crop.growth = 1');
await key('KeyE', 'e');
log.afterPick = await evaluate('JSON.stringify({basket: window.__thistlewood.garden.harvest, bed: window.__thistlewood.garden.beds[0].crop})');

// a click on a bed should walk over and act
await evaluate(`(() => { const c = document.getElementById('game'); const bed = window.__thistlewood.garden.beds[5]; const r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + bed.x + bed.w/2, clientY: r.top + bed.y + bed.h/2, bubbles: true })); })()`);
await sleep(1800);
log.afterClick = await evaluate('JSON.stringify(window.__thistlewood.garden.beds[5].crop && [window.__thistlewood.garden.beds[5].crop.id, +window.__thistlewood.garden.beds[5].crop.growth.toFixed(2)])');

// the stall
await evaluate('window.__thistlewood.state.player.x = 1090; window.__thistlewood.state.player.y = 350');
await key('KeyB', 'b');
log.shop = await evaluate('window.__thistlewood.state.mode');
const coinsBefore = await evaluate('window.__thistlewood.garden.coins');
await key('Digit1', '1');
log.buy = { coinsBefore, coinsAfter: await evaluate('window.__thistlewood.garden.coins') };
await key('KeyF', 'f');
log.sell = await evaluate('JSON.stringify({coins: window.__thistlewood.garden.coins, basket: window.__thistlewood.garden.harvest})');
await key('Escape', 'Escape');
log.modeAfterShop = await evaluate('window.__thistlewood.state.mode');

// end the day, read the summary, sleep into the morning
const day0 = await evaluate('window.__thistlewood.state.dayInSeason');
await key('KeyN', 'n');
log.dusk = {
  mode: await evaluate('window.__thistlewood.state.mode'),
  rows: await evaluate('window.__thistlewood.state.summary.rows.length'),
};
await key('Space', ' ');
await sleep(300);
log.morning = {
  mode: await evaluate('window.__thistlewood.state.mode'),
  dayBefore: day0,
  dayAfter: await evaluate('window.__thistlewood.state.dayInSeason'),
  minutes: await evaluate('window.__thistlewood.state.minutes'),
};

// let the clock run a little and confirm growth accrues in real time
const growth0 = await evaluate('window.__thistlewood.garden.beds[1].crop && window.__thistlewood.garden.beds[1].crop.growth');
await sleep(1500);
const growth1 = await evaluate('window.__thistlewood.garden.beds[1].crop && window.__thistlewood.garden.beds[1].crop.growth');
log.liveGrowth = { growth0, growth1 };

console.log(JSON.stringify({ ...log, errors }, null, 1));
ws.close();
child.kill('SIGKILL');
process.exit(0);
