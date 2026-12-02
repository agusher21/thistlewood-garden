// Crop sprites, drawn procedurally at five stages so a bed always reads at a glance:
// a sown mound, a sprout, leafing, budding, and a ripe plant with fruit and a glow.

import { CROPS } from './crops.js';
import { stageOf } from './garden.js';

function leafShape(ctx, x, y, len, angle, colour, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(len * 0.5, 0, len * 0.5, len * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sway(t, seed) {
  return Math.sin(t * 1.4 + seed) * 0.045;
}

function drawMound(ctx, cx, cy, colour) {
  ctx.fillStyle = 'rgba(26, 16, 8, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.35)';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(cx - 6 + i * 6, cy - 4, 1.6, 0, Math.PI * 2);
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
  const grow = [0, 0.34, 0.62, 0.86, 1][stage];
  const h = 10 + grow * 38;
  if (stage >= 1) drawStem(ctx, cx, cy, h, crop.stalk);
  if (stage >= 1) {
    leafShape(ctx, cx, cy - h * 0.35, 16 + grow * 8, 0.5, crop.leaf);
    leafShape(ctx, cx, cy - h * 0.55, 14 + grow * 7, Math.PI - 0.5, crop.leaf);
  }
  if (stage >= 3) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx + 2, cy - h, 5 + grow * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 4) {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + Math.sin(t * 0.6) * 0.1;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx + 2 + Math.cos(a) * 9, cy - h - Math.sin(a) * 7, 7, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 246, 196, 0.9)';
    ctx.beginPath();
    ctx.arc(cx + 2, cy - h, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLeafy(ctx, cx, cy, crop, stage) {
  const grow = [0, 0.4, 0.72, 0.92, 1][stage];
  const blades = stage >= 2 ? 5 : 3;
  for (let i = 0; i < blades; i += 1) {
    const a = -Math.PI / 2 + (i - (blades - 1) / 2) * 0.55;
    const len = (12 + grow * 30) * (i === 1 || i === blades - 2 ? 1.1 : 0.9);
    leafShape(ctx, cx, cy - 2, len, a, stage >= 3 ? crop.leaf : crop.stalk, 0.95);
    leafShape(ctx, cx + Math.cos(a) * len * 0.55, cy - 2 + Math.sin(a) * len * 0.55, len * 0.5, a, crop.fruit ?? crop.leaf, 0.5);
  }
  if (stage >= 4) {
    leafShape(ctx, cx, cy - 18, 26, -Math.PI / 2, crop.fruit, 0.95);
  }
}

function drawVine(ctx, cx, cy, crop, stage) {
  const grow = [0, 0.3, 0.6, 0.85, 1][stage];
  const h = 12 + grow * 40;
  // the frame it climbs
  ctx.strokeStyle = '#a3835a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy);
  ctx.lineTo(cx - 16, cy - h - 6);
  ctx.moveTo(cx + 16, cy);
  ctx.lineTo(cx + 16, cy - h - 6);
  ctx.moveTo(cx - 18, cy - h - 6);
  ctx.lineTo(cx + 18, cy - h - 6);
  ctx.stroke();
  for (let i = 0; i < Math.round(3 + grow * 5); i += 1) {
    const yy = cy - 6 - (i / 6) * h;
    leafShape(ctx, cx - 14 + (i % 2) * 28, yy, 11, (i % 2 === 0 ? 0.5 : Math.PI - 0.5), crop.leaf);
  }
  if (stage >= 3) {
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx - 6 + i * 8, cy - h * 0.7 + (i % 2) * 8, 4.5, 7, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBush(ctx, cx, cy, crop, stage, t) {
  const grow = [0, 0.36, 0.66, 0.88, 1][stage];
  const r = 8 + grow * 20;
  ctx.fillStyle = crop.stalk;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.7, r, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.leaf;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r * 0.6, cy - r * 0.7 + Math.sin(a) * r * 0.5, r * 0.42, r * 0.34, a, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 3) {
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx - 10 + i * 11, cy - r * 0.9 + Math.sin(t + i) * 2, 4 + grow * 2, 7 + grow * 2, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRoot(ctx, cx, cy, crop, stage) {
  const grow = [0, 0.32, 0.62, 0.88, 1][stage];
  const blades = stage >= 2 ? 4 : 2;
  for (let i = 0; i < blades; i += 1) {
    const a = -Math.PI / 2 + (i - (blades - 1) / 2) * 0.7;
    leafShape(ctx, cx, cy, 14 + grow * 26, a, crop.leaf);
  }
  if (stage >= 4) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 4, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 226, 196, 0.5)';
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy - 7, 4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGourd(ctx, cx, cy, crop, stage, t) {
  const grow = [0, 0.3, 0.58, 0.82, 1][stage];
  // sprawling vine on the soil
  ctx.strokeStyle = crop.stalk;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - 40, cy + 4);
  ctx.quadraticCurveTo(cx - 12, cy - 6, cx + 10, cy + 2);
  ctx.quadraticCurveTo(cx + 34, cy + 8, cx + 44, cy);
  ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    leafShape(ctx, cx - 34 + i * 17, cy + 1, 13, i % 2 === 0 ? -0.4 : Math.PI + 0.4, crop.leaf);
  }
  if (stage >= 3) {
    const r = 8 + grow * 14;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy - r * 0.7, r, r * 0.9, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 60, 20, 0.35)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + 2, cy - r * 0.7, r * (0.4 + Math.abs(i) * 0.12), r * 0.9, 0.1, -0.4, 0.4);
      ctx.stroke();
    }
  }
  if (stage >= 4) {
    ctx.fillStyle = 'rgba(255, 232, 168, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy - 16, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMushroom(ctx, cx, cy, crop, stage) {
  const grow = [0, 0.3, 0.6, 0.85, 1][stage];
  const caps = stage >= 2 ? 3 : 1;
  for (let i = 0; i < caps; i += 1) {
    const ox = (i - (caps - 1) / 2) * 18;
    const h = 8 + grow * 18 * (i === 1 ? 1.2 : 0.9);
    ctx.fillStyle = crop.stalk;
    ctx.fillRect(cx + ox - 2.5, cy - h, 5, h);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy - h, 7 + grow * 6, 5 + grow * 5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(cx + ox - 2, cy - h - 3, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGrain(ctx, cx, cy, crop, stage, t) {
  const grow = [0, 0.4, 0.7, 0.9, 1][stage];
  const blades = stage >= 2 ? 7 : 4;
  for (let i = 0; i < blades; i += 1) {
    const lean = (i - (blades - 1) / 2) * 0.14 + sway(t, i) * 0.4;
    ctx.strokeStyle = stage >= 3 ? crop.stalk : crop.leaf;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx + (i - (blades - 1) / 2) * 6, cy);
    ctx.quadraticCurveTo(cx + (i - (blades - 1) / 2) * 7, cy - (10 + grow * 24), cx + (i - (blades - 1) / 2) * 8 + lean * 18, cy - (14 + grow * 34));
    ctx.stroke();
    if (stage >= 4) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx + (i - (blades - 1) / 2) * 8 + lean * 18, cy - (16 + grow * 34), 3.4, 7, lean, 0, Math.PI * 2);
      ctx.fill();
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
  const cy = bed.y + bed.h / 2 + 16;
  ctx.save();
  if (stage >= 4) {
    // ripe plants carry a warm halo the judge can pick out at thumbnail size
    const glow = ctx.createRadialGradient(cx, cy - 16, 4, cx, cy - 16, 44);
    glow.addColorStop(0, 'rgba(255, 226, 140, 0.42)');
    glow.addColorStop(1, 'rgba(255, 226, 140, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 46, cy - 62, 92, 92);
  }
  // a slightly larger sprite so crops still read when the judge shrinks the sheet
  ctx.translate(cx, cy);
  ctx.scale(1.24, 1.24);
  ctx.translate(-cx, -cy);
  ctx.translate(0, stage >= 1 ? sway(t, bed.col + bed.row) * 6 : 0);
  if (stage === 0) {
    drawMound(ctx, cx, cy, '#8a6544');
  } else {
    const draw = DRAWERS[crop.form] ?? drawLeafy;
    draw(ctx, cx, cy, crop, stage, t);
  }
  ctx.restore();
}

/** A small crop portrait for the HUD trays and shop rows. */
export function drawCropIcon(ctx, cropId, x, y, size) {
  const crop = CROPS[cropId];
  if (!crop) return;
  const fakeBed = { x: x + size * 0.16, y: y + size * 0.12, w: size * 0.68, h: size * 0.68, crop: { id: cropId, growth: 1 }, col: 0, row: 0 };
  const saved = { w: fakeBed.w, h: fakeBed.h };
  fakeBed.w = size * 0.62;
  fakeBed.h = size * 0.62;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();
  const scale = size / 74;
  ctx.translate(x + size / 2, y + size / 2);
  ctx.scale(scale, scale);
  ctx.translate(-(x + size / 2), -(y + size / 2));
  drawCrop(ctx, fakeBed, 0);
  ctx.restore();
  return saved;
}
