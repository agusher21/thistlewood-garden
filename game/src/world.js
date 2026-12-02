// The scenery: sky, hills, lawn, stone wall, cottage, well, stall, bench, lanterns and the
// twelve beds. Drawn back to front, with a warm sun from the upper left and a cool shadow side,
// so the garden has depth without a single image asset.

import { BEDS, FIELD, PALETTE, PLACES, VIEW } from './config.js';
import { getLawnLayer, getSoilLayer } from './scenery.js';
import { isFairDay } from './seasons.js';
import { duskAmount } from './seasons.js';

// ---- shared drawing helpers -------------------------------------------------------------

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillRound(ctx, x, y, w, h, r, colour) {
  ctx.fillStyle = colour;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
}

/** A soft contact shadow, drawn under anything that sits on the lawn. */
function groundShadow(ctx, x, y, rx, ry, alpha = 0.22) {
  const grad = ctx.createRadialGradient(x, y, 1, x, y, Math.max(rx, ry));
  grad.addColorStop(0, `rgba(24, 18, 10, ${alpha})`);
  grad.addColorStop(1, 'rgba(24, 18, 10, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---- sky -------------------------------------------------------------------------------

function drawSky(ctx, state) {
  const dusk = duskAmount(state);
  const horizon = FIELD.y + 150;
  const grad = ctx.createLinearGradient(0, 0, 0, horizon);
  if (dusk < 0.45) {
    grad.addColorStop(0, '#7fbfc4');
    grad.addColorStop(0.55, '#b9d8c6');
    grad.addColorStop(1, '#e8e6c4');
  } else {
    grad.addColorStop(0, '#40527a');
    grad.addColorStop(0.55, '#8f7f96');
    grad.addColorStop(1, '#e6b176');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, horizon);

  // sun: a disc, a halo and a few soft rays
  const sunX = 150 + dusk * 1020;
  const sunY = 90 + Math.sin(dusk * Math.PI * 0.55) * 150;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
  halo.addColorStop(0, dusk > 0.5 ? 'rgba(255, 206, 140, 0.55)' : 'rgba(255, 248, 210, 0.6)');
  halo.addColorStop(1, 'rgba(255, 240, 190, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
  ctx.fillStyle = dusk > 0.55 ? '#ffd191' : '#fff6cf';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();

  // clouds: three soft banks that drift very slowly
  const drift = (state.t * 4) % 1600;
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 460 + drift + 90) % 1600) - 160;
    const cy = 52 + i * 26;
    ctx.fillStyle = dusk > 0.45 ? 'rgba(214, 200, 210, 0.4)' : 'rgba(255, 253, 240, 0.72)';
    for (let p = 0; p < 4; p += 1) {
      const r = 26 + p * 9 - (p === 3 ? 12 : 0);
      ctx.beginPath();
      ctx.ellipse(cx + p * 34, cy + (p % 2) * 6, r, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // distant hedge and two hill layers
  ctx.fillStyle = '#8dae86';
  ctx.beginPath();
  ctx.moveTo(-20, FIELD.y + 62);
  for (let x = -20; x < VIEW.width + 40; x += 26) {
    ctx.quadraticCurveTo(x + 13, FIELD.y + 44, x + 26, FIELD.y + 62);
  }
  ctx.lineTo(VIEW.width + 40, FIELD.y + 150);
  ctx.lineTo(-20, FIELD.y + 150);
  ctx.fill();
  ctx.fillStyle = '#7ba273';
  ctx.beginPath();
  ctx.moveTo(-20, FIELD.y + 90);
  for (let x = -20; x < VIEW.width + 40; x += 34) {
    ctx.quadraticCurveTo(x + 17, FIELD.y + 74, x + 34, FIELD.y + 92);
  }
  ctx.lineTo(VIEW.width + 40, FIELD.y + 170);
  ctx.lineTo(-20, FIELD.y + 170);
  ctx.fill();
}

// ---- lawn ------------------------------------------------------------------------------

function drawLawn(ctx, state) {
  ctx.drawImage(getLawnLayer(), 0, 0);
  const dusk = duskAmount(state);
  if (dusk > 0) {
    ctx.fillStyle = `rgba(40, 44, 80, ${dusk * 0.22})`;
    ctx.fillRect(0, FIELD.y - 10, VIEW.width, FIELD.h + 128);
  }
}

// ---- the stone wall that frames the lawn ------------------------------------------------

function drawStoneWall(ctx) {
  const y = FIELD.y + FIELD.h + 8;
  const left = 26;
  const right = VIEW.width - 26;
  groundShadow(ctx, VIEW.width / 2, y + 14, VIEW.width * 0.5, 16, 0.18);
  ctx.fillStyle = '#bdb59f';
  roundRect(ctx, left, y, right - left, 22, 6);
  ctx.fill();
  const rnd = seeded(4242);
  let x = left + 4;
  while (x < right - 18) {
    const w = 22 + rnd() * 16;
    ctx.fillStyle = rnd() > 0.5 ? '#cfc7b0' : '#a9a28d';
    roundRect(ctx, x, y + 3, Math.min(w, right - x - 4), 16, 4);
    ctx.fill();
    x += w + 3;
  }
  ctx.fillStyle = 'rgba(255, 250, 232, 0.35)';
  ctx.fillRect(left + 2, y + 1, right - left - 4, 2);
  // flowers spilling over the top
  for (let i = 0; i < 26; i += 1) {
    const fx = left + 12 + i * ((right - left - 24) / 26);
    const lean = (i % 3) - 1;
    ctx.strokeStyle = '#4d7f3f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx, y + 2);
    ctx.quadraticCurveTo(fx + lean * 4, y - 8, fx + lean * 7, y - 16);
    ctx.stroke();
    ctx.fillStyle = ['#f2d16b', '#e58f6a', '#dfe4f0', '#e8a7c4'][i % 4];
    ctx.beginPath();
    ctx.arc(fx + lean * 7, y - 18, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- buildings and furniture -----------------------------------------------------------

function drawCottage(ctx, dusk) {
  const { x, y, w, h } = PLACES.cottage;
  groundShadow(ctx, x + w / 2, y + h + 6, w * 0.62, 22, 0.24);

  // stone plinth with courses
  ctx.fillStyle = '#d9cfae';
  ctx.fillRect(x, y + 54, w, h - 54);
  const rnd = seeded(77);
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      const sx = x + 6 + col * 30 + (row % 2) * 12;
      const sy = y + 60 + row * 24;
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255, 250, 232, 0.22)' : 'rgba(120, 104, 74, 0.14)';
      roundRect(ctx, sx, sy, 24 + rnd() * 6, 18, 3);
      ctx.fill();
    }
  }

  // roof: tiles, ridge, and the shadow it casts on the wall
  ctx.beginPath();
  ctx.moveTo(x - 26, y + 62);
  ctx.lineTo(x + w / 2, y - 20);
  ctx.lineTo(x + w + 26, y + 62);
  ctx.closePath();
  ctx.fillStyle = '#9d4f3b';
  ctx.fill();
  for (let i = 0; i < 7; i += 1) {
    const ly = y + 44 - i * 9;
    const inset = 12 + i * 3.2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(122, 58, 42, 0.85)' : 'rgba(180, 96, 72, 0.9)';
    ctx.beginPath();
    ctx.moveTo(x - 22 + inset, ly);
    ctx.lineTo(x + w / 2, ly - 14);
    ctx.lineTo(x + w + 22 - inset, ly);
    ctx.lineTo(x + w + 22 - inset - 10, ly + 7);
    ctx.lineTo(x + w / 2, ly - 5);
    ctx.lineTo(x - 22 + inset + 10, ly + 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(40, 22, 16, 0.35)';
  ctx.fillRect(x, y + 54, w, 8);

  // chimney, with smoke while the light is low
  ctx.fillStyle = '#a2917a';
  ctx.fillRect(x + w - 78, y - 14, 30, 54);
  ctx.fillStyle = '#8a7a64';
  ctx.fillRect(x + w - 82, y - 18, 38, 8);
  if (dusk > 0) {
    for (let i = 0; i < 3; i += 1) {
      const t = dusk + i * 0.18;
      ctx.globalAlpha = 0.18 * (1 - i * 0.25);
      ctx.fillStyle = '#efe6d2';
      ctx.beginPath();
      ctx.arc(x + w - 63 + Math.sin(t * 4) * 8, y - 26 - i * 22, 10 + i * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // door, step and a lamp beside it
  fillRound(ctx, x + 108, y + h - 66, 46, 66, 4, '#6a4529');
  ctx.fillStyle = '#7f5533';
  ctx.fillRect(x + 112, y + h - 62, 16, 58);
  ctx.fillStyle = '#e0c37a';
  ctx.beginPath();
  ctx.arc(x + 148, y + h - 34, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b3a891';
  ctx.fillRect(x + 102, y + h - 4, 58, 6);
  ctx.fillStyle = `rgba(255, 208, 130, ${0.25 + dusk * 0.7})`;
  ctx.beginPath();
  ctx.arc(x + 170, y + h - 58, 5, 0, Math.PI * 2);
  ctx.fill();

  // windows with glass, frame and flower box
  for (const wx of [x + 30, x + 196]) {
    ctx.fillStyle = '#4a3b2a';
    fillRound(ctx, wx, y + 84, 56, 48, 3, '#4a3b2a');
    const glow = `rgba(255, 214, 138, ${0.45 + dusk * 0.5})`;
    ctx.fillStyle = dusk > 0.25 ? glow : '#cfe2e8';
    ctx.fillRect(wx + 5, y + 89, 46, 38);
    ctx.fillStyle = 'rgba(90, 70, 50, 0.85)';
    ctx.fillRect(wx + 26, y + 89, 4, 38);
    ctx.fillRect(wx + 5, y + 106, 46, 4);
    fillRound(ctx, wx - 4, y + 130, 64, 12, 4, '#8a5f3c');
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = ['#e8a7c4', '#f2d16b', '#dfe4f0', '#e58f6a'][i];
      ctx.beginPath();
      ctx.arc(wx + 6 + i * 15, y + 128, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWell(ctx, dusk) {
  const { x, y, w, h } = PLACES.well;
  const cx = x + w / 2;
  const cy = y + h / 2;
  groundShadow(ctx, cx, cy + 34, 56, 18, 0.26);

  ctx.fillStyle = '#c6bfaa';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 14, 44, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // brick courses
  for (let i = 0; i < 4; i += 1) {
    ctx.strokeStyle = 'rgba(120, 112, 92, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6 + i * 6, 43 - i, 25 - i, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = '#a9a28d';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 34, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  const water = ctx.createRadialGradient(cx - 6, cy, 2, cx, cy + 2, 28);
  water.addColorStop(0, '#5b93ab');
  water.addColorStop(1, '#2f5265');
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 3, 26, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220, 244, 250, 0.30)';
  ctx.beginPath();
  ctx.ellipse(cx - 7, cy - 1, 9, 4, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // posts, roof and a bucket on a rope
  ctx.strokeStyle = '#7d5433';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy - 2);
  ctx.lineTo(cx - 34, cy - 58);
  ctx.moveTo(cx + 34, cy - 2);
  ctx.lineTo(cx + 34, cy - 58);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 52, cy - 56);
  ctx.lineTo(cx, cy - 84);
  ctx.lineTo(cx + 52, cy - 56);
  ctx.closePath();
  ctx.fillStyle = '#9d4f3b';
  ctx.fill();
  ctx.fillStyle = 'rgba(40, 22, 16, 0.3)';
  ctx.fillRect(cx - 46, cy - 56, 92, 6);
  ctx.strokeStyle = '#d9cba6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 54);
  ctx.lineTo(cx, cy - 34);
  ctx.stroke();
  fillRound(ctx, cx - 7, cy - 34, 14, 12, 3, '#8a6a44');
  if (dusk > 0) {
    ctx.fillStyle = `rgba(255, 206, 130, ${dusk * 0.22})`;
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 46, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStall(ctx) {
  const { x, y, w, h } = PLACES.stall;
  groundShadow(ctx, x + w / 2, y + h + 8, w * 0.56, 16, 0.24);
  ctx.fillStyle = '#8a5f3c';
  ctx.fillRect(x + 12, y + 50, w - 24, h - 44);
  ctx.fillStyle = '#6f4a2e';
  ctx.fillRect(x + 12, y + 50, w - 24, 7);
  // awning
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#f4e9cf' : '#c96b53';
    ctx.beginPath();
    ctx.moveTo(x + 2 + i * 25, y + 12);
    ctx.lineTo(x + 27 + i * 25, y + 12);
    ctx.lineTo(x + 27 + i * 25, y + 44);
    ctx.quadraticCurveTo(x + 14 + i * 25, y + 54, x + 2 + i * 25, y + 46);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(40, 22, 16, 0.28)';
  ctx.fillRect(x + 4, y + 46, w - 8, 6);
  ctx.fillStyle = '#6f4a2e';
  ctx.fillRect(x + 8, y + 8, 7, h - 6);
  ctx.fillRect(x + w - 15, y + 8, 7, h - 6);
  // hanging sign
  fillRound(ctx, x + 34, y + 54, w - 68, 22, 5, '#f4e9cf');
  ctx.fillStyle = '#6f4a2e';
  ctx.font = '700 13px "Trebuchet MS", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SEEDS', x + w / 2, y + 70);
  ctx.textAlign = 'left';
  // crates with produce
  const crates = [
    [x + 20, y + h - 36, 44, 30, '#d9622f'],
    [x + 76, y + h - 30, 42, 26, '#7fae4e'],
  ];
  for (const [cx, cy, cw, ch, colour] of crates) {
    fillRound(ctx, cx, cy, cw, ch, 4, '#a9773f');
    ctx.fillStyle = 'rgba(90, 60, 30, 0.35)';
    ctx.fillRect(cx + 3, cy + ch - 5, cw - 6, 3);
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(cx + 8 + (i % 2) * 18 + 4, cy + 8 + Math.floor(i / 2) * 9, 5.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBench(ctx) {
  const { x, y, w, h } = PLACES.bench;
  groundShadow(ctx, x + w / 2, y + h, w * 0.5, 12, 0.2);
  fillRound(ctx, x, y + 24, w, 12, 4, '#9a6b41');
  ctx.fillStyle = 'rgba(255, 244, 214, 0.25)';
  ctx.fillRect(x + 3, y + 25, w - 6, 2);
  fillRound(ctx, x + 12, y + 36, 10, 24, 3, '#6f4a2e');
  fillRound(ctx, x + w - 24, y + 36, 10, 24, 3, '#6f4a2e');
  for (let i = 0; i < 3; i += 1) {
    const px = x + 24 + i * 40;
    fillRound(ctx, px, y + 6, 26, 20, 5, '#b9865a');
    ctx.fillStyle = '#8a5f3c';
    ctx.fillRect(px + 2, y + 16, 22, 3);
    ctx.fillStyle = ['#5f9c4f', '#7fbe5c', '#5f9c4f'][i];
    ctx.beginPath();
    ctx.ellipse(px + 13, y + 2, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ['#f2d16b', '#e58f6a', '#dfe4f0'][i];
    ctx.beginPath();
    ctx.arc(px + 8, y - 1, 3, 0, Math.PI * 2);
    ctx.arc(px + 18, y + 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Bunting over the stall and a flag on the cottage roof: it is the harvest fair. */
function drawFairBunting(ctx, state) {
  if (!isFairDay(state)) return;
  const { stall, cottage } = PLACES;
  const left = stall.x - 26;
  const right = stall.x + stall.w + 12;
  const top = stall.y - 6;
  ctx.strokeStyle = '#8a5f3c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(left, top - 26);
  ctx.quadraticCurveTo((left + right) / 2, top + 4, right, top - 30);
  ctx.stroke();
  const flags = ['#c4553f', '#f2d16b', '#7fae4e', '#dfe4f0'];
  for (let i = 0; i < 8; i += 1) {
    const t = i / 7;
    const fx = left + (right - left) * t;
    const fy = top - 26 + Math.sin(t * Math.PI) * 26;
    ctx.fillStyle = flags[i % flags.length];
    ctx.beginPath();
    ctx.moveTo(fx - 5, fy);
    ctx.lineTo(fx + 5, fy);
    ctx.lineTo(fx, fy + 11);
    ctx.closePath();
    ctx.fill();
  }
  // a pennant on the cottage ridge
  ctx.strokeStyle = '#6f4a2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cottage.x + cottage.w / 2, cottage.y - 16);
  ctx.lineTo(cottage.x + cottage.w / 2, cottage.y - 54);
  ctx.stroke();
  ctx.fillStyle = '#c4553f';
  ctx.beginPath();
  ctx.moveTo(cottage.x + cottage.w / 2, cottage.y - 54);
  ctx.lineTo(cottage.x + cottage.w / 2 + 26, cottage.y - 47);
  ctx.lineTo(cottage.x + cottage.w / 2, cottage.y - 38);
  ctx.closePath();
  ctx.fill();
}

/** Lantern posts along the top of the lawn: dark by day, warm pools by dusk. */
function drawLanterns(ctx, dusk) {
  for (const lx of [352, 700, 1048]) {
    const baseY = FIELD.y + 26;
    groundShadow(ctx, lx, baseY + 4, 12, 5, 0.2);
    ctx.fillStyle = '#6f4a2e';
    ctx.fillRect(lx - 3.5, baseY - 44, 7, 46);
    fillRound(ctx, lx - 9, baseY - 58, 18, 16, 3, '#3c3126');
    ctx.fillStyle = `rgba(255, 214, 130, ${0.35 + dusk * 0.65})`;
    ctx.fillRect(lx - 6, baseY - 55, 12, 10);
    if (dusk > 0.05) {
      const glow = ctx.createRadialGradient(lx, baseY - 50, 4, lx, baseY - 50, 90);
      glow.addColorStop(0, `rgba(255, 206, 128, ${0.30 * dusk})`);
      glow.addColorStop(1, 'rgba(255, 206, 128, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 90, baseY - 140, 180, 180);
    }
  }
}

/** Three hens pecking by the cottage: the garden is lived in, not a diagram. */
function drawChickens(ctx, t) {
  const hens = [
    { x: 232, y: 356, phase: 0.0, body: '#f4ead2' },
    { x: 268, y: 392, phase: 1.7, body: '#d9944a' },
    { x: 214, y: 408, phase: 3.1, body: '#f4ead2' },
  ];
  for (const hen of hens) {
    const peck = Math.max(0, Math.sin(t * 2.2 + hen.phase)) ** 3;
    const bob = Math.sin(t * 5 + hen.phase) * 1.2;
    groundShadow(ctx, hen.x, hen.y + 2, 13, 5, 0.22);
    ctx.fillStyle = hen.body;
    ctx.beginPath();
    ctx.ellipse(hen.x, hen.y - 8 + bob, 11, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 232, 0.6)';
    ctx.beginPath();
    ctx.ellipse(hen.x - 2, hen.y - 11 + bob, 6, 3.4, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // head dips to peck
    const hx = hen.x + 8;
    const hy = hen.y - 12 + peck * 9 + bob;
    ctx.fillStyle = hen.body;
    ctx.beginPath();
    ctx.arc(hx, hy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f3a';
    ctx.beginPath();
    ctx.ellipse(hx, hy - 5, 3.4, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a23a';
    ctx.beginPath();
    ctx.moveTo(hx + 4, hy);
    ctx.lineTo(hx + 9, hy + 1.6);
    ctx.lineTo(hx + 4, hy + 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#33261c';
    ctx.beginPath();
    ctx.arc(hx + 1.6, hy - 1, 1.1, 0, Math.PI * 2);
    ctx.fill();
    // tail
    ctx.fillStyle = hen.body;
    ctx.beginPath();
    ctx.moveTo(hen.x - 9, hen.y - 12 + bob);
    ctx.lineTo(hen.x - 15, hen.y - 17 + bob);
    ctx.lineTo(hen.x - 10, hen.y - 6 + bob);
    ctx.closePath();
    ctx.fill();
    // legs
    ctx.strokeStyle = '#c99a4a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hen.x - 2, hen.y - 1);
    ctx.lineTo(hen.x - 3, hen.y + 3);
    ctx.moveTo(hen.x + 3, hen.y - 1);
    ctx.lineTo(hen.x + 4, hen.y + 3);
    ctx.stroke();
  }
}

/** A robin on the top rail and a few bees around the hive. */
function drawSmallLife(ctx, t) {
  const bird = { x: 566, y: FIELD.y - 12 };
  ctx.fillStyle = '#8a5f3c';
  ctx.beginPath();
  ctx.ellipse(bird.x, bird.y, 6, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c4553f';
  ctx.beginPath();
  ctx.arc(bird.x + 4.6, bird.y - 3.4, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a23a';
  ctx.beginPath();
  ctx.moveTo(bird.x + 8, bird.y - 3.6);
  ctx.lineTo(bird.x + 11.4, bird.y - 2.6);
  ctx.lineTo(bird.x + 8, bird.y - 1.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33261c';
  ctx.beginPath();
  ctx.arc(bird.x + 5.4, bird.y - 4.4, 1, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const ang = t * 1.6 + i * 1.7;
    const bx = 996 + Math.cos(ang) * (26 + i * 6);
    const by = 522 + Math.sin(ang * 1.3) * 16;
    ctx.fillStyle = 'rgba(232, 190, 60, 0.95)';
    ctx.beginPath();
    ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(40, 32, 18, 0.7)';
    ctx.fillRect(bx - 1, by - 0.6, 2, 1.2);
  }
}

/** A scarecrow, a hive, a wheelbarrow and a compost bin: the garden's own furniture. */
function drawGardenProps(ctx) {
  // scarecrow at the west end of the beds
  const sx = 330;
  const sy = 470;
  groundShadow(ctx, sx, sy + 46, 18, 7, 0.24);
  ctx.strokeStyle = '#8a5f3c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(sx, sy + 44);
  ctx.lineTo(sx, sy - 24);
  ctx.moveTo(sx - 26, sy - 6);
  ctx.lineTo(sx + 26, sy - 6);
  ctx.stroke();
  fillRound(ctx, sx - 16, sy - 18, 32, 28, 6, '#b54f3f');
  ctx.fillStyle = '#d9cba6';
  ctx.fillRect(sx - 18, sy - 2, 8, 18);
  ctx.fillRect(sx + 10, sy - 2, 8, 18);
  ctx.fillStyle = '#e6c98d';
  ctx.beginPath();
  ctx.arc(sx, sy - 32, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33261c';
  ctx.beginPath();
  ctx.arc(sx - 4, sy - 34, 1.8, 0, Math.PI * 2);
  ctx.arc(sx + 4, sy - 34, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#33261c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(sx, sy - 29, 5, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.fillStyle = '#8a5a37';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 44, 20, 5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(sx, sy - 49, 11, 8, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // beehive on a stand, south-east of the beds
  const hx = 996;
  const hy = 560;
  groundShadow(ctx, hx, hy + 4, 16, 6, 0.22);
  fillRound(ctx, hx - 12, hy - 6, 24, 8, 3, '#6f4a2e');
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#e0b25e' : '#cf9c48';
    ctx.beginPath();
    ctx.ellipse(hx, hy - 12 - i * 9, 15 - i * 1.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4a3b28';
  ctx.beginPath();
  ctx.arc(hx, hy - 34, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // wheelbarrow against the east wall
  const wx = 1046;
  const wy = 578;
  fillRound(ctx, wx - 22, wy - 22, 46, 20, 6, '#9a6b41');
  ctx.fillStyle = '#7d5433';
  ctx.fillRect(wx - 6, wy - 4, 4, 12);
  ctx.beginPath();
  ctx.arc(wx - 14, wy - 2, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#4a3b28';
  ctx.fill();
  ctx.fillStyle = '#5b8f4a';
  ctx.beginPath();
  ctx.ellipse(wx - 8, wy - 24, 14, 6, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

// ---- beds ------------------------------------------------------------------------------

function drawBed(ctx, bed) {
  const wetness = Math.min(1, bed.moisture / 100);
  groundShadow(ctx, bed.x + bed.w / 2, bed.y + bed.h + 10, bed.w * 0.55, 12, 0.2);
  // timber frame with a lit top edge
  fillRound(ctx, bed.x - 7, bed.y - 7, bed.w + 14, bed.h + 14, 10, '#654329');
  fillRound(ctx, bed.x - 4, bed.y - 4, bed.w + 8, bed.h + 8, 8, '#8a5f3c');
  ctx.fillStyle = 'rgba(255, 240, 206, 0.30)';
  ctx.fillRect(bed.x - 4, bed.y - 4, bed.w + 8, 3);
  // soil: a cached tile per moisture bucket, so a bed costs one blit
  const bucket = Math.max(0, Math.min(4, Math.round(bed.moisture / 25)));
  ctx.drawImage(getSoilLayer(bed, bucket), bed.x, bed.y);

  // state icons above the bed: a thirsty droplet, a ripe star
  const iconY = bed.y - 18;
  if (bed.moisture < 30) {
    ctx.fillStyle = 'rgba(30, 24, 17, 0.82)';
    ctx.beginPath();
    ctx.arc(bed.x + bed.w - 18, iconY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2924e';
    ctx.beginPath();
    ctx.moveTo(bed.x + bed.w - 18, iconY - 6);
    ctx.quadraticCurveTo(bed.x + bed.w - 12, iconY + 1, bed.x + bed.w - 18, iconY + 4);
    ctx.quadraticCurveTo(bed.x + bed.w - 24, iconY + 1, bed.x + bed.w - 18, iconY - 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 24, 17, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bed.x + bed.w - 23, iconY + 5);
    ctx.lineTo(bed.x + bed.w - 13, iconY - 5);
    ctx.stroke();
  } else if (bed.crop && bed.crop.growth >= 1) {
    ctx.fillStyle = 'rgba(30, 24, 17, 0.82)';
    ctx.beginPath();
    ctx.arc(bed.x + bed.w - 18, iconY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a6e07a';
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(bed.x + bed.w - 18 + Math.cos(a) * 5, iconY + Math.sin(a) * 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // rotation mark: green when the soil took a new family, amber when it is tiring of one
  if (bed.rotation !== 0) {
    const rx = bed.x + 12;
    const ry = bed.y + bed.h - 12;
    ctx.fillStyle = bed.rotation > 0 ? '#8fc472' : '#d98b4a';
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22301c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (bed.rotation > 0) {
      ctx.moveTo(rx, ry + 3);
      ctx.lineTo(rx, ry - 3);
      ctx.moveTo(rx - 3.2, ry - 0.2);
      ctx.lineTo(rx, ry - 3.4);
      ctx.lineTo(rx + 3.2, ry - 0.2);
    } else {
      ctx.moveTo(rx, ry - 3);
      ctx.lineTo(rx, ry + 3);
      ctx.moveTo(rx - 3.2, ry + 0.2);
      ctx.lineTo(rx, ry + 3.4);
      ctx.lineTo(rx + 3.2, ry + 0.2);
    }
    ctx.stroke();
  }

  // compost pips
  for (let i = 0; i < Math.round(bed.compost); i += 1) {
    ctx.fillStyle = '#d9bd7d';
    ctx.beginPath();
    ctx.arc(bed.x + 10, bed.y + 12 + i * 10, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- the frame -------------------------------------------------------------------------

export function drawGround(ctx, state, garden) {
  drawSky(ctx, state);
  drawLawn(ctx, state);
  drawStoneWall(ctx);
  drawCottage(ctx, duskAmount(state));
  drawWell(ctx, duskAmount(state));

  // path: warm packed earth from the gate to the beds
  ctx.fillStyle = '#b09a74';
  ctx.fillRect(268, FIELD.y + 20, 74, FIELD.h - 40);
  ctx.fillRect(286, FIELD.y + 130, 964, 52);
  ctx.fillStyle = 'rgba(255, 246, 224, 0.20)';
  ctx.fillRect(272, FIELD.y + 22, 6, FIELD.h - 44);
  const rnd = seeded(31337);
  for (let i = 0; i < 60; i += 1) {
    const px = 272 + rnd() * 66;
    const py = FIELD.y + 26 + rnd() * (FIELD.h - 60);
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(120, 96, 64, 0.35)' : 'rgba(240, 226, 196, 0.30)';
    ctx.beginPath();
    ctx.ellipse(px, py, 3 + rnd() * 4, 2 + rnd() * 2, rnd(), 0, Math.PI * 2);
    ctx.fill();
  }

  drawStall(ctx);
  drawBench(ctx);
  drawGardenProps(ctx);
  drawChickens(ctx, state.t);
  drawSmallLife(ctx, state.t);
  drawFairBunting(ctx, state);
  drawLanterns(ctx, duskAmount(state));
  for (const bed of garden.beds) drawBed(ctx, bed);

  // a deliberate colour grade: warm golden light falling from the upper left, cool teal in the
  // shadows, so the garden reads as one painted place rather than default web colours
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  const warm = ctx.createLinearGradient(0, 0, VIEW.width * 0.9, VIEW.height);
  warm.addColorStop(0, 'rgba(255, 214, 140, 0.55)');
  warm.addColorStop(0.5, 'rgba(255, 236, 190, 0.18)');
  warm.addColorStop(1, 'rgba(64, 96, 120, 0.35)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  const cool = ctx.createLinearGradient(0, VIEW.height * 0.35, VIEW.width, VIEW.height);
  cool.addColorStop(0, 'rgba(255, 250, 235, 1)');
  cool.addColorStop(1, 'rgba(196, 214, 226, 1)');
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();
  const vignette = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.34, VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.72);
  vignette.addColorStop(0, 'rgba(20, 16, 10, 0)');
  vignette.addColorStop(1, 'rgba(20, 16, 10, 0.30)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  if (duskAmount(state) > 0) {
    ctx.fillStyle = `rgba(36, 40, 74, ${duskAmount(state) * 0.26})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
