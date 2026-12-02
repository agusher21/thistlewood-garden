// The garden itself: twelve beds of soil, the crops in them, moisture that carries from one
// morning to the next, compost that builds with every harvest, and the day's roster of work.

import { BEDS } from './config.js';
import { CROPS, STAGE_AT, seasonMultipliers } from './crops.js';
import { seasonName, advanceCalendar, weatherInfo, makeRng, isFairDay } from './seasons.js';

export function createBeds() {
  return BEDS.map((bed, index) => ({
    ...bed,
    moisture: index % 3 === 0 ? 46 : 62,
    compost: index % 4 === 0 ? 2 : 1,
    crop: null,
    lastFamily: null,
    rotation: 0,
  }));
}

export function emptyGarden() {
  return {
    beds: createBeds(),
    coins: 42,
    seeds: { sunbell: 4, rootbeet: 3, dawnwheat: 2 },
    harvest: {},
    canWater: 6,
    selectedSeed: 'sunbell',
    wateredToday: 0,
    harvestedToday: 0,
  };
}

export function cropAt(bed) {
  return bed.crop ? CROPS[bed.crop.id] : null;
}

/** Which drawn stage a crop is in, 0 sown .. 4 ripe. */
export function stageOf(bed) {
  if (!bed.crop) return -1;
  const g = bed.crop.growth;
  for (let i = STAGE_AT.length - 1; i >= 0; i -= 1) {
    if (g >= STAGE_AT[i]) return i;
  }
  return 0;
}

export function isRipe(bed) {
  return Boolean(bed.crop) && bed.crop.growth >= 1;
}

export function canPlant(garden, bed) {
  return !bed.crop && (garden.seeds[garden.selectedSeed] ?? 0) > 0;
}

/** Sows the selected seed; returns a note for the toast. */
export function plant(garden, bed) {
  const id = garden.selectedSeed;
  const crop = CROPS[id];
  if (!crop) return { ok: false, note: 'No seed chosen' };
  if (bed.crop) return { ok: false, note: 'That bed is taken' };
  if ((garden.seeds[id] ?? 0) <= 0) return { ok: false, note: `No ${crop.name} seed left` };
  garden.seeds[id] -= 1;
  const family = crop.form;
  // rotation: a new family in the same soil grows faster, the same family again tires it
  if (bed.lastFamily === null) bed.rotation = 0;
  else bed.rotation = bed.lastFamily === family ? -1 : 1;
  bed.crop = { id, growth: 0.02, moisture: bed.moisture, dryDays: 0, harvests: 0, family };
  bed.moisture = Math.max(bed.moisture, 40);
  return { ok: true, note: `${crop.name} sown`, kind: 'plant' };
}

/** Pours one measure from the can; returns whether water actually landed. */
export function water(garden, bed) {
  if (garden.canWater <= 0) return { ok: false, note: 'The can is empty \u2014 fill it at the well' };
  if (bed.moisture >= 96) return { ok: false, note: 'This bed is already soaked' };
  garden.canWater -= 1;
  garden.wateredToday += 1;
  bed.moisture = Math.min(100, bed.moisture + 42);
  if (bed.crop) bed.crop.moisture = bed.moisture;
  return { ok: true, note: bed.crop ? `Watered the ${CROPS[bed.crop.id].name}` : 'Watered the bare soil', kind: 'water', amount: 42 };
}

/** Takes a ripe crop; a regrowing crop is cut back to budding instead of cleared. */
export function harvest(garden, bed) {
  if (!bed.crop) return { ok: false, note: 'Nothing to pick here' };
  const crop = CROPS[bed.crop.id];
  if (bed.crop.growth < 1) return { ok: false, note: `The ${crop.name} is still ${['sown', 'a sprout', 'leafing', 'budding'][stageOf(bed)] ?? 'growing'}` };
  const bonus = bed.compost >= 2 ? 1 : 0;
  const amount = crop.yield + bonus;
  bed.crop.harvests += 1;
  garden.harvest[crop.name] = (garden.harvest[crop.name] ?? 0) + amount;
  garden.harvestedToday += amount;
  bed.compost = Math.max(0, bed.compost - 0.5);
  bed.lastFamily = crop.form;
  if (crop.regrow) {
    bed.crop.growth = 0.62;
    bed.moisture = Math.max(20, bed.moisture - 18);
    return { ok: true, note: `Picked ${amount} \u00d7 ${crop.name} \u2014 the vine sets more`, kind: 'harvest', crop: bed.crop.id, amount };
  }
  bed.crop = null;
  bed.moisture = Math.max(18, bed.moisture - 22);
  bed.compost = Math.min(3, bed.compost + 0.25);
  return { ok: true, note: `Harvested ${amount} \u00d7 ${crop.name}`, kind: 'harvest', crop: crop.name, amount };
}

/** The best thing to do at a bed right now, for the prompt above it. */
export function actionAt(garden, bed) {
  if (!bed.crop) return (garden.seeds[garden.selectedSeed] ?? 0) > 0 ? 'plant' : 'plant-none';
  if (bed.crop.growth >= 1) return 'harvest';
  return garden.canWater > 0 ? 'water' : 'water-empty';
}

/**
 * The night closes: every crop drinks, grows or stalls, moisture falls back, the calendar
 * turns. Returns the roster the summary card shows.
 */
export function closeDay(garden, state, rng) {
  const season = seasonName(state);
  const weather = weatherInfo(state);
  const rows = [];
  for (const bed of garden.beds) {
    const before = bed.crop ? stageOf(bed) : -1;
    const moistureBefore = bed.moisture;
    if (bed.crop) {
      const crop = CROPS[bed.crop.id];
      const mul = seasonMultipliers(bed.crop.id, season);
      bed.moisture = Math.max(0, bed.moisture - crop.thirst * 16 - 6);
      const dry = bed.moisture < 32;
      const rotation = bed.rotation === 1 ? 1.2 : bed.rotation === -1 ? 0.85 : 1;
      const step = (1 / crop.growDays) * mul.growth * weather.growth * (0.9 + bed.compost * 0.08) * rotation * (dry ? 0.34 : 1);
      bed.crop.growth = Math.min(1, bed.crop.growth + step);
      bed.crop.dryDays = dry ? bed.crop.dryDays + 1 : 0;
      rows.push({
        bed,
        cropId: bed.crop.id,
        name: crop.name,
        before,
        after: stageOf(bed),
        dry,
        grewTo: bed.crop.growth,
        moistureBefore,
        moistureAfter: bed.moisture,
      });
    } else {
      bed.moisture = Math.max(0, bed.moisture - 8);
    }
    if (weather.rain > 0) bed.moisture = Math.min(100, bed.moisture + weather.rain);
    if (bed.crop) bed.crop.moisture = bed.moisture;
  }
  const turn = advanceCalendar(state, rng);
  garden.wateredToday = 0;
  garden.harvestedToday = 0;
  return { rows, turn };
}

/** Selling at the stall: every basket crop goes for its price in the season it is sold in. */
export function sellHarvest(garden, state) {
  const season = seasonName(state);
  let total = 0;
  const sold = [];
  const fair = isFairDay(state) ? 1.8 : 1;
  for (const [name, count] of Object.entries(garden.harvest)) {
    if (count <= 0) continue;
    const id = Object.keys(CROPS).find((key) => CROPS[key].name === name);
    if (!id) continue;
    const crop = CROPS[id];
    const price = Math.round(crop.sell * seasonMultipliers(id, season).price * fair);
    total += price * count;
    sold.push({ name, count, price });
  }
  garden.harvest = {};
  garden.coins += total;
  return { total, sold };
}

/** The stall's tray: in-season seeds, sold at list price. */
export function buySeed(garden, state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, note: 'No such seed' };
  const price = Math.max(2, Math.round(crop.seedCost * (seasonMultipliers(cropId, seasonName(state)).inSeason ? 1 : 1.15)));
  if (garden.coins < price) return { ok: false, note: 'Not enough coin' };
  garden.coins -= price;
  garden.seeds[cropId] = (garden.seeds[cropId] ?? 0) + 1;
  return { ok: true, note: `Bought ${crop.name} seed`, price };
}

export function freshRng(state) {
  return makeRng(1000 + state.year * 977 + state.season * 131 + state.dayInSeason * 17);
}
