#!/usr/bin/env node
// Capture posed frames of the game through Chrome DevTools Protocol: exact 1280x720 viewport,
// waits for window.__shotReady, records every console error and page exception, saves PNG.
// Usage: node shoot.mjs <chromium> <url> <out.png> [width] [height]

import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const [chrome, url, outPath, wArg, hArg] = process.argv.slice(2);
const width = Number(wArg ?? 1280);
const height = Number(hArg ?? 720);
const port = 9333 + Math.floor(Math.random() * 400);
const profile = `/tmp/chrome-shot-${port}`;
mkdirSync(dirname(outPath), { recursive: true });

const child = spawn(chrome, [
  '--headless=new',
  '--no-sandbox',
  '--disable-gpu',
  '--hide-scrollbars',
  '--mute-audio',
  '--force-device-scale-factor=1',
  `--user-data-dir=${profile}`,
  `--remote-debugging-port=${port}`,
  'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
child.stderr.on('data', () => {});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function endpoint(path, method = 'GET') {
  const res = await fetch(`http://127.0.0.1:${port}${path}`, { method });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

let target = null;
for (let i = 0; i < 80; i += 1) {
  try {
    target = await endpoint(`/json/new?${encodeURIComponent('about:blank')}`, 'PUT');
    if (target && target.webSocketDebuggerUrl) break;
  } catch {
    // chrome still starting
  }
  await sleep(150);
}
if (!target) {
  console.error('could not reach chrome');
  child.kill('SIGKILL');
  process.exit(1);
}

const ws = new WebSocket(target.webSocketDebuggerUrl);
let nextId = 1;
const pending = new Map();
const errors = [];

ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    errors.push(`exception: ${d.exception?.description ?? d.text}`);
  }
  if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
    errors.push(`console.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(' ')}`);
  }
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    errors.push(`log: ${msg.params.entry.text}`);
  }
});

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

await new Promise((r) => ws.addEventListener('open', r, { once: true }));
await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });

let ready = false;
for (let i = 0; i < 120; i += 1) {
  await sleep(100);
  const res = await send('Runtime.evaluate', { expression: 'Boolean(window.__shotReady || window.__gameReady)', returnByValue: true });
  if (res && res.result && res.result.value === true) {
    ready = true;
    break;
  }
}
await sleep(350);

const shot = await send('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
  clip: { x: 0, y: 0, width, height, scale: 1 },
});
writeFileSync(outPath, Buffer.from(shot.data, 'base64'));

const info = await send('Runtime.evaluate', {
  expression: `JSON.stringify({shotReady: Boolean(window.__shotReady), canvas: (() => { const c = document.getElementById('game'); const r = c.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()})`,
  returnByValue: true,
});

console.log(JSON.stringify({ ready, out: outPath, errors, page: JSON.parse(info.result.value) }));
ws.close();
child.kill('SIGKILL');
process.exit(0);
