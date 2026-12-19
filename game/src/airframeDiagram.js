// Top-view airframe diagram for the AIRFRAME cards. Each part is tinted from its
// actual damage value, so the bent left float and hot right engine read at a glance.

import { PALETTE } from './config.js';
import { TAU } from './drawing.js';
import { damageTint } from './damageModel.js';

function partColor(value, healthy = PALETTE.cream) {
  if (value == null || value >= 95) return healthy;
  return damageTint('part', value);
}

export function drawAirframeDiagram(ctx, cx, cy, scale = 1, damage = {}, opts = {}) {
  const d = damage;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // soft shadow / plate
  ctx.fillStyle = 'rgba(20, 28, 34, 0.10)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 62, 54, 0, 0, TAU);
  ctx.fill();

  // wings
  ctx.beginPath();
  ctx.moveTo(-58, -8);
  ctx.lineTo(-56, -22);
  ctx.lineTo(-20, -24);
  ctx.lineTo(20, -24);
  ctx.lineTo(56, -22);
  ctx.lineTo(58, -8);
  ctx.lineTo(54, 8);
  ctx.lineTo(20, 6);
  ctx.lineTo(-20, 6);
  ctx.lineTo(-54, 8);
  ctx.closePath();
  ctx.fillStyle = PALETTE.cream;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // wing tips red
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(-58, -18, 8, 22);
  ctx.fillRect(50, -18, 8, 22);

  // tailplane
  ctx.beginPath();
  ctx.moveTo(-28, 36);
  ctx.lineTo(28, 36);
  ctx.lineTo(24, 46);
  ctx.lineTo(-24, 46);
  ctx.closePath();
  ctx.fillStyle = PALETTE.cream;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(-28, 36, 6, 10);
  ctx.fillRect(22, 36, 6, 10);

  // fuselage
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.quadraticCurveTo(8, -40, 9, -10);
  ctx.lineTo(9, 34);
  ctx.quadraticCurveTo(7, 46, 3, 50);
  ctx.lineTo(-3, 50);
  ctx.quadraticCurveTo(-7, 46, -9, 34);
  ctx.lineTo(-9, -10);
  ctx.quadraticCurveTo(-8, -40, 0, -48);
  ctx.closePath();
  ctx.fillStyle = partColor(d.hull ?? 100, PALETTE.cream);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // cockpit glass
  ctx.fillStyle = '#1f5a63';
  ctx.beginPath();
  ctx.ellipse(0, -30, 4.5, 8, 0, 0, TAU);
  ctx.fill();
  // red cheat line
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -12);
  ctx.lineTo(-6, 34);
  ctx.moveTo(6, -12);
  ctx.lineTo(6, 34);
  ctx.stroke();

  // wingtip floats
  const leftFloatColor = partColor(d.leftFloat ?? 100, PALETTE.cream);
  const rightFloatColor = partColor(d.rightFloat ?? 100, PALETTE.cream);
  ctx.fillStyle = leftFloatColor;
  ctx.fillRect(-60, 2, 7, 26);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 0.9;
  ctx.strokeRect(-60, 2, 7, 26);
  ctx.fillStyle = rightFloatColor;
  ctx.fillRect(53, 2, 7, 26);
  ctx.strokeRect(53, 2, 7, 26);
  // struts
  ctx.strokeStyle = PALETTE.inkSoft;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-54, 8);
  ctx.lineTo(-46, 4);
  ctx.moveTo(54, 8);
  ctx.lineTo(46, 4);
  ctx.stroke();

  // engines
  const leftEngineColor = partColor(d.leftEngine ?? 100, PALETTE.cream);
  const rightEngineColor = partColor(d.rightEngine ?? 100, PALETTE.cream);
  for (const side of [-1, 1]) {
    const x = side * 26;
    ctx.fillStyle = side < 0 ? leftEngineColor : rightEngineColor;
    ctx.beginPath();
    ctx.roundRect(x - 5, -27, 10, 24, 3);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1;
    ctx.stroke();
    // prop disc
    ctx.strokeStyle = 'rgba(26, 36, 48, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, -29, 9, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 8, -29);
    ctx.lineTo(x + 8, -29);
    ctx.stroke();
  }

  // gear marks
  if ((d.gear ?? 100) < 90) {
    ctx.fillStyle = damageTint('gear', d.gear);
    ctx.beginPath();
    ctx.arc(0, 38, 3.5, 0, TAU);
    ctx.fill();
  }

  // labels for damaged parts
  if (opts.labels !== false) {
    if ((d.leftFloat ?? 100) < 60) {
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.arc(-56, 26, 2.2, 0, TAU);
      ctx.fill();
    }
    if ((d.rightEngine ?? 100) < 90) {
      ctx.fillStyle = PALETTE.amberHot;
      ctx.beginPath();
      ctx.arc(26, -30, 2.2, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawMiniPlane(ctx, cx, cy, size, color = PALETTE.amber) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.16, -size * 0.3);
  ctx.lineTo(size, size * 0.2);
  ctx.lineTo(size, size * 0.42);
  ctx.lineTo(size * 0.16, size * 0.18);
  ctx.lineTo(size * 0.12, size * 0.62);
  ctx.lineTo(size * 0.38, size * 0.86);
  ctx.lineTo(-size * 0.38, size * 0.86);
  ctx.lineTo(-size * 0.12, size * 0.62);
  ctx.lineTo(-size * 0.16, size * 0.18);
  ctx.lineTo(-size, size * 0.42);
  ctx.lineTo(-size, size * 0.2);
  ctx.lineTo(-size * 0.16, -size * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
