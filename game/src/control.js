// The player's hands and feet: walking, facing, the bed under the boots, and what a press of
// E does there. Kept apart from the drawing so the rules stay readable.

import { FIELD, PLACES, PLAYER } from './config.js';
import { CROPS } from './crops.js';
import { actionAt, harvest, plant, water, isRipe } from './garden.js';

export function createPlayer() {
  return {
    x: PLAYER.startX,
    y: PLAYER.startY,
    dir: 'right',
    walking: false,
    walkClock: 0,
    pouring: false,
    pourTime: 0,
    target: null,
  };
}

const BLOCKS = [
  { ...PLACES.cottage, pad: 6 },
  { ...PLACES.well, pad: 4 },
  { ...PLACES.stall, pad: 4 },
  { ...PLACES.bench, pad: 2 },
];

function circleRect(x, y, r, rect) {
  const cx = Math.max(rect.x - (rect.pad ?? 0), Math.min(x, rect.x + rect.w + (rect.pad ?? 0)));
  const cy = Math.max(rect.y - (rect.pad ?? 0), Math.min(y, rect.y + rect.h + (rect.pad ?? 0)));
  return Math.hypot(x - cx, y - cy) < r;
}

function resolve(x, y, r, rect) {
  const left = rect.x - (rect.pad ?? 0);
  const right = rect.x + rect.w + (rect.pad ?? 0);
  const top = rect.y - (rect.pad ?? 0);
  const bottom = rect.y + rect.h + (rect.pad ?? 0);
  const cx = Math.max(left, Math.min(x, right));
  const cy = Math.max(top, Math.min(y, bottom));
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.hypot(dx, dy) || 0.001;
  if (dist >= r) return { x, y };
  const push = (r - dist) / dist;
  return { x: x + dx * push, y: y + dy * push };
}

export function movePlayer(player, dt, axisX, axisY, beds, onStep) {
  let dx = axisX;
  let dy = axisY;

  if (player.target && !dx && !dy) {
    const tx = player.target.x - player.x;
    const ty = player.target.y - player.y;
    const dist = Math.hypot(tx, ty);
    if (dist > 6) {
      dx = tx / dist;
      dy = ty / dist;
    } else {
      player.target = null;
    }
  }

  const mag = Math.hypot(dx, dy);
  player.walking = mag > 0.01;
  if (player.walking) {
    dx /= mag;
    dy /= mag;
    player.x += dx * PLAYER.speed * dt;
    player.y += dy * PLAYER.speed * dt;
    player.walkClock += dt;
    if (player.walkClock % 0.42 < dt) onStep?.();
    if (Math.abs(dx) > Math.abs(dy)) player.dir = dx > 0 ? 'right' : 'left';
    else player.dir = dy > 0 ? 'down' : 'up';
    if (player.target && Math.hypot(player.target.x - player.x, player.target.y - player.y) > 400) player.target = null;
  }

  // keep inside the field
  player.x = Math.max(FIELD.x + 18, Math.min(FIELD.x + FIELD.w - 18, player.x));
  player.y = Math.max(FIELD.y + 26, Math.min(FIELD.y + FIELD.h - 16, player.y));

  for (const block of BLOCKS) {
    const p = resolve(player.x, player.y, PLAYER.radius, block);
    player.x = p.x;
    player.y = p.y;
  }
  for (const bed of beds) {
    if (!circleRect(player.x, player.y, PLAYER.radius, bed)) continue;
    const p = resolve(player.x, player.y, PLAYER.radius, bed);
    player.x = p.x;
    player.y = p.y;
  }
}

/** Distance from the player to a bed's near edge. */
export function distanceToBed(player, bed) {
  const cx = Math.max(bed.x, Math.min(player.x, bed.x + bed.w));
  const cy = Math.max(bed.y, Math.min(player.y, bed.y + bed.h));
  return Math.hypot(player.x - cx, player.y - cy);
}

export function nearestBed(player, beds) {
  let best = null;
  let bestDist = Infinity;
  for (const bed of beds) {
    const d = distanceToBed(player, bed);
    if (d < bestDist) {
      bestDist = d;
      best = bed;
    }
  }
  return bestDist <= PLAYER.reach + 26 ? { bed: best, distance: bestDist } : { bed: null, distance: bestDist };
}

export function bedAtPoint(x, y, beds) {
  return beds.find((bed) => x >= bed.x - 10 && x <= bed.x + bed.w + 10 && y >= bed.y - 10 && y <= bed.y + bed.h + 16) ?? null;
}

/** Where standing beside a bed would put the boots, for a click-to-walk. */
export function approachPoint(bed) {
  return { x: bed.x + bed.w / 2, y: bed.y + bed.h + 40 };
}

export function faceBed(player, bed) {
  const dx = bed.x + bed.w / 2 - player.x;
  const dy = bed.y + bed.h / 2 - player.y;
  if (Math.abs(dx) > Math.abs(dy)) player.dir = dx > 0 ? 'right' : 'left';
  else player.dir = dy > 0 ? 'down' : 'up';
}

/**
 * Acts on a bed the way its state allows: sow when empty, water while it grows, pick when ripe.
 * Returns the garden's own note so the toast can repeat it word for word.
 */
export function actOnBed(garden, bed, state) {
  if (!bed) return { ok: false, note: 'Nothing within reach' };
  const action = actionAt(garden, bed);
  let result;
  if (action === 'harvest') {
    result = harvest(garden, bed);
    if (result.ok) {
      result.fx = 'sparkle';
      result.cropName = CROPS[bed.crop?.id]?.name;
    }
  } else if (action === 'water' || action === 'water-empty') {
    result = water(garden, bed);
    if (result.ok) result.fx = 'water';
  } else {
    result = plant(garden, bed);
    if (result.ok) result.fx = 'soil';
  }
  result.action = action;
  result.bed = bed;
  return result;
}

export function refillAtWell(player) {
  const { x, y, w, h } = PLACES.well;
  return Math.hypot(player.x - (x + w / 2), player.y - (y + h / 2)) < 96;
}

export function atStall(player) {
  const { x, y, w, h } = PLACES.stall;
  return Math.hypot(player.x - (x + w / 2), player.y - (y + h / 2)) < 130;
}

export function ripeCount(beds) {
  return beds.filter((bed) => isRipe(bed)).length;
}

export function bedCentre(bed) {
  return { x: bed.x + bed.w / 2, y: bed.y + bed.h / 2 };
}
