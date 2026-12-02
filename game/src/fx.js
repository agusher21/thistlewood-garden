// Weather and small effects: water droplets from the can, soil puffs, harvest sparkles,
// drifting pollen and butterflies, and the rain that waters the beds for free.

import { FIELD, VIEW } from './config.js';
import { weatherInfo } from './seasons.js';
import { drawShadow } from './character.js';

const particles = [];

function push(p) {
  particles.push({ life: p.life ?? 0.8, age: 0, ...p });
}

export function spawnWater(x, y, dir = 1) {
  // the pour: a spray from the rose, then droplets falling onto the bed
  for (let i = 0; i < 26; i += 1) {
    push({
      kind: 'drop',
      x: x + dir * (10 + Math.random() * 10),
      y: y - 26 + Math.random() * 6,
      vx: dir * (26 + Math.random() * 60),
      vy: -10 - Math.random() * 20,
      g: 300,
      life: 0.55 + Math.random() * 0.25,
      size: 2.2 + Math.random() * 2.4,
    });
  }
}

export function spawnSplash(x, y) {
  for (let i = 0; i < 12; i += 1) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    push({
      kind: 'drop',
      x, y,
      vx: Math.cos(a) * (30 + Math.random() * 55),
      vy: Math.sin(a) * (40 + Math.random() * 55),
      g: 260,
      life: 0.45 + Math.random() * 0.3,
      size: 2 + Math.random() * 2,
    });
  }
}

export function spawnSoil(x, y) {
  for (let i = 0; i < 9; i += 1) {
    push({
      kind: 'soil',
      x, y,
      vx: (Math.random() - 0.5) * 70,
      vy: -30 - Math.random() * 50,
      g: 220,
      life: 0.6 + Math.random() * 0.4,
      size: 2 + Math.random() * 2.4,
    });
  }
}

export function spawnSparkle(x, y, colour = '#ffe28c') {
  for (let i = 0; i < 16; i += 1) {
    const a = Math.random() * Math.PI * 2;
    push({
      kind: 'spark',
      x, y,
      vx: Math.cos(a) * (30 + Math.random() * 70),
      vy: Math.sin(a) * (30 + Math.random() * 60) - 30,
      g: 120,
      life: 0.7 + Math.random() * 0.5,
      size: 2 + Math.random() * 2.6,
      colour,
    });
  }
}

export function spawnCoinPop(x, y) {
  for (let i = 0; i < 8; i += 1) {
    push({
      kind: 'coin',
      x: x + (Math.random() - 0.5) * 30,
      y,
      vx: (Math.random() - 0.5) * 40,
      vy: -60 - Math.random() * 50,
      g: 180,
      life: 0.9,
      size: 4,
    });
  }
}

export function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += (p.g ?? 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function drawParticles(ctx) {
  for (const p of particles) {
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, fade);
    if (p.kind === 'drop') {
      ctx.fillStyle = '#a8dcf0';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 1.7, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'soil') {
      ctx.fillStyle = '#7a5a3f';
      ctx.fillRect(p.x, p.y, p.size, p.size);
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'coin') {
      ctx.fillStyle = '#f0c75e';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function clearParticles() {
  particles.length = 0;
}

/** Butterflies and pollen: the garden's ambient life, drawn behind the player. */
export function drawAmbient(ctx, state, t) {
  const season = state.season;
  const count = season === 3 ? 2 : 6;
  for (let i = 0; i < count; i += 1) {
    const speed = 0.16 + (i % 3) * 0.05;
    const x = FIELD.x + 80 + ((t * speed * 120 + i * 173) % (FIELD.w - 160));
    const y = FIELD.y + 60 + Math.sin(t * 1.3 + i * 2.1) * 46 + i * 18;
    const wing = Math.sin(t * 14 + i) * 0.9;
    const colour = season === 3 ? '#cfd8e2' : ['#f2e2a0', '#e8b06a', '#d8c6f0'][i % 3];
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = colour;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 5, 3.4 * (0.5 + Math.abs(wing)), wing * 0.5, 0, Math.PI * 2);
    ctx.ellipse(4, 0, 5, 3.4 * (0.5 + Math.abs(wing)), -wing * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a3128';
    ctx.fillRect(-1, -2, 2, 6);
    ctx.restore();
  }
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#fff6d0';
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 197 + t * (8 + (i % 4) * 3)) % VIEW.width;
    const y = 150 + ((i * 83 + Math.sin(t + i) * 22) % 400);
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Rain: the free watering, drawn over the field with a light mist. */
export function drawRain(ctx, state, t) {
  const weather = weatherInfo(state);
  if (weather.rain <= 0) return;
  const heavy = weather.rain > 40;
  const drops = heavy ? 170 : 90;
  ctx.strokeStyle = heavy ? 'rgba(196, 224, 240, 0.55)' : 'rgba(196, 224, 240, 0.4)';
  ctx.lineWidth = heavy ? 2 : 1.4;
  for (let i = 0; i < drops; i += 1) {
    const seed = i * 977;
    const x = (seed % VIEW.width + t * 40 * ((i % 3) + 1)) % VIEW.width;
    const y = (seed % 520 + t * (heavy ? 520 : 380)) % 560;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y + (heavy ? 20 : 14));
    ctx.stroke();
  }
  ctx.fillStyle = heavy ? 'rgba(120, 150, 170, 0.12)' : 'rgba(150, 180, 195, 0.08)';
  ctx.fillRect(0, FIELD.y - 10, VIEW.width, FIELD.h + 30);
}

export function drawAmbientShadow(ctx, x, y) {
  drawShadow(ctx, x, y, 10, 4);
}
