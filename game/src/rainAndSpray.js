// Rain, spray, gust-cell shafts and rain on the cockpit glass. Slant is computed
// from the live gust in knots so the weather visibly leans with the front.

import { PALETTE } from './config.js';
import { TAU, rad, clamp } from './drawing.js';
import { seededNoise } from './seededRandom.js';

export function rainSlantDeg(gustKt) {
  return 10 + clamp(gustKt / 42, 0, 1.15) * 24;
}

export function drawRain(ctx, rect, state, t, opts = {}) {
  const density = opts.density ?? state.rain ?? 0.55;
  const gust = opts.gustKt ?? state.gustKt ?? 28;
  const slant = rad(rainSlantDeg(gust));
  const count = Math.round((opts.count ?? 150) * density);
  const seed = opts.seed ?? 7;
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const speed = 210 + seededNoise(seed, i) * 260;
    const len = 7 + seededNoise(seed + 3, i) * 16;
    const x0 = rect.x + seededNoise(seed + 1, i) * (rect.w + 80) - 40;
    const y0 = rect.y + ((seededNoise(seed + 2, i) * (rect.h + 80) + t * speed) % (rect.h + 80)) - 40;
    const dx = -Math.tan(slant) * len;
    const depth = seededNoise(seed + 5, i);
    ctx.strokeStyle = depth > 0.72 ? `rgba(225, 244, 246, ${0.34 + depth * 0.28})` : `rgba(190, 224, 230, ${0.14 + depth * 0.22})`;
    ctx.lineWidth = depth > 0.78 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + dx, y0 + len);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRainOnGlass(ctx, rect, t, intensity = 0.7) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  const n = Math.round(70 * intensity);
  for (let i = 0; i < n; i += 1) {
    const x = rect.x + seededNoise(41, i) * rect.w;
    const y = rect.y + ((seededNoise(42, i) * rect.h + t * (8 + seededNoise(43, i) * 22)) % rect.h);
    const r = 1 + seededNoise(44, i) * 2.6;
    ctx.fillStyle = `rgba(215, 240, 244, ${0.18 + seededNoise(45, i) * 0.28})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.8, r * 1.45, 0, 0, TAU);
    ctx.fill();
    if (seededNoise(46, i) > 0.72) {
      ctx.strokeStyle = 'rgba(215, 240, 244, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 1.5, y + 10 + seededNoise(47, i) * 16);
      ctx.stroke();
    }
  }
  // wiper arcs
  ctx.strokeStyle = 'rgba(220, 240, 244, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rect.x + rect.w * 0.55, rect.y + rect.h + 30, rect.h * 0.85, Math.PI * 1.12, Math.PI * 1.42);
  ctx.stroke();
  ctx.restore();
}

export function drawSpray(ctx, x, y, t, intensity = 1, color = 'rgba(225, 246, 244, 0.75)') {
  ctx.save();
  ctx.fillStyle = color;
  const n = Math.round(8 + intensity * 10);
  for (let i = 0; i < n; i += 1) {
    const p = (t * (0.5 + seededNoise(11, i) * 0.7) + seededNoise(12, i)) % 1;
    const dx = (seededNoise(13, i) - 0.5) * 34 * intensity + p * 10;
    const dy = -p * 20 * intensity + p * p * 12;
    const r = (1.2 + seededNoise(14, i) * 2.2) * (1 - p * 0.5);
    ctx.globalAlpha = 0.25 + (1 - p) * 0.55;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** A dark rain shaft from cloud base to sea, with slanted streaks and a whitecap burst. */
export function drawGustShaft(ctx, opts) {
  const {
    x,
    topY,
    baseY,
    width = 78,
    slant = 22,
    t = 0,
    rain = 0.9,
    alpha = 0.72,
    label = null,
    color = '#0b1c2a',
    seed = 3,
  } = opts;
  ctx.save();
  const topW = width * 0.55;
  const botW = width * 1.1;
  const dx = Math.tan(rad(slant)) * (baseY - topY);
  // shaft body
  const g = ctx.createLinearGradient(0, topY, 0, baseY);
  g.addColorStop(0, `rgba(12, 28, 42, ${alpha * 0.9})`);
  g.addColorStop(0.55, `rgba(16, 42, 56, ${alpha * 0.72})`);
  g.addColorStop(1, `rgba(28, 68, 78, ${alpha * 0.28})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - topW / 2, topY);
  ctx.lineTo(x + topW / 2, topY);
  ctx.lineTo(x + dx + botW / 2, baseY);
  ctx.lineTo(x + dx - botW / 2, baseY);
  ctx.closePath();
  ctx.fill();
  // slanted rain streaks inside
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - topW / 2, topY);
  ctx.lineTo(x + topW / 2, topY);
  ctx.lineTo(x + dx + botW / 2, baseY);
  ctx.lineTo(x + dx - botW / 2, baseY);
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = `rgba(190, 228, 234, ${0.22 + rain * 0.25})`;
  ctx.lineWidth = 1;
  for (let i = 0; i < 28; i += 1) {
    const px = x - width + seededNoise(seed, i) * width * 2.2 + dx * 0.5;
    const py = topY + ((seededNoise(seed + 1, i) * (baseY - topY) + t * (90 + seededNoise(seed + 2, i) * 80)) % (baseY - topY));
    const len = 10 + seededNoise(seed + 3, i) * 16;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - Math.tan(rad(slant)) * len, py + len);
    ctx.stroke();
  }
  ctx.restore();
  // whitecap burst at the base
  drawSpray(ctx, x + dx, baseY, t, 1.2 + rain * 0.6);
  ctx.fillStyle = 'rgba(230, 248, 245, 0.65)';
  ctx.beginPath();
  ctx.ellipse(x + dx, baseY, botW * 0.42, 4.5, 0, 0, TAU);
  ctx.fill();
  // faint lightning glimmer inside the core
  const flick = Math.max(0, Math.sin(t * 3.1 + seed) * Math.sin(t * 8.7 + seed * 2));
  if (flick > 0.55) {
    ctx.fillStyle = `rgba(255, 246, 207, ${(flick - 0.55) * 0.7})`;
    ctx.beginPath();
    ctx.ellipse(x + dx * 0.5, topY + (baseY - topY) * 0.35, topW * 0.35, (baseY - topY) * 0.22, 0, 0, TAU);
    ctx.fill();
  }
  if (label) {
    ctx.fillStyle = 'rgba(7, 19, 31, 0.8)';
    ctx.fillRect(x - 34, topY - 14, 68, 12);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = '700 8px "Bahnschrift", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, topY - 7.5);
  }
  ctx.restore();
}

export function drawLightningFlash(ctx, rect, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  g.addColorStop(0, `rgba(255, 246, 214, ${alpha * 0.55})`);
  g.addColorStop(0.6, `rgba(210, 236, 244, ${alpha * 0.18})`);
  g.addColorStop(1, 'rgba(210, 236, 244, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
}
