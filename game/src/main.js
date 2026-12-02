// Thistlewood Garden: a day-based gardening game in one canvas. Boots the page, owns the
// clock, routes the keyboard's verbs, and draws the world in the order a garden is read:
// beds, plants, gardener, weather, then the almanac and trays on top.

import { CAN, DAY, PALETTE, START, VIEW } from './config.js';
import { CROPS, CROP_ORDER, stockForSeason } from './crops.js';
import { createPlayer, actOnBed, nearestBed, bedAtPoint, approachPoint, faceBed, refillAtWell, atStall, bedCentre, movePlayer, routeTo } from './control.js';
import { emptyGarden, closeDay, buySeed, sellHarvest, freshRng, stageOf } from './garden.js';
import { attachInput, drainQueue, axis, clearQueue, pointer, debugQueue } from './input.js';
import { drawGround, roundRect } from './world.js';
import { drawCrop } from './plants.js';
import { drawPlayer } from './character.js';
import { drawAmbient, drawRain, drawParticles, spawnWater, spawnSplash, spawnSoil, spawnSparkle, spawnCoinPop, updateParticles, clearParticles } from './fx.js';
import { drawHud, drawPrompt, drawToast, drawTitle, drawDaySummary, drawShop, drawBedCaption, label } from './hud.js';
import { clockText, seasonName, makeRng, weatherInfo } from './seasons.js';
import { sfx } from './audio.js';
import { makeOrders, deliverOrders, expireOrders } from './orders.js';
import { buildScene } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
attachInput(canvas);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toast(state, text, tone) {
  state.toasts.push({ text, life: 2, rise: 0, tone });
  if (state.toasts.length > 3) state.toasts.shift();
}

function dayIndex(state) {
  return state.year * 48 + state.season * 8 + state.dayInSeason;
}

function rollOrders(state, garden) {
  const rng = freshRng(state);
  const kept = state.orders ? expireOrders(state.orders, dayIndex(state)) : [];
  const fresh = makeOrders(state, rng, dayIndex(state));
  const merged = kept.slice();
  for (const order of fresh) {
    if (merged.length >= 3) break;
    if (merged.some((o) => o.cropId === order.cropId)) continue;
    merged.push(order);
  }
  state.orders = merged.slice(0, 3);
}

function newGame() {
  const garden = emptyGarden();
  garden.coins = START.coins;
  garden.seeds = { ...START.seeds };
  garden.selectedSeed = START.selectedSeed;
  const state = {
    mode: 'title',
    season: 0,
    dayInSeason: 1,
    year: 1,
    minutes: DAY.startMinutes + 30,
    weather: 'clear',
    forecast: ['bright', 'clear', 'overcast'],
    t: 0,
    toasts: [],
    captions: false,
    player: createPlayer(),
    pending: null,
    summary: null,
    fade: 0,
    shopStock: null,
    orders: [],
    standing: 0,
  };
  state.orders = makeOrders(state, freshRng(state), dayIndex(state));
  return { state, garden };
}

let { state, garden } = newGame();

// ---- verbs ----

function doAct(preferred = null) {
  const near = nearestBed(state.player, garden.beds);
  const bed = preferred && nearestBed(state.player, [preferred]).bed === preferred ? preferred : near.bed;
  if (!bed) {
    toast(state, 'Step up to a bed first \u2014 or click one', 'rgba(240,199,94,0.55)');
    return;
  }
  const result = actOnBed(garden, bed, state);
  faceBed(state.player, bed);
  if (result.ok) {
    const centre = bedCentre(bed);
    if (result.fx === 'water') {
      state.player.pouring = true;
      state.player.pourTime = 0.5;
      spawnWater(playerMouth(), state.player.dir === 'left' ? -1 : 1);
      spawnSplash(centre.x, centre.y + 12);
      sfx.water();
    } else if (result.fx === 'sparkle') {
      spawnSparkle(centre.x, centre.y - 16);
      sfx.pick();
    } else {
      spawnSoil(centre.x, centre.y + 12);
      sfx.plant();
    }
    toast(state, result.note, result.fx === 'sparkle' ? 'rgba(166,224,122,0.85)' : 'rgba(240,199,94,0.6)');
    statusLine.textContent = result.note;
  } else {
    toast(state, result.note, 'rgba(224,133,96,0.7)');
    sfx.deny();
  }
}

function playerMouth() {
  const p = state.player;
  const dx = p.dir === 'left' ? -18 : p.dir === 'right' ? 18 : 0;
  return { x: p.x + dx, y: p.y - 26 };
}

function refill() {
  if (!refillAtWell(state.player)) {
    toast(state, 'The well is on the west path', 'rgba(240,199,94,0.55)');
    return;
  }
  if (garden.canWater >= CAN.capacity) {
    toast(state, 'The can is already full');
    return;
  }
  garden.canWater = CAN.capacity;
  sfx.water();
  spawnWater(state.player.x, state.player.y - 20, 1);
  toast(state, 'Can filled at the well \u2014 6 measures', 'rgba(143,208,232,0.8)');
}

function endDay() {
  state.fade = 1;
  clearParticles();
  state.summary = closeDay(garden, state, freshRng(state));
  state.mode = 'dusk';
  sfx.day();
}

function sleep() {
  state.minutes = DAY.startMinutes;
  state.mode = 'play';
  state.summary = null;
  state.toasts = [];
  if (state.pending) {
    state.pending = null;
  }
  toast(state, `${seasonName(state)} ${state.dayInSeason} \u00b7 ${weatherInfo(state).name}`, 'rgba(240,199,94,0.6)');
  statusLine.textContent = `Morning of ${seasonName(state)} ${state.dayInSeason}`;
}

function buy(index) {
  const stock = stockForSeason(seasonName(state));
  const id = stock[index];
  if (!id) return;
  const result = buySeed(garden, state, id);
  if (result.ok) {
    garden.selectedSeed = id;
    sfx.coin();
    toast(state, `${result.note} \u2014 ${result.price} coins`, 'rgba(240,199,94,0.7)');
  } else {
    sfx.deny();
    toast(state, result.note, 'rgba(224,133,96,0.7)');
  }
}

function deliver() {
  const paid = deliverOrders(garden, state.orders);
  for (const order of paid) {
    spawnCoinPop(state.player.x, state.player.y - 44);
    toast(state, `${order.buyer} takes ${order.count} × ${order.cropName} — ${order.reward} coins`, 'rgba(166,224,122,0.85)');
  }
  if (paid.length > 0) sfx.coin();
  return paid.length;
}

function sell() {
  const delivered = deliver();
  const result = sellHarvest(garden, state);
  if (result.total <= 0) {
    if (delivered === 0) toast(state, 'The basket is empty');
    sfx.deny();
    return;
  }
  sfx.coin();
  spawnCoinPop(state.player.x, state.player.y - 40);
  toast(state, `Sold ${result.sold.reduce((a, r) => a + r.count, 0)} crops for ${result.total} coins`, 'rgba(240,199,94,0.8)');
}

function chooseSeed(index) {
  const ids = Object.keys(garden.seeds).filter((id) => CROPS[id]);
  const id = ids[index];
  if (!id) return;
  garden.selectedSeed = id;
  toast(state, `${CROPS[id].name} seed in hand`);
}

function handleVerbs() {
  const verbs = drainQueue();
  for (const verb of verbs) {
    if (verb === 'PointerDown') {
      if (state.mode === 'shop') {
        const idx = shopRowAt();
        if (idx !== null) buy(idx);
        continue;
      }
      if (state.mode === 'dusk') continue;
      if (state.mode === 'title') continue;
      const bed = bedAtPoint(pointerPos.x, pointerPos.y, garden.beds);
      if (bed) {
        if (nearestBed(state.player, [bed]).bed === bed) {
          faceBed(state.player, bed);
          doAct();
        } else {
          const point = approachPoint(bed, state.player);
          state.player.path = routeTo(state.player, point, garden.beds);
          state.player.target = state.player.path[0] ?? point;
          state.pending = bed;
        }
        continue;
      }
      const point = { x: pointerPos.x, y: pointerPos.y };
      state.player.path = routeTo(state.player, point, garden.beds);
      state.player.target = state.player.path[0] ?? point;
      continue;
    }
    if (state.mode === 'title') {
      if (verb === 'Space' || verb === 'KeyE') {
        state.mode = 'play';
        sfx.day();
      }
      continue;
    }
    if (state.mode === 'dusk') {
      if (verb === 'Space' || verb === 'KeyN' || verb === 'KeyE') sleep();
      continue;
    }
    if (state.mode === 'shop') {
      if (verb === 'KeyB' || verb === 'Escape') {
        state.mode = 'play';
        clearQueue();
        continue;
      }
      if (verb === 'KeyF') sell();
      if (/^Digit[1-6]$/.test(verb)) buy(Number(verb.slice(5)) - 1);
      continue;
    }
    // playing
    if (verb === 'KeyE') doAct();
    else if (verb === 'KeyR') refill();
    else if (verb === 'KeyN') endDay();
    else if (verb === 'KeyB') {
      if (atStall(state.player)) state.mode = 'shop';
      else {
        toast(state, 'The stall is on the east side of the garden', 'rgba(240,199,94,0.55)');
      }
    } else if (verb === 'KeyF') {
      if (atStall(state.player)) sell();
      else toast(state, 'Sell at the stall (east side)', 'rgba(240,199,94,0.55)');
    } else if (/^Digit[1-8]$/.test(verb)) chooseSeed(Number(verb.slice(5)) - 1);
  }
}

// the pointer lives in input.js, in canvas pixels, so a click and a keypress read the same state
const pointerPos = pointer;

function shopRowAt() {
  const w = 760;
  const h = 420;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  const stock = stockForSeason(seasonName(state));
  for (let i = 0; i < Math.min(6, stock.length); i += 1) {
    const row = Math.floor(i / 2);
    const col = i % 2;
    const rx = x + 30 + col * 356;
    const ry = y + 100 + row * 74;
    if (pointerPos.x >= rx && pointerPos.x <= rx + 336 && pointerPos.y >= ry && pointerPos.y <= ry + 64) return i;
  }
  if (pointerPos.y > y + h - 56 && pointerPos.y < y + h - 20) return null;
  return null;
}

// ---- update ----

function update(dt) {
  state.t += dt;
  if (state.fade > 0) state.fade = Math.max(0, state.fade - dt * 2.2);
  handleVerbs();
  for (const t of state.toasts) {
    t.life -= dt;
    t.rise += dt;
  }
  state.toasts = state.toasts.filter((t) => t.life > 0);
  updateParticles(dt);
  if (state.mode !== 'play') return;

  state.minutes += dt * DAY.minutesPerSecond;
  if (state.minutes >= DAY.endMinutes) {
    endDay();
    return;
  }

  const a = axis();
  movePlayerStep(dt, a.dx, a.dy);

  if (state.pending) {
    const near = nearestBed(state.player, [state.pending]);
    if (near.bed === state.pending) {
      faceBed(state.player, state.pending);
      doAct(state.pending);
      state.pending = null;
      state.player.target = null;
    } else if (!state.player.target) {
      state.pending = null;
    }
  }

  // a slow real-time swell so growth is visible between two screenshots of the same day
  for (const bed of garden.beds) {
    if (!bed.crop || bed.crop.growth >= 1) continue;
    const crop = CROPS[bed.crop.id];
    if (bed.moisture < 34) continue;
    bed.crop.growth = Math.min(1, bed.crop.growth + (dt / (crop.growDays * 260)) * 3);
  }

  // the pour pose settles back after a beat
  const p = state.player;
  if (p.pouring) {
    p.pourTime -= dt;
    if (p.pourTime <= 0) p.pouring = false;
  }
}

function movePlayerStep(dt, dx, dy) {
  movePlayer(state.player, dt, dx, dy, garden.beds, () => sfx.step());
}

// ---- draw ----

function roundRectStroke(ctx, x, y, w, h, r) {
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

function drawWorld() {
  drawGround(ctx, state, garden);
  drawAmbient(ctx, state, state.t);
  for (const bed of garden.beds) drawCrop(ctx, bed, state.t);
  if (state.captions) {
    for (const bed of garden.beds) drawBedCaption(ctx, bed);
  }
  // a bed under the pointer gets a soft gold ring: the mouse reads as a tool too
  if (state.mode === 'play' && !state.shotPrompt) {
    const hovered = bedAtPoint(pointerPos.x, pointerPos.y, garden.beds);
    if (hovered) {
      ctx.strokeStyle = 'rgba(240, 199, 94, 0.75)';
      ctx.lineWidth = 2.4;
      roundRectStroke(ctx, hovered.x - 9, hovered.y - 9, hovered.w + 18, hovered.h + 18, 11);
    }
  }
  drawPlayer(ctx, state.player, state.t, { hasBasket: Object.values(garden.harvest).some((n) => n > 0) });
  drawParticles(ctx);
  drawRain(ctx, state, state.t);
}

function drawGameHud() {
  drawHud(ctx, state, garden);
  const near = nearestBed(state.player, garden.beds);
  if (near.bed && state.mode === 'play') {
    const action = !near.bed.crop
      ? ((garden.seeds[garden.selectedSeed] ?? 0) > 0 ? 'plant' : 'plant-none')
      : near.bed.crop.growth >= 1 ? 'harvest' : garden.canWater > 0 ? 'water' : 'water-empty';
    drawPrompt(ctx, near.bed, action, garden.selectedSeed);
  }
  drawToast(ctx, state.toasts);
}

function render() {
  ctx.fillStyle = '#26381f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawWorld();
  if (state.mode === 'title') {
    drawHud(ctx, state, garden);
    drawTitle(ctx, state.t);
    return;
  }
  drawGameHud();
  if (state.mode === 'shop') drawShop(ctx, state, garden, stockForSeason(seasonName(state)));
  if (state.mode === 'dusk' && state.summary) drawDaySummary(ctx, state, garden, state.summary);
  if (state.fade > 0) {
    ctx.fillStyle = `rgba(16, 12, 8, ${state.fade * 0.35})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

// ---- posed screenshots ----

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

if (shot) {
  // A posed frame is captured at exactly 1280x720: pin the canvas instead of letterboxing it.
  canvas.style.width = `${VIEW.width}px`;
  canvas.style.height = `${VIEW.height}px`;
  document.getElementById('stage').style.display = 'block';
  const posed = buildScene(shot);
  state = posed.state;
  garden = posed.garden;
  window.__shotScene = shot;
  if (posed.sparkle) {
    spawnSparkle(posed.sparkle.x, posed.sparkle.y);
    updateParticles(0.12);
  }
  if (posed.water) {
    spawnWater(posed.water.x, posed.water.y, posed.water.dir);
    spawnSplash(posed.water.x + posed.water.dir * 40, posed.water.y + 18);
    updateParticles(0.16);
  }
  if (posed.summary) {
    state.mode = 'dusk';
    state.summary = posed.summary;
  }
  if (posed.prompt) {
    state.shotPrompt = posed.prompt;
  }
  state.t = state.t ?? 9;
  ctx.fillStyle = '#26381f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawWorld();
  if (state.shotPrompt) {
    // draw the prompt the pose asked for, otherwise the frame is the same as a live one
    const { bed, action } = posed.prompt;
    drawHud(ctx, state, garden);
    drawPrompt(ctx, bed, action, garden.selectedSeed);
    drawToast(ctx, state.toasts);
  } else {
    drawGameHud();
  }
  if (state.summary) drawDaySummary(ctx, state, garden, state.summary);
  window.__shotReady = true;
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try {
      if (state.mode === 'title') handleVerbs();
      else update(dt);
      render();
    } catch (error) {
      // one bad frame must never stop the clock: report it and keep drawing
      console.error('frame error', error);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__gameReady = true;
}

// expose a sliver for the screenshot script and for anyone poking at the page
window.__thistlewood = {
  get state() { return state; },
  get garden() { return garden; },
  clockText,
  stageOf,
  cropCount: () => CROP_ORDER.length,
  palette: PALETTE,
  queue: debugQueue,
  start: () => {
    state.mode = 'play';
  },
};
