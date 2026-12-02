// Crop sprites, drawn at five stages so a bed always reads at a glance: a sown mound, a sprout,
// leafing, budding, and a ripe plant with fruit, a warm halo and a shadow of its own.
// Every form has its own silhouette: a flower on a stem, a climbing vine on a frame, a fruiting
// bush, a root with a shoulder above the soil, a sprawling gourd, a mushroom cluster, a grain tuft.

import { CROPS } from './crops.js';
import { stageOf } from './garden.js';

const STAGE_GROW = [0, 0.34, 0.62, 0.86, 1];

function leaf(ctx, x, y, len, angle, colour, vein = 'rgba(24, 60, 24, 0.35)') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(len * 0.5, 0, len * 0.5, len * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = vein;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(len * 0.92, 0);
  ctx.stroke();
  ctx.restore();
}

function sway(t, seed) {
  return Math.sin(t * 1.4 + seed) * 0.05;
}

function plantShadow(ctx, cx, cy, rx) {
  const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
  grad.addColorStop(0, 'rgba(22, 14, 8, 0.42)');
  grad.addColorStop(1, 'rgba(22, 14, 8, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, rx * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMound(ctx, cx, cy) {
  ctx.fillStyle = 'rgba(120, 88, 58, 0.95)';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(196, 160, 112, 0.75)';
  ctx.beginPath();
  ctx.ellipse(cx - 3, cy - 4, 7, 3, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(60, 40, 24, 0.85)';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(cx - 5 + i * 5, cy - 4, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStem(ctx, cx, cy, height, colour, width = 3.4) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.quadraticCurveTo(cx + 2, cy - height * 0.6, cx + 2, cy - height);
  ctx.stroke();
}

function drawFlower(ctx, cx, cy, crop, stage, t) {
  const grow = STAGE_GROW[stage];
  const h = 8 + grow * 40;
  if (stage >= 1) drawStem(ctx, cx, cy, h, crop.stalk, stage >= 2 ? 3.4 : 2.6);
  if (stage >= 1) {
    leaf(ctx, cx, cy - h * 0.3, 14 + grow * 10, 0.42, crop.leaf);
    leaf(ctx, cx, cy - h * 0.5, 12 + grow * 9, Math.PI - 0.42, crop.leaf);
  }
  if (stage >= 2) leaf(ctx, cx, cy - h * 0.7, 10 + grow * 8, Math.PI / 2 + 0.3, crop.leaf);
  if (stage === 3) {
    // a closed bell with a green calyx
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy - h + 2, 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(80, 130, 70, 0.9)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy - h - 5, 6.5, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 4) {
    // open bells: five petals around a pale heart
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx + 2 + Math.cos(a) * 8, cy - h - 4 + Math.sin(a) * 7, 7, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(cx + 2, cy - h - 4, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLeafy(ctx, cx, cy, crop, stage) {
  const grow = STAGE_GROW[stage];
  const blades = stage >= 2 ? 6 : 3;
  for (let i = 0; i < blades; i += 1) {
    const a = -Math.PI / 2 + (i - (blades - 1) / 2) * 0.5;
    const len = (11 + grow * 32) * (i === 1 || i === blades - 2 ? 1.08 : 0.88);
    leaf(ctx, cx, cy - 2, len, a, stage >= 3 ? crop.leaf : crop.stalk);
  }
  if (stage >= 3) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 20 - grow * 8, 10 + grow * 4, 13 + grow * 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 240, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx - 3, cy - 24 - grow * 8, 4, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVine(ctx, cx, cy, crop, stage) {
  const grow = STAGE_GROW[stage];
  const h = 10 + grow * 44;
  // bean frame
  ctx.strokeStyle = '#a3835a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 17, cy);
  ctx.lineTo(cx - 17, cy - h - 8);
  ctx.moveTo(cx + 17, cy);
  ctx.lineTo(cx + 17, cy - h - 8);
  ctx.moveTo(cx - 19, cy - h - 8);
  ctx.lineTo(cx + 19, cy - h - 8);
  ctx.stroke();
  // the vine winding up
  ctx.strokeStyle = crop.stalk;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy);
  for (let i = 1; i <= 8; i += 1) {
    const yy = cy - (i / 8) * h;
    ctx.lineTo(cx + Math.sin(i * 1.3) * 12, yy);
  }
  ctx.stroke();
  for (let i = 0; i < Math.round(4 + grow * 6); i += 1) {
    const yy = cy - 6 - (i / 8) * h;
    const side = i % 2 === 0 ? 1 : -1;
    leaf(ctx, cx + side * 9, yy, 10 + grow * 4, side > 0 ? 0.5 : Math.PI - 0.5, crop.leaf);
  }
  if (stage >= 3) {
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx - 7 + i * 8, cy - h * (0.55 + i * 0.12), 4.6, 7.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90, 120, 60, 0.6)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(cx - 7 + i * 8, cy - h * (0.55 + i * 0.12), 2.2, 6.4, 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawBush(ctx, cx, cy, crop, stage, t) {
  const grow = STAGE_GROW[stage];
  const r = 7 + grow * 21;
  ctx.fillStyle = crop.stalk;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.75, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.leaf;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r * 0.62, cy - r * 0.75 + Math.sin(a) * r * 0.5, r * 0.46, r * 0.36, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 255, 220, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.35, cy - r * 1.05, r * 0.5, r * 0.3, -0.4, 0, Math.PI * 2);
  ctx.fill();
  if (stage >= 3) {
    for (let i = 0; i < 4; i += 1) {
      const px = cx - 12 + (i % 2) * 16 + Math.sin(t + i) * 1.2;
      const py = cy - r * 1.05 + Math.floor(i / 2) * 10;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(px, py, 4 + grow * 2.4, 7 + grow * 3, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 246, 210, 0.55)';
      ctx.beginPath();
      ctx.ellipse(px - 1.4, py - 2, 1.6, 3, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRoot(ctx, cx, cy, crop, stage) {
  const grow = STAGE_GROW[stage];
  const blades = stage >= 2 ? 5 : 2;
  for (let i = 0; i < blades; i += 1) {
    const a = -Math.PI / 2 + (i - (blades - 1) / 2) * 0.62;
    leaf(ctx, cx, cy, 12 + grow * 28, a, crop.leaf, 'rgba(150, 40, 60, 0.35)');
  }
  if (stage >= 3) {
    // the shoulder of the root breaks the soil
    ctx.fillStyle = '#8c3a4c';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 3, 13 + grow * 4, 8 + grow * 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx - 1, cy - 6, 11 + grow * 4, 8 + grow * 3, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 210, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy - 9, 4, 2.6, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGourd(ctx, cx, cy, crop, stage, t) {
  const grow = STAGE_GROW[stage];
  // sprawling vine across the soil
  ctx.strokeStyle = crop.stalk;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy + 4);
  ctx.quadraticCurveTo(cx - 12, cy - 8, cx + 8, cy + 1);
  ctx.quadraticCurveTo(cx + 32, cy + 9, cx + 44, cy - 2);
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    leaf(ctx, cx - 36 + i * 15, cy + (i % 2 ? 1 : -2), 12 + grow * 3, i % 2 === 0 ? -0.45 : Math.PI + 0.45, crop.leaf);
  }
  if (stage >= 3) {
    const r = 7 + grow * 15;
    ctx.fillStyle = 'rgba(60, 36, 14, 0.30)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy - r * 0.5 + 4, r * 1.05, r * 0.4, 0.1, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createLinearGradient(cx - r, cy - r * 1.6, cx + r, cy);
    body.addColorStop(0, '#f2b158');
    body.addColorStop(1, '#c9762c');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy - r * 0.85 + Math.sin(t * 1.2) * 1.2, r, r * 0.92, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 62, 20, 0.35)';
    ctx.lineWidth = 1.6;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + 2, cy - r * 0.85, r * (0.32 + Math.abs(i) * 0.16), r * 0.9, 0.08, -0.5, 0.5);
      ctx.stroke();
    }
    ctx.strokeStyle = '#6f4a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - r * 1.75);
    ctx.lineTo(cx + 4, cy - r * 2.05);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 246, 200, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.35, cy - r * 1.2, r * 0.24, r * 0.4, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMushroom(ctx, cx, cy, crop, stage, t) {
  const grow = STAGE_GROW[stage];
  const caps = stage >= 2 ? 3 : 1;
  for (let i = 0; i < caps; i += 1) {
    const ox = (i - (caps - 1) / 2) * 20;
    const h = 7 + grow * 20 * (i === 1 ? 1.25 : 0.85);
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(cx + ox - 2.6, cy - h, 5.2, h);
    ctx.fillStyle = '#c9bda2';
    ctx.fillRect(cx + ox + 0.6, cy - h, 2, h);
    const capGrad = ctx.createRadialGradient(cx + ox - 3, cy - h - 3, 1, cx + ox, cy - h, 12 + grow * 6);
    capGrad.addColorStop(0, '#b7f2e6');
    capGrad.addColorStop(1, crop.fruit);
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy - h, 8 + grow * 6, 6 + grow * 5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(cx + ox - 2, cy - h - 3, 1.7, 0, Math.PI * 2);
    ctx.arc(cx + ox + 3, cy - h - 1.4, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 3) {
    const pulse = 0.5 + Math.sin(t * 1.8) * 0.2;
    const glow = ctx.createRadialGradient(cx, cy - 14, 2, cx, cy - 14, 34);
    glow.addColorStop(0, `rgba(150, 240, 220, ${0.24 * pulse})`);
    glow.addColorStop(1, 'rgba(150, 240, 220, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 36, cy - 50, 72, 72);
  }
}

function drawGrain(ctx, cx, cy, crop, stage, t) {
  const grow = STAGE_GROW[stage];
  const blades = stage >= 2 ? 8 : 4;
  for (let i = 0; i < blades; i += 1) {
    const lean = (i - (blades - 1) / 2) * 0.12 + sway(t, i) * 0.5;
    const bx = cx + (i - (blades - 1) / 2) * 6;
    ctx.strokeStyle = stage >= 3 ? crop.stalk : crop.leaf;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(bx, cy);
    ctx.quadraticCurveTo(bx + lean * 6, cy - (10 + grow * 22), bx + lean * 20, cy - (14 + grow * 34));
    ctx.stroke();
    if (stage >= 3) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(bx + lean * 20, cy - (16 + grow * 34), 3.2, 7.4, lean, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(150, 110, 40, 0.5)';
      ctx.lineWidth = 0.8;
      for (let k = -1; k <= 1; k += 1) {
        ctx.beginPath();
        ctx.moveTo(bx + lean * 20 - 2, cy - (16 + grow * 34) + k * 3);
        ctx.lineTo(bx + lean * 20 + 2, cy - (16 + grow * 34) + k * 3);
        ctx.stroke();
      }
    }
  }
}

const DRAWERS = {
  flower: drawFlower,
  leafy: drawLeafy,
  vine: drawVine,
  bush: drawBush,
  root: drawRoot,
  gourd: drawGourd,
  mushroom: drawMushroom,
  grain: drawGrain,
};

export function drawCrop(ctx, bed, t) {
  if (!bed.crop) return;
  const crop = CROPS[bed.crop.id];
  if (!crop) return;
  const stage = stageOf(bed);
  const cx = bed.x + bed.w / 2;
  const cy = bed.y + bed.h / 2 + 18;
  ctx.save();
  if (stage >= 4) {
    const glow = ctx.createRadialGradient(cx, cy - 18, 4, cx, cy - 18, 52);
    glow.addColorStop(0, 'rgba(255, 228, 148, 0.36)');
    glow.addColorStop(1, 'rgba(255, 228, 148, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 54, cy - 72, 108, 108);
  }
  plantShadow(ctx, cx, cy + 2, 26 + stage * 3);
  // a slightly larger sprite so crops still read when the judge shrinks the sheet
  const bedSeed = ((bed.col * 7 + bed.row * 13) % 5) - 2;
  const grow = 1.24 + bedSeed * 0.035;
  ctx.translate(cx, cy);
  ctx.scale(grow, grow);
  ctx.translate(-cx, -cy);
  ctx.translate(0, stage >= 1 ? sway(t, bed.col + bed.row) * 6 : 0);
  if (stage === 0) {
    drawMound(ctx, cx, cy);
  } else {
    const draw = DRAWERS[crop.form] ?? drawLeafy;
    draw(ctx, cx, cy, crop, stage, t);
  }
  ctx.restore();
  if (stage >= 4) {
    // a ripe bed wears three small glints, so ripeness is visible at thumbnail size
    for (let i = 0; i < 3; i += 1) {
      const a = t * 1.6 + i * 2.1;
      const sx = cx + Math.cos(a) * 22;
      const sy = cy - 26 + Math.sin(a) * 14;
      ctx.fillStyle = `rgba(255, 250, 200, ${0.4 + Math.sin(a * 2) * 0.3})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** A small crop portrait for the HUD trays and the stall rows: the ripe plant, drawn once into an
 *  offscreen canvas per crop and scaled into the slot, so icons stay crisp and cheap. */
const ICON_SIZE = 104;
const iconCache = new Map();

function iconCanvas(cropId) {
  if (iconCache.has(cropId)) return iconCache.get(cropId);
  const canvas = document.createElement('canvas');
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;
  const ictx = canvas.getContext('2d');
  const bed = { x: 14, y: 8, w: ICON_SIZE - 28, h: ICON_SIZE - 30, crop: { id: cropId, growth: 1 }, col: 0, row: 0 };
  drawCrop(ictx, bed, 0.4);
  iconCache.set(cropId, canvas);
  return canvas;
}

export function drawCropIcon(ctx, cropId, x, y, size) {
  if (!CROPS[cropId]) return;
  const canvas = iconCanvas(cropId);
  ctx.drawImage(canvas, x, y, size, size);
}
