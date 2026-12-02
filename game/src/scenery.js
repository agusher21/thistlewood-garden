// Cached scenery layers: the lawn, tufts, wall and path never change during a day, so they are
// drawn once into an offscreen canvas and blitted, which keeps the frame cheap enough for 60 fps
// while leaving the sky, buildings, plants and weather live.

import { FIELD, PALETTE, VIEW } from './config.js';

let lawnLayer = null;
let soilCache = new Map();

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** The lawn: base green, tonal patches, mown stripes, grass blades, clover and wildflowers. */
export function getLawnLayer() {
  if (lawnLayer) return lawnLayer;
  const canvas = document.createElement('canvas');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, FIELD.y - 10, VIEW.width, FIELD.h + 128);

  const patches = [
    [180, 220, 240, 120, 'rgba(255, 246, 200, 0.10)'],
    [780, 300, 320, 150, 'rgba(28, 60, 26, 0.13)'],
    [420, 520, 300, 110, 'rgba(255, 246, 200, 0.07)'],
    [1060, 520, 260, 120, 'rgba(28, 60, 26, 0.10)'],
  ];
  for (const [x, y, rx, ry, colour] of patches) {
    const grad = ctx.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
    grad.addColorStop(0, colour);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  }
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.028)';
    ctx.fillRect(0, FIELD.y - 10 + i * 50, VIEW.width, 50);
  }
  const rnd = seeded(9137);
  for (let i = 0; i < 240; i += 1) {
    const x = 26 + rnd() * (VIEW.width - 52);
    const y = FIELD.y + rnd() * (FIELD.h + 60);
    const h = 4 + rnd() * 8;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(86, 124, 63, 0.55)' : 'rgba(136, 178, 102, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 1, y - h * 0.6, x + (rnd() - 0.5) * 5, y - h);
    ctx.stroke();
  }
  for (let i = 0; i < 46; i += 1) {
    const x = 40 + rnd() * (VIEW.width - 90);
    const y = FIELD.y + 40 + rnd() * (FIELD.h + 40);
    if (x > 360 && x < 1080 && y > 200 && y < 560) continue;
    ctx.fillStyle = ['#f6f0cf', '#f0cf7a', '#dfe8f2'][i % 3];
    ctx.beginPath();
    ctx.arc(x, y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  lawnLayer = canvas;
  return canvas;
}

/** One bed's soil, cached per moisture bucket so 12 beds cost one blit each instead of 60 shapes. */
export function getSoilLayer(bed, bucket) {
  const key = `${bed.col}-${bed.row}-${bucket}-${Math.round(bed.compost)}`;
  if (soilCache.has(key)) return soilCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = bed.w;
  canvas.height = bed.h;
  const ctx = canvas.getContext('2d');
  const wetness = bucket / 4;

  const soil = ctx.createLinearGradient(0, 0, 0, bed.h);
  soil.addColorStop(0, wetness > 0.66 ? '#45301f' : '#66492f');
  soil.addColorStop(1, wetness > 0.66 ? '#3a271c' : wetness < 0.24 ? '#7b5a3d' : '#57402e');
  ctx.fillStyle = soil;
  ctx.fillRect(0, 0, bed.w, bed.h);

  for (let i = 0; i < 4; i += 1) {
    const fy = 14 + i * 17;
    ctx.fillStyle = 'rgba(255, 236, 200, 0.08)';
    ctx.beginPath();
    ctx.moveTo(8, fy);
    for (let px = 8; px <= bed.w - 8; px += 18) {
      ctx.quadraticCurveTo(px + 9, fy - 2.4 + ((px / 18) % 2), px + 18, fy);
    }
    ctx.lineTo(bed.w - 8, fy + 3);
    ctx.lineTo(8, fy + 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(22, 14, 8, 0.22)';
    ctx.beginPath();
    ctx.moveTo(8, fy + 4);
    for (let px = 8; px <= bed.w - 8; px += 18) {
      ctx.quadraticCurveTo(px + 9, fy + 2.4, px + 18, fy + 4);
    }
    ctx.lineTo(bed.w - 8, fy + 6);
    ctx.lineTo(8, fy + 6);
    ctx.fill();
  }
  const crumb = seeded(31 + bed.col * 7 + bed.row * 19);
  for (let i = 0; i < 34; i += 1) {
    const px = 5 + crumb() * (bed.w - 10);
    const py = 5 + crumb() * (bed.h - 10);
    ctx.fillStyle = crumb() > 0.55 ? 'rgba(150, 116, 80, 0.42)' : 'rgba(26, 16, 9, 0.30)';
    ctx.beginPath();
    ctx.ellipse(px, py, 1.2 + crumb() * 2.6, 1 + crumb() * 1.8, crumb() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (wetness > 0.72) {
    ctx.fillStyle = 'rgba(150, 210, 232, 0.10)';
    ctx.fillRect(0, 0, bed.w, bed.h);
  }
  soilCache.set(key, canvas);
  return canvas;
}

export function clearSoilCache() {
  soilCache = new Map();
}
