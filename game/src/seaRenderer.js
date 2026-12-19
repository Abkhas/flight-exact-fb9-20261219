// Animated Ha Long Bay sea: gradient water, sun glitter, swell lanes, whitecaps
// driven by the sea state, and the lit sea lane / runway ahead.

import { PALETTE, FONTS } from './config.js';
import { TAU, rad, clamp, fillRoundRect, text } from './drawing.js';
import { seededNoise } from './seededRandom.js';
import { waveOffset } from './seaState.js';
import { drawSpray } from './rainAndSpray.js';

export function drawSea(ctx, rect, state, t, opts = {}) {
  const horizonY = opts.horizonY ?? rect.y + rect.h * 0.6;
  const seaH = rect.y + rect.h - horizonY;
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, horizonY, rect.w, seaH);
  ctx.clip();

  // base water gradient
  const g = ctx.createLinearGradient(0, horizonY, 0, rect.y + rect.h);
  g.addColorStop(0, '#2a6f78');
  g.addColorStop(0.18, '#1b5a66');
  g.addColorStop(0.6, '#0f4350');
  g.addColorStop(1, '#082c3a');
  ctx.fillStyle = g;
  ctx.fillRect(rect.x, horizonY, rect.w, seaH);

  // storm shadow on the left third
  const storm = ctx.createLinearGradient(rect.x, 0, rect.x + rect.w * 0.48, 0);
  storm.addColorStop(0, 'rgba(4, 14, 24, 0.72)');
  storm.addColorStop(0.55, 'rgba(6, 20, 30, 0.28)');
  storm.addColorStop(1, 'rgba(6, 20, 30, 0)');
  ctx.fillStyle = storm;
  ctx.fillRect(rect.x, horizonY, rect.w * 0.5, seaH);

  // warm sunset reflection band near the horizon
  const warm = ctx.createLinearGradient(rect.x, horizonY, rect.x, horizonY + 62);
  warm.addColorStop(0, 'rgba(255, 150, 70, 0.36)');
  warm.addColorStop(0.5, 'rgba(255, 150, 70, 0.10)');
  warm.addColorStop(1, 'rgba(255, 150, 70, 0)');
  ctx.fillStyle = warm;
  ctx.fillRect(rect.x, horizonY, rect.w, 62);

  // sun glitter path
  const sunX = opts.sunX ?? rect.x + rect.w * 0.54;
  const glintW = 90;
  for (let i = 0; i < 34; i += 1) {
    const p = i / 34;
    const y = horizonY + 4 + p * seaH * 0.92;
    const spread = 12 + p * glintW;
    const x = sunX + Math.sin(t * 1.3 + i * 1.7) * spread * 0.55 + (seededNoise(5, i) - 0.5) * spread;
    const w = 8 + p * 34 + seededNoise(6, i) * 12;
    ctx.strokeStyle = `rgba(255, 205, 120, ${0.14 + (1 - p) * 0.42})`;
    ctx.lineWidth = 1 + p * 2;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y + Math.sin(t * 2 + i) * 1.2);
    ctx.stroke();
  }

  // swell lanes: long moving wave strokes, denser near the viewer
  const chop = state.chop ?? 0.5;
  const layers = 5;
  for (let layer = 0; layer < layers; layer += 1) {
    const p = layer / (layers - 1);
    const yBase = horizonY + 10 + p * (seaH - 14);
    const amp = 1.5 + p * 4.5 * chop;
    const alpha = 0.22 + p * 0.22;
    ctx.strokeStyle = layer % 2 === 0 ? `rgba(132, 205, 200, ${alpha})` : `rgba(6, 30, 42, ${alpha + 0.1})`;
    ctx.lineWidth = 1 + p * 1.4;
    ctx.beginPath();
    for (let x = rect.x - 10; x <= rect.x + rect.w + 10; x += 14) {
      const y = yBase + waveOffset(x + layer * 60, t, state, layer) * (0.35 + p * 0.7);
      if (x === rect.x - 10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // whitecaps: short crests, density from gust/sea state
  const wc = state.whitecapDensity ?? 0.5;
  const count = Math.round(18 + wc * 46);
  for (let i = 0; i < count; i += 1) {
    const p = seededNoise(21, i);
    const y = horizonY + 12 + p * (seaH - 20);
    const x = rect.x + seededNoise(22, i) * rect.w;
    const bob = Math.sin(t * (1.4 + seededNoise(23, i)) + i) * 2.2;
    const w = 6 + p * 18 + seededNoise(24, i) * 8;
    ctx.strokeStyle = `rgba(228, 248, 244, ${0.22 + wc * 0.5})`;
    ctx.lineWidth = 1.2 + p * 1.4;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + bob);
    ctx.quadraticCurveTo(x, y + bob - 3 - p * 2, x + w / 2, y + bob);
    ctx.stroke();
  }

  // spray bursts under gust cells
  if (opts.sprayPoints) {
    for (const sp of opts.sprayPoints) {
      drawSpray(ctx, sp.x, sp.y, t, sp.intensity ?? 1);
    }
  }

  // horizon haze line
  const haze = ctx.createLinearGradient(0, horizonY - 8, 0, horizonY + 16);
  haze.addColorStop(0, 'rgba(255, 170, 90, 0)');
  haze.addColorStop(0.5, 'rgba(255, 170, 90, 0.22)');
  haze.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(rect.x, horizonY - 8, rect.w, 24);

  ctx.restore();
}

/** A lit sea lane / runway in perspective, with edge lights, centreline and PAPI. */
export function drawLane(ctx, rect, state, t, opts = {}) {
  const horizonY = opts.horizonY ?? rect.y + rect.h * 0.6;
  const laneX = opts.laneX ?? rect.x + rect.w * 0.58;
  const laneTopY = opts.laneTopY ?? horizonY + 2;
  const laneBottomY = opts.laneBottomY ?? Math.min(rect.y + rect.h - 6, horizonY + (opts.depth ?? 118));
  const topW = opts.topW ?? 10;
  const bottomW = opts.bottomW ?? 92;
  const label = opts.label ?? state.runway ?? '27';
  const lightsOn = opts.lightsOn !== false;
  const papi = opts.papi ?? [0, 0, 1, 1]; // 0 red, 1 white
  const flarePath = opts.flarePath !== false;

  ctx.save();
  // lane surface
  const g = ctx.createLinearGradient(0, laneTopY, 0, laneBottomY);
  g.addColorStop(0, 'rgba(30, 56, 66, 0.55)');
  g.addColorStop(0.5, 'rgba(20, 42, 52, 0.72)');
  g.addColorStop(1, 'rgba(12, 28, 38, 0.82)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(laneX - topW / 2, laneTopY);
  ctx.lineTo(laneX + topW / 2, laneTopY);
  ctx.lineTo(laneX + bottomW / 2, laneBottomY);
  ctx.lineTo(laneX - bottomW / 2, laneBottomY);
  ctx.closePath();
  ctx.fill();
  // edge lines
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(laneX - topW / 2, laneTopY);
  ctx.lineTo(laneX - bottomW / 2, laneBottomY);
  ctx.moveTo(laneX + topW / 2, laneTopY);
  ctx.lineTo(laneX + bottomW / 2, laneBottomY);
  ctx.stroke();
  // dashed centreline
  ctx.strokeStyle = 'rgba(255, 205, 120, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(laneX, laneTopY + 2);
  ctx.lineTo(laneX, laneBottomY - 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // threshold bars
  const thY = laneBottomY - 8;
  const thW = bottomW * 0.72;
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const x = laneX - thW / 2 + (i / 4) * thW;
    ctx.beginPath();
    ctx.moveTo(x, thY);
    ctx.lineTo(x + (x - laneX) * 0.08, thY + 6);
    ctx.stroke();
  }
  // edge lights and flare path
  if (lightsOn) {
    const n = 9;
    for (let i = 0; i < n; i += 1) {
      const p = i / (n - 1);
      const y = laneTopY + p * (laneBottomY - laneTopY);
      const half = (topW / 2) * (1 - p) + (bottomW / 2) * p;
      for (const side of [-1, 1]) {
        const lx = laneX + side * (half + 3 + p * 5);
        const pulse = 0.65 + 0.35 * Math.sin(t * 3.2 + i * 0.9 + side);
        ctx.fillStyle = `rgba(255, 190, 90, ${pulse})`;
        ctx.beginPath();
        ctx.arc(lx, y, 1.2 + p * 1.8, 0, TAU);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 190, 90, ${0.12 * pulse})`;
        ctx.beginPath();
        ctx.arc(lx, y, 4 + p * 5, 0, TAU);
        ctx.fill();
      }
    }
  }
  // PAPI lights on the left of the threshold
  if (lightsOn) {
    const px = laneX - bottomW / 2 - 16;
    const py = laneBottomY - 18;
    for (let i = 0; i < 4; i += 1) {
      const on = papi[i] === 1;
      ctx.fillStyle = on ? '#fff4d6' : '#ff4a32';
      ctx.beginPath();
      ctx.arc(px, py - i * 5, 2.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = on ? 'rgba(255,244,214,0.22)' : 'rgba(255,74,50,0.25)';
      ctx.beginPath();
      ctx.arc(px, py - i * 5, 6, 0, TAU);
      ctx.fill();
    }
  }
  // runway number painted at the threshold
  ctx.save();
  ctx.translate(laneX, laneBottomY - 22);
  ctx.transform(1, 0, 0, 0.55, 0, 0);
  text(ctx, label, 0, 0, { size: 18, family: FONTS.display, color: 'rgba(255, 240, 205, 0.85)', align: 'center' });
  ctx.restore();
  ctx.restore();
}

export function drawSunGlint(ctx, x, y, t, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 225, 160, 0.7)';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU + t * 0.3;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 14, Math.sin(a) * 4, 4, 1.2, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function seaHorizonY(rect, opts = {}) {
  return opts.horizonY ?? rect.y + rect.h * 0.6;
}

export { clamp, rad, fillRoundRect };
