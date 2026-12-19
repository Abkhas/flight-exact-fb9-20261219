// Ha Long Bay sky, karst towers, storm wall, junks, lighthouse, pier and flares.
// The storm wall occupies the left third of the scene and closes visibly as the
// front system's wallNm falls.

import { PALETTE, FONTS } from './config.js';
import { TAU, rad, clamp, text, drawLightningBolt, fillRoundRect, strokeRoundRect } from './drawing.js';
import { seededNoise } from './seededRandom.js';
import { waveOffset } from './seaState.js';
import { drawWavingFigure } from './rescueCast.js';

export function drawSky(ctx, rect, state, t, opts = {}) {
  const horizonY = opts.horizonY ?? rect.y + rect.h * 0.6;
  const g = ctx.createLinearGradient(0, rect.y, 0, horizonY + 20);
  g.addColorStop(0, '#071726');
  g.addColorStop(0.28, '#0d2c40');
  g.addColorStop(0.52, '#1a4a5a');
  g.addColorStop(0.72, '#3d6e72');
  g.addColorStop(0.86, '#b8784e');
  g.addColorStop(0.95, '#ff9a4a');
  g.addColorStop(1, '#ffcf7a');
  ctx.fillStyle = g;
  ctx.fillRect(rect.x, rect.y, rect.w, horizonY - rect.y + 18);

  // sun disc low over the karst
  const sunX = opts.sunX ?? rect.x + rect.w * 0.54;
  const sunY = opts.sunY ?? horizonY - 26;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 92);
  glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  glow.addColorStop(0.22, 'rgba(255, 196, 100, 0.65)');
  glow.addColorStop(0.55, 'rgba(255, 140, 60, 0.24)');
  glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 92, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffe3a0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 27, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 246, 214, 0.85)';
  ctx.beginPath();
  ctx.arc(sunX - 5, sunY - 5, 15, 0, TAU);
  ctx.fill();

  // layered cloud bands
  for (let i = 0; i < 9; i += 1) {
    const p = i / 8;
    const y = rect.y + 24 + p * (horizonY - rect.y - 80);
    const x = rect.x + seededNoise(31, i) * rect.w;
    const w = 120 + seededNoise(32, i) * 190;
    const h = 10 + seededNoise(33, i) * 18;
    ctx.fillStyle = i < 4 ? 'rgba(8, 24, 38, 0.5)' : 'rgba(30, 58, 72, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, TAU);
    ctx.fill();
    if (i > 4) {
      ctx.fillStyle = 'rgba(255, 170, 90, 0.12)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.2, y + h * 0.6, w * 0.7, h * 0.4, 0, 0, TAU);
      ctx.fill();
    }
  }

  // distant rain veils on the horizon
  for (let i = 0; i < 4; i += 1) {
    const x = rect.x + rect.w * (0.42 + i * 0.14);
    const g2 = ctx.createLinearGradient(0, horizonY - 70, 0, horizonY + 6);
    g2.addColorStop(0, 'rgba(12, 30, 44, 0)');
    g2.addColorStop(0.5, 'rgba(12, 30, 44, 0.30)');
    g2.addColorStop(1, 'rgba(12, 30, 44, 0.05)');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.moveTo(x - 16, horizonY - 72);
    ctx.lineTo(x + 22, horizonY - 72);
    ctx.lineTo(x + 36, horizonY + 6);
    ctx.lineTo(x - 28, horizonY + 6);
    ctx.closePath();
    ctx.fill();
  }
}

/** The storm wall: a towering cumulonimbus mass on the left third, with lightning. */
export function drawStormWall(ctx, rect, state, t, opts = {}) {
  const horizonY = opts.horizonY ?? rect.y + rect.h * 0.6;
  const wallFrac = opts.wallFrac ?? 0.34;
  const wallX = rect.x + rect.w * wallFrac;
  const gust = opts.gustKt ?? 32;
  const lightningRate = opts.lightning ?? 0.6;
  const seed = opts.seed ?? 9;

  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w * 0.52, rect.h);
  ctx.clip();

  // main dark mass: stacked cloud lobes, flat anvil top, sharp right edge
  const body = ctx.createLinearGradient(rect.x, 0, wallX + 40, 0);
  body.addColorStop(0, '#06131f');
  body.addColorStop(0.45, '#0c2233');
  body.addColorStop(0.8, '#16384a');
  body.addColorStop(1, 'rgba(22, 56, 74, 0.15)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(rect.x - 20, rect.y - 10);
  ctx.lineTo(wallX - 30, rect.y - 10);
  ctx.quadraticCurveTo(wallX + 26, rect.y + 18, wallX + 8, rect.y + 64);
  ctx.quadraticCurveTo(wallX + 46, rect.y + 96, wallX + 12, rect.y + 140);
  ctx.quadraticCurveTo(wallX + 34, rect.y + 186, wallX - 6, horizonY - 20);
  ctx.lineTo(wallX - 40, horizonY + 4);
  ctx.lineTo(rect.x - 20, horizonY + 8);
  ctx.closePath();
  ctx.fill();

  // billowing lobes along the leading edge
  for (let i = 0; i < 11; i += 1) {
    const p = i / 10;
    const cy = rect.y + 10 + p * (horizonY - rect.y - 6);
    const cx = wallX - 34 + Math.sin(i * 1.7 + seed) * 18 - p * 10;
    const r = 28 + seededNoise(seed, i) * 26;
    const g = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 2, cx, cy, r);
    g.addColorStop(0, 'rgba(44, 82, 100, 0.95)');
    g.addColorStop(0.55, 'rgba(18, 46, 64, 0.95)');
    g.addColorStop(1, 'rgba(8, 22, 34, 0.95)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
  }

  // shelf cloud overhang
  ctx.fillStyle = '#0a1b2a';
  ctx.beginPath();
  ctx.ellipse(wallX - 10, rect.y + 78, 118, 26, -0.08, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(70, 112, 128, 0.35)';
  ctx.beginPath();
  ctx.ellipse(wallX - 20, rect.y + 66, 88, 11, -0.08, 0, TAU);
  ctx.fill();

  // warm rim light on the leading edge from the sunset
  ctx.strokeStyle = 'rgba(255, 170, 90, 0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wallX + 4, rect.y + 30);
  ctx.quadraticCurveTo(wallX + 22, rect.y + 74, wallX + 4, rect.y + 118);
  ctx.quadraticCurveTo(wallX + 26, rect.y + 168, wallX - 8, horizonY - 24);
  ctx.stroke();

  // rain curtain under the wall
  const curtain = ctx.createLinearGradient(0, horizonY - 40, 0, horizonY + 30);
  curtain.addColorStop(0, 'rgba(8, 22, 34, 0.55)');
  curtain.addColorStop(1, 'rgba(8, 22, 34, 0.12)');
  ctx.fillStyle = curtain;
  ctx.beginPath();
  ctx.moveTo(rect.x - 10, horizonY - 36);
  ctx.lineTo(wallX - 4, horizonY - 36);
  ctx.lineTo(wallX + 28, horizonY + 32);
  ctx.lineTo(rect.x - 10, horizonY + 32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(170, 214, 222, 0.26)';
  ctx.lineWidth = 1;
  const slant = Math.tan(rad(10 + clamp(gust / 42, 0, 1.15) * 24));
  for (let i = 0; i < 42; i += 1) {
    const x = rect.x + seededNoise(seed + 20, i) * (wallX - rect.x + 10);
    const y = horizonY - 34 + ((seededNoise(seed + 21, i) * 70 + t * (110 + seededNoise(seed + 22, i) * 80)) % 66);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - slant * 12, y + 12);
    ctx.stroke();
  }

  // lightning: two branching bolts with flicker driven by the front's lightning rate
  const flick = Math.pow(Math.max(0, Math.sin(t * 2.1 + seed) * Math.sin(t * 6.7 + seed * 1.7)), 3);
  const flash = clamp(flick * lightningRate * 2.2, 0, 1);
  if (flash > 0.08) {
    const g = ctx.createRadialGradient(wallX - 40, rect.y + 96, 4, wallX - 40, rect.y + 96, 150);
    g.addColorStop(0, `rgba(255, 246, 214, ${flash * 0.55})`);
    g.addColorStop(0.5, `rgba(180, 220, 240, ${flash * 0.18})`);
    g.addColorStop(1, 'rgba(180, 220, 240, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(rect.x, rect.y, rect.w * 0.5, rect.h);
    drawLightningBolt(ctx, wallX - 52, rect.y + 70, 1.3, seed + 3, '#fff6cf', flash);
    drawLightningBolt(ctx, wallX - 96, rect.y + 112, 0.9, seed + 11, '#dff2ff', flash * 0.8);
  }

  // wall distance tag on the leading edge
  if (opts.showLabel !== false) {
    const label = `WALL ${opts.wallNm != null ? opts.wallNm.toFixed(1) : '2.8'} NM`;
    ctx.fillStyle = 'rgba(7, 19, 31, 0.82)';
    ctx.fillRect(wallX - 2, horizonY - 52, 66, 14);
    ctx.strokeStyle = 'rgba(255, 178, 62, 0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(wallX - 1.5, horizonY - 51.5, 65, 13);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = '800 8px "Bahnschrift", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, wallX + 31, horizonY - 44.5);
  }
  ctx.restore();
}

/** Layered karst towers with parallax and a warm sunset rim on the right faces. */
export function drawKarst(ctx, rect, state, t, opts = {}) {
  const horizonY = opts.horizonY ?? rect.y + rect.h * 0.6;
  const parallax = opts.parallax ?? 0;
  const seed = opts.seed ?? 5;

  // far layer
  ctx.save();
  ctx.fillStyle = 'rgba(26, 70, 82, 0.72)';
  for (let i = 0; i < 7; i += 1) {
    const x = rect.x + 30 + i * 88 + Math.sin(i * 2.1 + seed) * 18 - parallax * 0.25;
    const w = 42 + seededNoise(seed + i, 1) * 34;
    const h = 34 + seededNoise(seed + i, 2) * 42;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, horizonY + 2);
    ctx.quadraticCurveTo(x - w * 0.46, horizonY - h * 0.5, x - w * 0.22, horizonY - h * 0.92);
    ctx.quadraticCurveTo(x, horizonY - h * 1.08, x + w * 0.2, horizonY - h * 0.9);
    ctx.quadraticCurveTo(x + w * 0.48, horizonY - h * 0.45, x + w / 2, horizonY + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // mid layer, right side and behind the sun
  const midTowers = [
    { x: 0.44, w: 0.09, h: 0.32 },
    { x: 0.7, w: 0.11, h: 0.42 },
    { x: 0.84, w: 0.13, h: 0.5 },
    { x: 0.96, w: 0.1, h: 0.36 },
  ];
  for (const tower of midTowers) {
    const cx = rect.x + rect.w * tower.x - parallax * 0.5;
    const w = rect.w * tower.w;
    const h = rect.h * tower.h;
    drawKarstTower(ctx, cx, horizonY + 2, w, h, '#123640', '#1d505b', '#ff9a4a', 0.45, seed + tower.x * 10);
  }

  // near layer right: big dark tower with green cap and mist
  const nearX = rect.x + rect.w * 0.89 - parallax * 0.8;
  drawKarstTower(ctx, nearX, horizonY + 14, rect.w * 0.2, rect.h * 0.62, '#0a222d', '#14404a', '#ff8a3d', 0.6, seed + 21);
  drawKarstTower(ctx, rect.x + rect.w * 0.72 - parallax * 0.65, horizonY + 12, rect.w * 0.1, rect.h * 0.4, '#0c2833', '#173f48', '#ff8a3d', 0.45, seed + 31);
  // near layer left edge just outside the wall
  drawKarstTower(ctx, rect.x + rect.w * 0.36 - parallax * 0.6, horizonY + 10, rect.w * 0.08, rect.h * 0.3, '#0b242f', '#164049', '#ff8a3d', 0.4, seed + 41);

  // mist band at the base
  const mist = ctx.createLinearGradient(0, horizonY - 26, 0, horizonY + 16);
  mist.addColorStop(0, 'rgba(180, 214, 210, 0)');
  mist.addColorStop(0.55, 'rgba(180, 214, 210, 0.18)');
  mist.addColorStop(1, 'rgba(180, 214, 210, 0)');
  ctx.fillStyle = mist;
  ctx.fillRect(rect.x, horizonY - 26, rect.w, 42);
}

function drawKarstTower(ctx, cx, baseY, w, h, dark, light, rim, rimAlpha, seed) {
  ctx.save();
  // silhouette
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY);
  ctx.quadraticCurveTo(cx - w * 0.48, baseY - h * 0.42, cx - w * 0.34, baseY - h * 0.78);
  ctx.quadraticCurveTo(cx - w * 0.22, baseY - h * 1.02, cx - w * 0.02, baseY - h * 0.98);
  ctx.quadraticCurveTo(cx + w * 0.2, baseY - h * 1.04, cx + w * 0.3, baseY - h * 0.76);
  ctx.quadraticCurveTo(cx + w * 0.46, baseY - h * 0.4, cx + w / 2, baseY);
  ctx.closePath();
  const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  g.addColorStop(0, dark);
  g.addColorStop(0.65, dark);
  g.addColorStop(0.9, light);
  g.addColorStop(1, light);
  ctx.fillStyle = g;
  ctx.fill();
  // vertical erosion streaks
  ctx.strokeStyle = 'rgba(6, 20, 28, 0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 5; i += 1) {
    const x = cx - w * 0.32 + (i / 4) * w * 0.62;
    const top = baseY - h * (0.55 + seededNoise(seed, i) * 0.3);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.quadraticCurveTo(x + (seededNoise(seed + 1, i) - 0.5) * 8, baseY - h * 0.25, x + (seededNoise(seed + 2, i) - 0.5) * 6, baseY);
    ctx.stroke();
  }
  // green cap
  ctx.fillStyle = 'rgba(38, 92, 68, 0.85)';
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.02, baseY - h * 0.97, w * 0.24, h * 0.055, 0, 0, TAU);
  ctx.fill();
  // sunset rim on the right edge
  ctx.strokeStyle = `rgba(255, 160, 80, ${rimAlpha})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.28, baseY - h * 0.74);
  ctx.quadraticCurveTo(cx + w * 0.45, baseY - h * 0.4, cx + w * 0.49, baseY - 4);
  ctx.stroke();
  ctx.restore();
}

/** Bobbing junks with lanterns and sails. */
export function drawJunks(ctx, rect, state, t, opts = {}) {
  const horizonY = opts.horizonY ?? rect.y + rect.h * 0.6;
  const boats = opts.boats ?? [
    { x: 0.43, y: 0.14, s: 0.7, sail: '#d9a441' },
    { x: 0.63, y: 0.26, s: 1.0, sail: '#b23a2a' },
    { x: 0.76, y: 0.18, s: 0.8, sail: '#e8d8b4' },
  ];
  for (let i = 0; i < boats.length; i += 1) {
    const b = boats[i];
    const x = rect.x + rect.w * b.x;
    const y = horizonY + rect.h * b.y + waveOffset(x, t, { chop: 0.5 }, 1) * 0.7;
    const s = b.s;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // reflection
    ctx.fillStyle = 'rgba(8, 22, 30, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 24, 5, 0, 0, TAU);
    ctx.fill();
    // hull
    ctx.fillStyle = '#3c2a1e';
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.quadraticCurveTo(-16, 10, 0, 10);
    ctx.quadraticCurveTo(18, 10, 26, -2);
    ctx.lineTo(18, -3);
    ctx.lineTo(-18, -3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b23a2a';
    ctx.fillRect(-18, -3, 36, 2.5);
    // mast and battened sail
    ctx.strokeStyle = '#2b1d14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, -38);
    ctx.stroke();
    ctx.fillStyle = b.sail;
    ctx.beginPath();
    ctx.moveTo(2, -36);
    ctx.quadraticCurveTo(20, -26, 16, -8);
    ctx.lineTo(2, -8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 26, 16, 0.55)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 4; k += 1) {
      const yy = -30 + k * 6;
      ctx.beginPath();
      ctx.moveTo(2, yy);
      ctx.lineTo(17 - k * 1.2, yy);
      ctx.stroke();
    }
    // lantern glow
    const glow = 0.65 + 0.35 * Math.sin(t * 3 + i * 1.7);
    ctx.fillStyle = `rgba(255, 178, 62, ${0.22 * glow})`;
    ctx.beginPath();
    ctx.arc(-15, -8, 10, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 210, 120, ${glow})`;
    ctx.beginPath();
    ctx.arc(-15, -8, 2.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/** Lighthouse on the right-hand karst with a sweeping beam. */
export function drawLighthouse(ctx, rect, state, t, opts = {}) {
  const horizonY = opts.horizonY ?? rect.y + rect.h * 0.6;
  const x = opts.x ?? rect.x + rect.w * 0.86;
  const baseY = opts.baseY ?? horizonY - 44;
  ctx.save();
  // tower
  ctx.fillStyle = '#e8d8b4';
  ctx.beginPath();
  ctx.moveTo(x - 7, baseY);
  ctx.lineTo(x - 4.5, baseY - 38);
  ctx.lineTo(x + 4.5, baseY - 38);
  ctx.lineTo(x + 7, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b23a2a';
  ctx.fillRect(x - 6.2, baseY - 16, 12.4, 6);
  ctx.fillRect(x - 5.2, baseY - 30, 10.4, 5);
  // gallery and lantern
  ctx.fillStyle = '#2b3d48';
  ctx.fillRect(x - 8, baseY - 42, 16, 4);
  ctx.fillStyle = '#ffd27a';
  ctx.fillRect(x - 5, baseY - 50, 10, 8);
  ctx.strokeStyle = '#2b3d48';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x - 5, baseY - 50, 10, 8);
  ctx.fillStyle = '#b23a2a';
  ctx.beginPath();
  ctx.moveTo(x - 7, baseY - 50);
  ctx.lineTo(x, baseY - 58);
  ctx.lineTo(x + 7, baseY - 50);
  ctx.closePath();
  ctx.fill();
  // sweeping beam
  const sweep = t * 0.7;
  const alpha = 0.12 + 0.08 * Math.sin(sweep * 2);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const dir of [-1, 1]) {
    const a = dir * (0.25 + 0.18 * Math.sin(sweep));
    const len = 190;
    const g = ctx.createLinearGradient(x, baseY - 46, x + Math.cos(a) * len, baseY - 46 + Math.sin(a) * len);
    g.addColorStop(0, `rgba(255, 226, 150, ${alpha * 2.2})`);
    g.addColorStop(1, 'rgba(255, 226, 150, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 46);
    ctx.lineTo(x + Math.cos(a - 0.1) * len, baseY - 46 + Math.sin(a - 0.1) * len);
    ctx.lineTo(x + Math.cos(a + 0.1) * len, baseY - 46 + Math.sin(a + 0.1) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

/** A small pier with lanterns and waving rescuees. */
export function drawPier(ctx, rect, state, t, opts = {}) {
  const horizonY = opts.horizonY ?? rect.y + rect.h * 0.6;
  const x = opts.x ?? rect.x + rect.w * 0.68;
  const y = opts.y ?? horizonY + 44;
  const count = opts.count ?? 2;
  ctx.save();
  // pier deck
  ctx.fillStyle = '#3c2a1e';
  ctx.fillRect(x - 34, y, 68, 5);
  ctx.fillStyle = '#5b4130';
  ctx.fillRect(x - 34, y, 68, 2);
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = '#2b1d14';
    ctx.fillRect(x - 30 + i * 14, y + 4, 3, 12);
  }
  // lanterns
  for (const lx of [x - 30, x + 28]) {
    const glow = 0.6 + 0.4 * Math.sin(t * 3 + lx);
    ctx.fillStyle = `rgba(255, 178, 62, ${0.22 * glow})`;
    ctx.beginPath();
    ctx.arc(lx, y - 14, 9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(lx, y - 14, 2.2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#2b1d14';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx, y);
    ctx.lineTo(lx, y - 12);
    ctx.stroke();
  }
  // waving figures
  for (let i = 0; i < count; i += 1) {
    drawWavingFigure(ctx, x - 10 + i * 18, y, 0.85, t + i * 1.3, i === 0 ? '#f2e6c9' : '#ffb23e');
  }
  ctx.restore();
}

/** Distant rescue flares arcing over the bay. */
export function drawFlares(ctx, rect, state, t, opts = {}) {
  const horizonY = opts.horizonY ?? rect.y + rect.h * 0.6;
  const flares = opts.flares ?? [
    { x: 0.52, y: 0.2, phase: 0.2 },
    { x: 0.62, y: 0.12, phase: 0.65 },
  ];
  for (let i = 0; i < flares.length; i += 1) {
    const f = flares[i];
    const p = (t * 0.15 + f.phase) % 1;
    const x = rect.x + rect.w * f.x + p * 26;
    const y = horizonY - 90 * Math.sin(p * Math.PI) + rect.h * f.y * 0.2;
    ctx.save();
    // smoke trail
    ctx.strokeStyle = 'rgba(230, 220, 200, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 22, y + 18);
    ctx.quadraticCurveTo(x - 8, y + 6, x, y);
    ctx.stroke();
    // glow
    const g = ctx.createRadialGradient(x, y, 1, x, y, 16);
    g.addColorStop(0, 'rgba(255, 240, 190, 0.95)');
    g.addColorStop(0.3, 'rgba(255, 120, 60, 0.65)');
    g.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff2c4';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}
