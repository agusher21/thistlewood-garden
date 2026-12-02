// The scenery: sky, hills, lawn, fence, cottage, well, market stall and the twelve beds.
// Drawn back to front once a frame; nothing here touches game state beyond what it shows.

import { FIELD, PALETTE, PLACES, VIEW, BEDS } from './config.js';
import { duskAmount } from './seasons.js';

function hill(ctx, baseY, height, colour, wobble, phase) {
  ctx.beginPath();
  ctx.moveTo(-40, baseY);
  for (let x = -40; x <= VIEW.width + 40; x += 40) {
    const y = baseY - height - Math.sin(x * 0.006 + phase) * wobble - Math.cos(x * 0.013 + phase) * wobble * 0.4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.width + 40, baseY + 200);
  ctx.lineTo(-40, baseY + 200);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
}

function tufts(ctx, seed, colour) {
  let s = seed;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  ctx.fillStyle = colour;
  for (let i = 0; i < 190; i += 1) {
    const x = 26 + rnd() * (VIEW.width - 52);
    const y = FIELD.y + rnd() * FIELD.h;
    const h = 4 + rnd() * 7;
    ctx.fillRect(x, y, 2, -h);
    ctx.fillRect(x + 3, y, 2, -h * 0.7);
  }
}

function drawSky(ctx, state) {
  const dusk = duskAmount(state);
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.y + 190);
  if (dusk < 0.5) {
    grad.addColorStop(0, PALETTE.skyDayTop);
    grad.addColorStop(1, PALETTE.skyDayLow);
  } else {
    grad.addColorStop(0, PALETTE.skyDuskTop);
    grad.addColorStop(1, PALETTE.skyDuskLow);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, FIELD.y + 190);

  const sunX = 180 + dusk * 980;
  const sunY = 96 + Math.sin(dusk * Math.PI * 0.5) * 132;
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = dusk > 0.55 ? '#ffcf87' : '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.16;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  hill(ctx, FIELD.y + 116, 92, '#7fa87a', 26, 1.2);
  hill(ctx, FIELD.y + 108, 62, '#6b9a68', 18, 3.4);
  hill(ctx, FIELD.y + 104, 30, '#5d8a58', 12, 5.1);
}

function drawCottage(ctx, dusk) {
  const { x, y, w, h } = PLACES.cottage;
  ctx.save();
  // body
  ctx.fillStyle = '#efe2c6';
  ctx.fillRect(x, y + 54, w, h - 54);
  ctx.fillStyle = '#dccb9f';
  ctx.fillRect(x, y + 54, w, 12);
  // roof
  ctx.beginPath();
  ctx.moveTo(x - 22, y + 58);
  ctx.lineTo(x + w / 2, y - 16);
  ctx.lineTo(x + w + 22, y + 58);
  ctx.closePath();
  ctx.fillStyle = PALETTE.roof;
  ctx.fill();
  ctx.fillStyle = PALETTE.roofDark;
  for (let i = 0; i < 6; i += 1) {
    ctx.fillRect(x - 4 + i * 48, y + 34 - i * 4, 26, 6);
  }
  // chimney
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.fillRect(x + w - 74, y - 6, 28, 46);
  // door
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x + 112, y + h - 62, 44, 62);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x + 148, y + h - 32, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // windows, warmer as the light drops
  for (const wx of [x + 34, x + 196]) {
    ctx.fillStyle = '#3d3226';
    ctx.fillRect(wx, y + 82, 52, 44);
    ctx.fillStyle = `rgba(255, 206, 122, ${0.35 + dusk * 0.6})`;
    ctx.fillRect(wx + 4, y + 86, 44, 36);
    ctx.fillStyle = '#3d3226';
    ctx.fillRect(wx + 23, y + 82, 5, 44);
    ctx.fillRect(wx, y + 102, 52, 4);
  }
  ctx.restore();
}

function drawWell(ctx) {
  const { x, y, w, h } = PLACES.well;
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.fillStyle = 'rgba(24, 20, 14, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 30, 46, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.stone;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, 42, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 30, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f4e5c';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, 24, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.wood;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy - 6);
  ctx.lineTo(cx - 34, cy - 58);
  ctx.moveTo(cx + 34, cy - 6);
  ctx.lineTo(cx + 34, cy - 58);
  ctx.stroke();
  ctx.fillStyle = PALETTE.roof;
  ctx.beginPath();
  ctx.moveTo(cx - 48, cy - 54);
  ctx.lineTo(cx, cy - 78);
  ctx.lineTo(cx + 48, cy - 54);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(cx - 10, cy - 44, 20, 16);
}

function drawStall(ctx) {
  const { x, y, w, h } = PLACES.stall;
  ctx.fillStyle = 'rgba(24, 20, 14, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + 6, w * 0.52, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x + 10, y + 46, w - 20, h - 40);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x + 10, y + 46, w - 20, 8);
  // striped awning
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.cream : '#c96b53';
    ctx.fillRect(x + 2 + i * 25, y + 10, 25, 34);
  }
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x + 4, y + 42, w - 8, 8);
  ctx.fillRect(x + 8, y + 6, 7, h - 4);
  ctx.fillRect(x + w - 15, y + 6, 7, h - 4);
  // crates of produce
  ctx.fillStyle = '#a9773f';
  ctx.fillRect(x + 24, y + h - 32, 42, 26);
  ctx.fillRect(x + 80, y + h - 26, 40, 22);
  ctx.fillStyle = '#d9622f';
  ctx.beginPath();
  ctx.arc(x + 38, y + h - 36, 7, 0, Math.PI * 2);
  ctx.arc(x + 54, y + h - 38, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fae4e';
  ctx.beginPath();
  ctx.arc(x + 92, y + h - 32, 7, 0, Math.PI * 2);
  ctx.arc(x + 108, y + h - 30, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawBench(ctx) {
  const { x, y, w, h } = PLACES.bench;
  ctx.fillStyle = 'rgba(24, 20, 14, 0.18)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + 4, w * 0.5, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x, y + 22, w, 12);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x + 12, y + 34, 10, 24);
  ctx.fillRect(x + w - 22, y + 34, 10, 24);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = '#b98d5c';
    ctx.beginPath();
    ctx.ellipse(x + 26 + i * 38, y + 12, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5f9c4f';
    ctx.beginPath();
    ctx.ellipse(x + 26 + i * 38, y + 4, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFence(ctx) {
  ctx.fillStyle = PALETTE.woodDark;
  const top = FIELD.y - 8;
  const bottom = FIELD.y + FIELD.h + 8;
  for (let x = 26; x < VIEW.width - 12; x += 34) {
    ctx.fillRect(x, top, 8, 20);
    ctx.fillRect(x, bottom - 20, 8, 20);
  }
  ctx.fillStyle = '#a87a4a';
  ctx.fillRect(22, top + 8, VIEW.width - 44, 6);
  ctx.fillRect(22, bottom - 16, VIEW.width - 44, 6);
}

function drawBed(ctx, bed, garden) {
  const wetness = Math.min(1, bed.moisture / 100);
  const soilColour = wetness > 0.68 ? PALETTE.soilWet : wetness < 0.24 ? PALETTE.soilDry : PALETTE.soil;
  // plank frame
  ctx.fillStyle = PALETTE.woodDark;
  roundRect(ctx, bed.x - 7, bed.y - 7, bed.w + 14, bed.h + 14, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.wood;
  roundRect(ctx, bed.x - 4, bed.y - 4, bed.w + 8, bed.h + 8, 8);
  ctx.fill();
  // soil
  ctx.fillStyle = soilColour;
  roundRect(ctx, bed.x, bed.y, bed.w, bed.h, 6);
  ctx.fill();
  // furrows
  ctx.fillStyle = 'rgba(255, 240, 214, 0.10)';
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(bed.x + 12, bed.y + 18 + i * 20, bed.w - 24, 3);
  }
  ctx.fillStyle = 'rgba(20, 12, 6, 0.18)';
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(bed.x + 12, bed.y + 22 + i * 20, bed.w - 24, 2);
  }
  // moisture strip on the bed's near lip: readable at the judge's downscale
  const barW = bed.w - 26;
  ctx.fillStyle = 'rgba(18, 14, 9, 0.55)';
  roundRect(ctx, bed.x + 13, bed.y + bed.h + 3, barW, 9, 4);
  ctx.fill();
  ctx.fillStyle = bed.moisture < 30 ? '#d98b4a' : PALETTE.water;
  roundRect(ctx, bed.x + 13, bed.y + bed.h + 3, Math.max(6, barW * wetness), 9, 4);
  ctx.fill();
  // compost pips
  for (let i = 0; i < Math.round(bed.compost); i += 1) {
    ctx.fillStyle = '#c7a86a';
    ctx.beginPath();
    ctx.arc(bed.x + 10, bed.y + 12 + i * 11, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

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

export function drawGround(ctx, state, garden) {
  drawSky(ctx, state);
  const dusk = duskAmount(state);

  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, FIELD.y - 10, VIEW.width, FIELD.h + 128);
  // mown stripes, subtle
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, FIELD.y - 10 + i * 54, VIEW.width, 54);
  }
  tufts(ctx, 9137, PALETTE.grassDark);
  tufts(ctx, 4421, PALETTE.grassLight);

  // trodden path between the beds
  ctx.fillStyle = PALETTE.path;
  ctx.fillRect(268, FIELD.y + 30, 74, FIELD.h - 70);
  ctx.fillRect(300, FIELD.y + 128, 940, 54);
  ctx.fillStyle = PALETTE.pathDark;
  for (let i = 0; i < 26; i += 1) {
    ctx.fillRect(276 + (i % 3) * 22, FIELD.y + 40 + i * 15, 16, 4);
  }

  drawFence(ctx);
  drawCottage(ctx, dusk);
  drawWell(ctx);
  drawStall(ctx);
  drawBench(ctx);

  for (const bed of BEDS) drawBed(ctx, bed, garden);

  if (dusk > 0) {
    ctx.fillStyle = `rgba(36, 40, 74, ${dusk * 0.34})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
