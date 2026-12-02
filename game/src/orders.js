// Market orders: the village's standing requests for the stall. Each morning brings three, each
// naming a crop, a count, a purse and a deadline; delivering one pays more than the open market,
// which is the reason to grow a crop the season does not favour.

import { CROPS, CROP_ORDER } from './crops.js';

const BUYERS = ['Miller Alder', 'Widow Fenn', 'The Bell Inn', 'Sister Maud', 'Cooper Bell', 'The School', 'Farmer Odo'];
const REASONS = [
  'for the harvest supper',
  'for a wedding pie',
  'for the inn\u2019s table',
  'for the school\u2019s soup',
  'for a neighbour\u2019s birthday',
  'to pickle before the frost',
];

function pick(list, rng) {
  return list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
}

/**
 * Three orders for the morning. A crop in season is asked for in bulk at a modest premium; a crop
 * out of season is asked for in small number at a fat premium, which is the gamble worth taking.
 */
export function makeOrders(state, rng, day) {
  const season = state.season;
  const orders = [];
  const used = new Set();
  for (let i = 0; i < 3; i += 1) {
    let id = pick(CROP_ORDER, rng);
    let guard = 0;
    while (used.has(id) && guard < 12) {
      id = pick(CROP_ORDER, rng);
      guard += 1;
    }
    used.add(id);
    const crop = CROPS[id];
    const inSeason = crop.seasons.includes(state.season);
    const count = inSeason ? 3 + Math.floor(rng() * 4) : 1 + Math.floor(rng() * 3);
    const base = crop.sell * count;
    const premium = (inSeason ? 1.25 : 1.7) * (state.dayInSeason === 8 ? 1.3 : 1);
    const reward = Math.max(6, Math.round(base * premium));
    const due = (day ?? 0) + 1 + Math.floor(rng() * 2);
    orders.push({
      id: `order-${state.season}-${state.dayInSeason}-${i}`,
      cropId: id,
      cropName: crop.name,
      count,
      reward,
      due,
      buyer: pick(BUYERS, rng),
      reason: pick(REASONS, rng),
      inSeason,
      done: false,
    });
  }
  return orders;
}

/** Delivers any order the basket can fill; returns the paid ones. */
export function deliverOrders(garden, orders) {
  const paid = [];
  for (const order of orders) {
    if (order.done) continue;
    const have = garden.harvest[order.cropName] ?? 0;
    if (have < order.count) continue;
    garden.harvest[order.cropName] = have - order.count;
    garden.coins += order.reward;
    order.done = true;
    paid.push(order);
  }
  return paid;
}

/** An order past its day is struck off when the morning comes. */
export function expireOrders(orders, day) {
  for (const order of orders) {
    if (!order.done) order.expired = order.due < day;
  }
  return orders.filter((order) => !order.expired);
}

export function orderValue(order) {
  return order.reward;
}
