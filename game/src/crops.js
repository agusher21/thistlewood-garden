// The crop catalogue: what each seed costs, how long it takes, what it pays, and which
// season it loves. Seven crops with different schedules so planting now is always a trade.

export const STAGE_NAMES = ['Sown', 'Sprout', 'Leafing', 'Budding', 'Ripe'];

// form shapes the plant drawing: root pushes leaves up, vine climbs a frame, gourd swells low.
export const CROPS = {
  dawnwheat: {
    name: 'Dawnwheat',
    form: 'grain',
    growDays: 1,
    seedCost: 4,
    sell: 9,
    seasons: ['Spring', 'Summer'],
    thirst: 0.5,
    yield: 2,
    stalk: '#d8b25e',
    leaf: '#b9973f',
    fruit: '#f0d78a',
    blurb: 'A day from seed to sheaf. Thin coin, but it never leaves a bed idle.',
  },
  sunbell: {
    name: 'Sunbell',
    form: 'flower',
    growDays: 2,
    seedCost: 8,
    sell: 17,
    seasons: ['Spring', 'Summer'],
    thirst: 1,
    yield: 2,
    stalk: '#4c8646',
    leaf: '#5f9c4f',
    fruit: '#f2c53d',
    blurb: 'Bells that open in the heat. Two days, and worth the wait in its season.',
  },
  rootbeet: {
    name: 'Rootbeet',
    form: 'root',
    growDays: 3,
    seedCost: 10,
    sell: 26,
    seasons: ['Spring', 'Autumn'],
    thirst: 0.6,
    yield: 1,
    stalk: '#4f8a45',
    leaf: '#6aa856',
    fruit: '#b0435a',
    blurb: 'Patient and sturdy: three days for a heavy root that sells in any weather.',
  },
  moonpea: {
    name: 'Moonpea',
    form: 'vine',
    growDays: 2,
    seedCost: 14,
    sell: 13,
    seasons: ['Spring', 'Autumn'],
    thirst: 1.3,
    yield: 3,
    regrow: 1,
    stalk: '#5c9350',
    leaf: '#77b45f',
    fruit: '#c9e08a',
    blurb: 'A vine that keeps giving: pick it and it sets new pods the next day.',
  },
  emberpepper: {
    name: 'Emberpepper',
    form: 'bush',
    growDays: 4,
    seedCost: 16,
    sell: 46,
    seasons: ['Summer'],
    thirst: 1.5,
    yield: 2,
    stalk: '#3f7a3f',
    leaf: '#4f9350',
    fruit: '#d94f2b',
    blurb: 'Thirsty and slow, and only happy in high summer. The garden\u2019s payday.',
  },
  frostkale: {
    name: 'Frostkale',
    form: 'leafy',
    growDays: 3,
    seedCost: 9,
    sell: 24,
    seasons: ['Autumn', 'Winter'],
    thirst: 0.4,
    yield: 2,
    stalk: '#3f6f57',
    leaf: '#5e8f74',
    fruit: '#9fc6a4',
    blurb: 'Sweetens after a cold night. The crop that carries the garden into winter.',
  },
  honeygourd: {
    name: 'Honeygourd',
    form: 'gourd',
    growDays: 5,
    seedCost: 20,
    sell: 68,
    seasons: ['Summer', 'Autumn'],
    thirst: 1.1,
    yield: 1,
    stalk: '#4a7d3e',
    leaf: '#69a24f',
    fruit: '#e39a3c',
    blurb: 'Five days of bed, one splendid gourd. Plant it early or not at all.',
  },
  glowcap: {
    name: 'Glowcap',
    form: 'mushroom',
    growDays: 3,
    seedCost: 12,
    sell: 30,
    seasons: ['Autumn', 'Winter'],
    thirst: 0.8,
    yield: 3,
    stalk: '#c9c0a8',
    leaf: '#a79c86',
    fruit: '#7fd6c6',
    blurb: 'Lights the bed at dusk. Pays a little more on a wet day.',
  },
};

export const CROP_ORDER = ['dawnwheat', 'sunbell', 'rootbeet', 'moonpea', 'emberpepper', 'frostkale', 'honeygourd', 'glowcap'];

// Seeds the stall keeps in its tray this season: the in-season catalogue plus cheap filler.
export function stockForSeason(season) {
  return CROP_ORDER.filter((id) => CROPS[id].seasons.includes(season) || id === 'dawnwheat' || id === 'rootbeet');
}

// A crop in its own season grows a quarter faster and sells for half again.
export function seasonMultipliers(cropId, season) {
  const crop = CROPS[cropId];
  if (!crop) return { growth: 1, price: 1, inSeason: false };
  const inSeason = crop.seasons.includes(season);
  return inSeason ? { growth: 1.25, price: 1.5, inSeason } : { growth: 0.72, price: 0.8, inSeason };
}

// How far along a 0..1 growth bar each drawn stage begins.
export const STAGE_AT = [0, 0.18, 0.42, 0.72, 1];
