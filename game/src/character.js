// The gardener: a small figure in a straw hat, apron and rolled sleeves, a brass watering can in
// the leading hand and (once there is a harvest) a wicker basket in the other.

import { roundRect } from './world.js';

const SKIN = '#f3cda6';
const SKIN_SHADE = '#dda97c';
const HAIR = '#6b4326';
const SHIRT = '#7b9cc0';
const SHIRT_SHADE = '#5d7ea3';
const TROUSERS = '#414d66';
const HAT = '#e8cd88';
const HAT_SHADE = '#c9ab63';
const HAT_BAND = '#a9563d';
const BOOT = '#4a3524';
const APRON = '#f2e7c9';

function drawCan(ctx, x, y, angle, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // body with a lit top and a shaded belly
  const body = ctx.createLinearGradient(0, -9, 0, 9);
  body.addColorStop(0, '#dbe6ec');
  body.addColorStop(0.55, '#b3c1c9');
  body.addColorStop(1, '#8b99a1');
  ctx.fillStyle = body;
  roundRect(ctx, -10, -9, 20, 18, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  roundRect(ctx, -7, -7, 5, 12, 2.5);
  ctx.fill();
  // handle
  ctx.strokeStyle = '#94a2aa';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(-1, -9, 7.6, Math.PI, Math.PI * 2);
  ctx.stroke();
  // spout and rose
  ctx.strokeStyle = '#c3d0d7';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(9, -2);
  ctx.lineTo(21, -9);
  ctx.stroke();
  ctx.fillStyle = '#e8f0f4';
  ctx.beginPath();
  ctx.ellipse(22, -9.5, 4.4, 2.8, -0.35, 0, Math.PI * 2);
  ctx.fill();
  if (pouring) {
    for (let i = 0; i < 7; i += 1) {
      ctx.fillStyle = `rgba(170, 222, 240, ${0.9 - i * 0.1})`;
      ctx.beginPath();
      ctx.arc(25 + i * 2.4, -6 + i * 4.4, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBasket(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#a9803f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -4, 8, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c79a52';
  roundRect(ctx, -9, -4, 18, 12, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 84, 34, 0.6)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-8, -1 + i * 3);
    ctx.lineTo(8, -1 + i * 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#4f8f45';
  ctx.beginPath();
  ctx.arc(-3, -4, 3, 0, Math.PI * 2);
  ctx.arc(3, -5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShadow(ctx, x, y, rx = 17, ry = 7) {
  const grad = ctx.createRadialGradient(x, y, 1, x, y, Math.max(rx, ry));
  grad.addColorStop(0, 'rgba(20, 15, 8, 0.32)');
  grad.addColorStop(1, 'rgba(20, 15, 8, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * player: { x, y, dir, walking, walkClock, pouring }
 * The can is always in the leading hand, so "a watering can in hand" reads in any pose.
 */
export function drawPlayer(ctx, player, t, options = {}) {
  const bob = player.walking ? Math.sin(player.walkClock * 9) * 2.4 : Math.sin(t * 1.8) * 0.8;
  const facing = player.dir ?? 'down';
  const side = facing === 'left' ? -1 : 1;
  const x = player.x;
  const y = player.y;

  drawShadow(ctx, x, y + 2, 19, 7);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(1.16, 1.16);
  // an ink rim behind the figure keeps the gardener apart from the beds at thumbnail size
  ctx.shadowColor = 'rgba(26, 20, 14, 0.85)';
  ctx.shadowBlur = 6;

  // legs with a walking stride
  const stride = player.walking ? Math.sin(player.walkClock * 9) * 4.5 : 0;
  ctx.fillStyle = TROUSERS;
  roundRect(ctx, -8, -17, 6.5, 17 + stride, 3);
  ctx.fill();
  roundRect(ctx, 2, -17, 6.5, 17 - stride, 3);
  ctx.fill();
  ctx.fillStyle = BOOT;
  roundRect(ctx, -9.5, -2 + stride * 0.4, 9, 5.5, 2.5);
  ctx.fill();
  roundRect(ctx, 2, -2 - stride * 0.4, 9, 5.5, 2.5);
  ctx.fill();

  // body: shirt, then a pale apron over it
  const shirt = ctx.createLinearGradient(-11, -36, 11, -14);
  shirt.addColorStop(0, SHIRT);
  shirt.addColorStop(1, SHIRT_SHADE);
  ctx.fillStyle = shirt;
  roundRect(ctx, -11, -37, 22, 23, 7);
  ctx.fill();
  ctx.fillStyle = APRON;
  roundRect(ctx, -8, -31, 16, 17, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(210, 196, 158, 0.9)';
  roundRect(ctx, -8, -23, 16, 4, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(160, 140, 100, 0.5)';
  ctx.fillRect(-4, -28, 8, 3);

  // arms (rolled sleeves then hands)
  ctx.fillStyle = SKIN;
  roundRect(ctx, -15.5, -34, 5, 15, 2.5);
  ctx.fill();
  roundRect(ctx, 10.5, -34, 5, 14, 2.5);
  ctx.fill();
  ctx.fillStyle = SHIRT_SHADE;
  roundRect(ctx, -16, -37, 6, 6, 2.5);
  ctx.fill();
  roundRect(ctx, 10, -37, 6, 6, 2.5);
  ctx.fill();

  // head, hair and face
  ctx.fillStyle = HAIR;
  ctx.beginPath();
  ctx.arc(0, -46, 9.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.arc(0, -45, 8.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SKIN_SHADE;
  ctx.beginPath();
  ctx.arc(0, -43.5, 7.6, 0.25, Math.PI - 0.25);
  ctx.fill();
  if (facing !== 'up') {
    ctx.fillStyle = '#33261c';
    const ex = facing === 'left' ? -3 : facing === 'right' ? 3 : 0;
    ctx.beginPath();
    ctx.arc(ex - 2.8, -46.5, 1.5, 0, Math.PI * 2);
    ctx.arc(ex + 2.8, -46.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(230, 120, 110, 0.35)';
    ctx.beginPath();
    ctx.arc(ex - 5.4, -44.4, 1.8, 0, Math.PI * 2);
    ctx.arc(ex + 5.4, -44.4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // straw hat: brim, crown, band and a highlight
  ctx.fillStyle = HAT_SHADE;
  ctx.beginPath();
  ctx.ellipse(0, -51.5, 17, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HAT;
  ctx.beginPath();
  ctx.ellipse(0, -53, 16, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -57.5, 9.6, 7.4, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 225, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-3, -58, 4.4, 3, -0.3, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HAT_BAND;
  roundRect(ctx, -9.2, -56.4, 18.4, 3.8, 1.8);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  // hands: the can on the leading side, the basket on the other
  const canX = facing === 'left' ? -19 : facing === 'right' ? 19 : 16 * side;
  drawCan(ctx, canX, -27, player.pouring ? -0.5 * side : -0.1 * side, player.pouring);
  if (options.hasBasket) drawBasket(ctx, -16 * side, -22);

  ctx.restore();
}
