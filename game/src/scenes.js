// Posed scenes for the screenshots: ?shot=cover|watering|harvest|dusk&seed=n sets up a true
// state of the game, renders exactly one frame and starts no animation loop, so every capture
// is a real render of the game's own code.

import { BEDS, DAY } from './config.js';
import { createBeds } from './garden.js';
import { makeRng } from './seasons.js';
import { makeOrders } from './orders.js';

function baseState(overrides = {}) {
  return {
    mode: 'play',
    season: 1,
    dayInSeason: 3,
    year: 1,
    minutes: DAY.startMinutes + 62 * 4,
    weather: 'bright',
    forecast: ['clear', 'bright', 'overcast'],
    t: 6.2,
    toasts: [],
    captions: false,
    player: { x: 620, y: 400, dir: 'right', walking: false, walkClock: 0, pouring: false },
    ...overrides,
  };
}

function sow(garden, row, col, cropId, growth, rotation = 0) {
  const bed = garden.beds[row * 4 + col];
  bed.crop = { id: cropId, growth, moisture: bed.moisture, dryDays: 0, harvests: 0 };
  bed.rotation = rotation;
  return bed;
}

function emptyGardenWith(coins, seeds, harvest, canWater) {
  const garden = {
    beds: createBeds(),
    coins,
    seeds,
    harvest,
    canWater,
    selectedSeed: 'sunbell',
    wateredToday: 0,
    harvestedToday: 0,
  };
  return garden;
}

/** The cover: a full bed of crops, a can in hand, both trays full and the almanac up. */
function coverScene(seed) {
  const garden = emptyGardenWith(96, { sunbell: 3, rootbeet: 2, moonpea: 2, emberpepper: 1, dawnwheat: 1 }, { Honeygourd: 1, Sunbell: 3 }, 5);
  sow(garden, 0, 0, 'sunbell', 0.26);
  sow(garden, 0, 1, 'emberpepper', 0.56, 1);
  sow(garden, 0, 2, 'honeygourd', 1);
  sow(garden, 0, 3, 'rootbeet', 0.1);
  sow(garden, 1, 0, 'moonpea', 1, 1);
  sow(garden, 1, 1, 'frostkale', 0.47);
  sow(garden, 1, 2, 'glowcap', 0.79, -1);
  sow(garden, 1, 3, 'dawnwheat', 1);
  sow(garden, 2, 0, 'dawnwheat', 0.3);
  sow(garden, 2, 1, 'sunbell', 0.73);
  sow(garden, 2, 2, 'glowcap', 0.55);
  sow(garden, 2, 3, 'frostkale', 1);
  garden.beds[2 * 4 + 0].moisture = 24; // a bed gone dry, its strip orange
  garden.beds[1 * 4 + 1].moisture = 88;
  garden.beds[2 * 4 + 1].moisture = 74;
  garden.beds[2 * 4 + 2].moisture = 52;
  const state = baseState({ t: 9.4, captions: true, standing: 14, dayInSeason: 6, player: { x: 604, y: 444, dir: 'up', walking: false, walkClock: 0, pouring: false } });
  state.orders = makeOrders(state, makeRng(4242), state.year * 48 + state.season * 8 + state.dayInSeason);
  return { state, garden, prompt: { bed: garden.beds[0 * 4 + 2], action: 'harvest' } };
}

/** Mid-pour: droplets from the spout and the bed's strip climbing. */
function wateringScene(seed) {
  const garden = emptyGardenWith(84, { sunbell: 2, rootbeet: 2, moonpea: 1 }, { Rootbeet: 2, Dawnwheat: 4 }, 4);
  const bed = sow(garden, 1, 1, 'sunbell', 0.44);
  bed.moisture = 78;
  sow(garden, 0, 0, 'rootbeet', 0.62);
  sow(garden, 0, 1, 'dawnwheat', 1);
  sow(garden, 1, 0, 'frostkale', 0.35);
  sow(garden, 1, 2, 'moonpea', 0.88);
  sow(garden, 2, 1, 'sunbell', 1);
  garden.beds[2 * 4 + 2].moisture = 26;
  garden.wateredToday = 3;
  const state = baseState({
    t: 11.2,
    standing: 9,
    minutes: DAY.startMinutes + 78 * 5,
    player: { x: 532, y: 378, dir: 'left', walking: false, walkClock: 0, pouring: true },
    toasts: [{ text: 'Watered the Sunbell \u00b7 soil 36% \u2192 78%', life: 1.6, rise: 0.1, tone: 'rgba(143,208,232,0.8)' }],
  });
  state.orders = makeOrders(state, makeRng(99), state.year * 48 + state.season * 8 + state.dayInSeason);
  return { state, garden, prompt: { bed, action: 'water' }, water: { x: 512, y: 352, dir: -1 } };
}

/** The pick: ripe crops glowing, the basket filling, sparkles in the air. */
function harvestScene(seed) {
  const garden = emptyGardenWith(142, { sunbell: 1, rootbeet: 1, moonpea: 2, frostkale: 1 }, { Honeygourd: 2, Emberpepper: 3, Moonpea: 4, Dawnwheat: 3 }, 3);
  sow(garden, 0, 1, 'emberpepper', 1);
  sow(garden, 0, 2, 'honeygourd', 1);
  sow(garden, 1, 0, 'moonpea', 1, 1);
  sow(garden, 1, 1, 'moonpea', 1);
  sow(garden, 1, 2, 'glowcap', 1);
  sow(garden, 1, 3, 'dawnwheat', 1);
  sow(garden, 2, 0, 'sunbell', 0.5);
  sow(garden, 2, 2, 'frostkale', 1);
  garden.harvestedToday = 5;
  const state = baseState({
    t: 12.6,
    standing: 17,
    minutes: DAY.startMinutes + 74 * 8,
    player: { x: 626, y: 312, dir: 'up', walking: false, walkClock: 0, pouring: false },
    toasts: [{ text: 'Harvested 2 \u00d7 Honeygourd', life: 1.6, rise: 0.1, tone: 'rgba(166,224,122,0.85)' }],
  });
  state.orders = makeOrders(state, makeRng(7), state.year * 48 + state.season * 8 + state.dayInSeason);
  return { state, garden, prompt: { bed: garden.beds[0 * 4 + 1], action: 'harvest' }, sparkle: { x: 626, y: 246 } };
}

/** Last light: the lamps come on, the ripe beds glow, the almanac still reads. */
function duskScene(seed) {
  const garden = emptyGardenWith(118, { sunbell: 2, rootbeet: 3, frostkale: 2 }, { Honeygourd: 1, Rootbeet: 6, Moonpea: 3 }, 2);
  sow(garden, 0, 0, 'emberpepper', 0.86);
  sow(garden, 0, 1, 'honeygourd', 1);
  sow(garden, 0, 2, 'moonpea', 1);
  sow(garden, 0, 3, 'glowcap', 1);
  sow(garden, 1, 0, 'frostkale', 0.62);
  sow(garden, 1, 1, 'rootbeet', 1);
  sow(garden, 1, 2, 'sunbell', 1);
  sow(garden, 1, 3, 'dawnwheat', 1);
  sow(garden, 2, 0, 'emberpepper', 0.4);
  sow(garden, 2, 2, 'moonpea', 0.72);
  garden.beds[2 * 4 + 3].moisture = 26;
  sow(garden, 2, 3, 'frostkale', 0.55);
  garden.harvestedToday = 6;
  const summary = {
    rows: [
      { bed: garden.beds[0], cropId: 'emberpepper', name: 'Emberpepper', before: 2, after: 3, dry: false, moistureAfter: 68, moistureBefore: 86 },
      { bed: garden.beds[1], cropId: 'honeygourd', name: 'Honeygourd', before: 3, after: 3, dry: true, moistureAfter: 22, moistureBefore: 40 },
      { bed: garden.beds[2], cropId: 'moonpea', name: 'Moonpea', before: 3, after: 4, dry: false, moistureAfter: 60, moistureBefore: 78 },
      { bed: garden.beds[5], cropId: 'frostkale', name: 'Frostkale', before: 2, after: 3, dry: false, moistureAfter: 74, moistureBefore: 90 },
      { bed: garden.beds[6], cropId: 'rootbeet', name: 'Rootbeet', before: 4, after: 4, dry: false, moistureAfter: 58, moistureBefore: 76 },
      { bed: garden.beds[7], cropId: 'sunbell', name: 'Sunbell', before: 4, after: 4, dry: true, moistureAfter: 26, moistureBefore: 44 },
    ],
    turn: { seasonChanged: false, season: 'Summer', day: 4 },
  };
  const state = baseState({
    t: 15.5,
    standing: 21,
    dayInSeason: 8,
    minutes: DAY.endMinutes - 92,
    weather: 'clear',
    forecast: ['drizzle', 'overcast', 'clear'],
    player: { x: 532, y: 510, dir: 'up', walking: false, walkClock: 0, pouring: false },
    toasts: [{ text: 'Dusk \u00b7 6 picked, 9 ripe for tomorrow', life: 1.6, rise: 0.1, tone: 'rgba(240,199,94,0.8)' }],
  });
  state.orders = makeOrders(state, makeRng(31), state.year * 48 + state.season * 8 + state.dayInSeason);
  return { state, garden, summary };
}

const SCENES = {
  cover: coverScene,
  watering: wateringScene,
  harvest: harvestScene,
  dusk: duskScene,
};

export function buildScene(name) {
  const build = SCENES[name] ?? coverScene;
  return build(0);
}

export const SCENE_NAMES = Object.keys(SCENES);
