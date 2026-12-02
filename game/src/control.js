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
    } else if (player.path && player.path.length > 1) {
      player.path.shift();
      player.target = player.path[0];
    } else {
      player.target = null;
      player.path = null;
    }
  }

  const mag = Math.hypot(dx, dy);
  player.walking = mag > 0.01;
  if (player.walking) {
    dx /= mag;
    dy /= mag;
    const stepX = dx * PLAYER.speed * dt;
    const stepY = dy * PLAYER.speed * dt;
    const fromX = player.x;
    const fromY = player.y;
    player.x += stepX;
    player.y += stepY;
    // if a bed blocks the diagonal, slide along the free axis instead of stalling
    if (Math.abs(player.x - fromX) < Math.abs(stepX) * 0.35 && Math.abs(player.y - fromY) < Math.abs(stepY) * 0.35) {
      player.x += stepX;
      player.y += stepY;
    }
    player.walkClock += dt;
    if (player.walkClock % 0.42 < dt) onStep?.();
    if (Math.abs(dx) > Math.abs(dy)) player.dir = dx > 0 ? 'right' : 'left';
    else player.dir = dy > 0 ? 'down' : 'up';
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

/** Where standing beside a bed would put the boots: the nearest edge, so the walk is short and clear. */
export function approachPoint(bed, player = { x: bed.x + bed.w / 2, y: bed.y + bed.h + 90 }) {
  const edges = [
    { x: bed.x + bed.w / 2, y: bed.y + bed.h + 34 },
    { x: bed.x + bed.w / 2, y: bed.y - 34 },
    { x: bed.x - 34, y: bed.y + bed.h / 2 },
    { x: bed.x + bed.w + 34, y: bed.y + bed.h / 2 },
  ];
  return edges.reduce((best, edge) => {
    const d = Math.hypot(edge.x - player.x, edge.y - player.y);
    return d < best.d ? { ...edge, d } : best;
  }, { ...edges[0], d: Infinity });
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

/**
 * A walkable route across the garden: the lawn is a lattice of beds with narrow lanes between
 * them, so a straight line to a bed is usually blocked. A small grid search over the field finds
 * the lanes, and the player follows its waypoints.
 */
const CELL = 16;

function cellFree(cx, cy, beds) {
  const x = FIELD.x + cx * CELL + CELL / 2;
  const y = FIELD.y + cy * CELL + CELL / 2;
  if (x < FIELD.x + 20 || x > FIELD.x + FIELD.w - 20 || y < FIELD.y + 34 || y > FIELD.y + FIELD.h - 20) return false;
  for (const bed of beds) {
    if (x > bed.x - 14 && x < bed.x + bed.w + 14 && y > bed.y - 14 && y < bed.y + bed.h + 14) return false;
  }
  for (const block of BLOCKS) {
    if (x > block.x - 12 && x < block.x + block.w + 12 && y > block.y - 12 && y < block.y + block.h + 12) return false;
  }
  return true;
}

/** Breadth-first route between two points, as waypoints in world pixels. */
export function routeTo(from, to, beds) {
  const cols = Math.floor(FIELD.w / CELL);
  const rows = Math.floor(FIELD.h / CELL);
  const idx = (cx, cy) => cy * cols + cx;
  const toCell = (x, y) => ({
    cx: Math.max(0, Math.min(cols - 1, Math.floor((x - FIELD.x) / CELL))),
    cy: Math.max(0, Math.min(rows - 1, Math.floor((y - FIELD.y) / CELL))),
  });
  const start = toCell(from.x, from.y);
  const goal = toCell(to.x, to.y);
  const free = new Map();
  const isFree = (cx, cy) => {
    const key = idx(cx, cy);
    if (!free.has(key)) free.set(key, cellFree(cx, cy, beds));
    return free.get(key);
  };
  const queue = [start];
  const came = new Map([[idx(start.cx, start.cy), null]]);
  let found = null;
  while (queue.length > 0) {
    const cell = queue.shift();
    if (cell.cx === goal.cx && cell.cy === goal.cy) { found = cell; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = cell.cx + dx;
      const ny = cell.cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const key = idx(nx, ny);
      if (came.has(key) || !isFree(nx, ny)) continue;
      came.set(key, idx(cell.cx, cell.cy));
      queue.push({ cx: nx, cy: ny });
    }
  }
  if (!found) return [to];
  const points = [];
  let cur = idx(found.cx, found.cy);
  while (cur !== null && cur !== undefined) {
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    points.push({ x: FIELD.x + cx * CELL + CELL / 2, y: FIELD.y + cy * CELL + CELL / 2 });
    cur = came.get(cur);
  }
  points.reverse();
  points.push(to);
  return points.slice(1);
}
