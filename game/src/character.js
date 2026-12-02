// The gardener: a small figure in a straw hat with a brass watering can in one hand.
// Faces the direction of travel, bobs while walking and pours when the can is raised.

import { roundRect } from './world.js';

const SKIN = '#f0c9a0';
const SKIN_SHADE = '#d9a97e';
const SHIRT = '#6f92b8';
const SHIRT_LIGHT = '#7a9cc4';
const TROUSERS = '#3f4a63';
const HAT = '#e2c67e';
const HAT_BAND = '#a9563d';
const BOOT = '#4a3524';

export function drawShadow(ctx, x, y, rx = 17, ry = 7) {
  ctx.fillStyle = 'rgba(20, 16, 10, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCan(ctx, x, y, angle, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // body
  ctx.fillStyle = '#b8c3c9';
  roundRect(ctx, -9, -8, 18, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#8f9ba2';
  roundRect(ctx, -9, 2, 18, 6, 3);
  ctx.fill();
  // handle
  ctx.strokeStyle = '#8f9ba2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-1, -8, 7, Math.PI, Math.PI * 2);
  ctx.stroke();
  // spout
  ctx.strokeStyle = '#b8c3c9';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, -1);
  ctx.lineTo(20, -8);
  ctx.stroke();
  ctx.fillStyle = '#dfe6ea';
  ctx.beginPath();
  ctx.ellipse(21, -8.5, 4, 2.6, -0.35, 0, Math.PI * 2);
  ctx.fill();
  if (pouring) {
    ctx.fillStyle = 'rgba(180, 226, 240, 0.85)';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(24 + i * 2.4, -6 + i * 4.2, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * player: { x, y, dir: 'down'|'up'|'left'|'right', walking, walkClock, pouring, canWater }
 * The can is always in the forward hand, so 'a watering can in hand' reads in any pose.
 */
export function drawPlayer(ctx, player, t) {
  const bob = player.walking ? Math.sin(player.walkClock * 9) * 2.2 : Math.sin(t * 1.8) * 0.7;
  const facing = player.dir ?? 'down';
  const side = facing === 'left' ? -1 : 1;
  const x = player.x;
  const y = player.y;

  drawShadow(ctx, x, y + 2, 18, 7);
  ctx.save();
  ctx.translate(x, y + bob);
  // an ink rim behind the gardener keeps the figure apart from the beds at thumbnail size
  ctx.shadowColor = 'rgba(26, 20, 14, 0.9)';
  ctx.shadowBlur = 7;

  // legs
  const stride = player.walking ? Math.sin(player.walkClock * 9) * 4 : 0;
  ctx.fillStyle = TROUSERS;
  roundRect(ctx, -8, -16, 6, 16 + stride, 3);
  ctx.fill();
  roundRect(ctx, 2, -16, 6, 16 - stride, 3);
  ctx.fill();
  ctx.fillStyle = BOOT;
  roundRect(ctx, -9, -2 + stride * 0.4, 8, 5, 2);
  ctx.fill();
  roundRect(ctx, 2, -2 - stride * 0.4, 8, 5, 2);
  ctx.fill();

  // body
  ctx.fillStyle = SHIRT;
  roundRect(ctx, -11, -36, 22, 22, 6);
  ctx.fill();
  ctx.fillStyle = SHIRT_LIGHT;
  roundRect(ctx, -3, -35, 5, 20, 2);
  ctx.fill();
  // apron
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, -8, -30, 16, 16, 3);
  ctx.fill();
  ctx.fillStyle = '#cfc0a0';
  roundRect(ctx, -8, -22, 16, 4, 2);
  ctx.fill();

  // arms
  ctx.fillStyle = SKIN;
  roundRect(ctx, -15, -33, 5, 15, 2.5);
  ctx.fill();
  roundRect(ctx, 10, -33, 5, 14, 2.5);
  ctx.fill();

  // head
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.arc(0, -46, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SKIN_SHADE;
  ctx.beginPath();
  ctx.arc(0, -44, 8, 0.2, Math.PI - 0.2);
  ctx.fill();
  // eyes, facing-dependent
  ctx.fillStyle = '#33261c';
  if (facing !== 'up') {
    const ex = facing === 'left' ? -3.5 : facing === 'right' ? 3.5 : 0;
    ctx.beginPath();
    ctx.arc(ex - 3, -47, 1.5, 0, Math.PI * 2);
    ctx.arc(ex + 3, -47, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // straw hat
  ctx.fillStyle = HAT;
  ctx.beginPath();
  ctx.ellipse(0, -52, 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -56, 9.5, 7, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HAT_BAND;
  roundRect(ctx, -9, -55, 18, 3.6, 1.6);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  // the can, in the leading hand
  const canX = facing === 'left' ? -18 : facing === 'right' ? 18 : 15 * side;
  const canY = -26;
  drawCan(ctx, canX, canY, player.pouring ? -0.55 * side : -0.12 * side, player.pouring);

  ctx.restore();
}
