// Chart card and chart overlay: coastline, lane, rings, plane marker, storm wall,
// gust cells and the three-front ETA forecast strip (LEAP A planning surface).

import { PALETTE, FONTS } from './config.js';
import { TAU, rad, paperCard, darkCard, text, drawIcon, fillRoundRect, strokeRoundRect, drawLightningBolt } from './drawing.js';
import { frontForecast, formatEta } from './stormFronts.js';

function drawChartCircle(ctx, cx, cy, r, model) {
  const chart = model.chart ?? {};
  const heading = model.flight?.heading ?? 277;
  ctx.save();
  // clip circle
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();
  // water
  const wg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  wg.addColorStop(0, '#0f4c5c');
  wg.addColorStop(0.55, '#1b6b73');
  wg.addColorStop(1, '#2a8a8a');
  ctx.fillStyle = wg;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // coastline / islands on the right and bottom
  ctx.fillStyle = '#e8d8b4';
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.45, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.3, cy - r * 0.35, cx + r * 0.55, cy + r * 0.05);
  ctx.quadraticCurveTo(cx + r * 0.8, cy + r * 0.35, cx + r * 0.5, cy + r);
  ctx.lineTo(cx + r, cy + r);
  ctx.lineTo(cx + r, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9b58e';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.72, cy + r * 0.42, r * 0.22, r * 0.16, 0.4, 0, TAU);
  ctx.fill();
  // karst islets
  ctx.fillStyle = '#3f7a6a';
  for (const [ix, iy, iw] of [[-0.5, -0.35, 0.16], [0.18, -0.55, 0.12], [-0.25, 0.48, 0.14], [0.34, 0.2, 0.1]]) {
    ctx.beginPath();
    ctx.ellipse(cx + ix * r, cy + iy * r, iw * r, iw * r * 0.62, 0, 0, TAU);
    ctx.fill();
  }
  // storm wall on the left: dark mass with lightning
  const wallX = cx - r * 0.72;
  const wallG = ctx.createLinearGradient(cx - r, 0, cx - r * 0.15, 0);
  wallG.addColorStop(0, 'rgba(5, 16, 26, 0.95)');
  wallG.addColorStop(0.6, 'rgba(12, 34, 48, 0.82)');
  wallG.addColorStop(1, 'rgba(12, 34, 48, 0)');
  ctx.fillStyle = wallG;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy - r);
  ctx.lineTo(wallX + r * 0.32, cy - r);
  ctx.quadraticCurveTo(wallX + r * 0.48, cy - r * 0.2, wallX + r * 0.24, cy + r * 0.2);
  ctx.quadraticCurveTo(wallX + r * 0.42, cy + r * 0.62, wallX + r * 0.05, cy + r);
  ctx.lineTo(cx - r, cy + r);
  ctx.closePath();
  ctx.fill();
  drawLightningBolt(ctx, cx - r * 0.56, cy - r * 0.42, 0.36, 4, '#fff2c4', 0.9);
  // route line
  const courseLen = chart.courseLength ?? 3.2;
  const planeS = chart.planeS ?? 2.3;
  const planeLat = chart.planeLat ?? 0;
  const mapS = (s) => cy + r * 0.86 - (s / courseLen) * r * 1.72;
  const mapLat = (lat) => cx + (lat / 0.3) * r * 0.7;
  ctx.strokeStyle = 'rgba(255, 178, 62, 0.75)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(mapLat(0), mapS(0));
  ctx.lineTo(mapLat(0), mapS(courseLen));
  ctx.stroke();
  ctx.setLineDash([]);
  // lane marker at threshold
  const laneY = mapS(courseLen);
  ctx.strokeStyle = '#fff2c4';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.2, laneY);
  ctx.lineTo(cx + r * 0.2, laneY);
  ctx.stroke();
  text(ctx, chart.runway ?? '27', cx + r * 0.28, laneY + 3, { size: 7, family: FONTS.ui, weight: 800, color: '#fff2c4', align: 'center' });
  // rings
  const rings = chart.rings ?? [];
  for (const ring of rings) {
    const rx = mapLat(ring.lat ?? 0);
    const ry = mapS(ring.s);
    const done = ring.threaded || ring.done;
    ctx.strokeStyle = done ? '#ffb23e' : 'rgba(255, 242, 196, 0.75)';
    ctx.lineWidth = done ? 1.6 : 1;
    ctx.beginPath();
    ctx.arc(rx, ry, 2.1, 0, TAU);
    ctx.stroke();
    if (done) {
      ctx.fillStyle = '#ffb23e';
      ctx.beginPath();
      ctx.arc(rx, ry, 1.1, 0, TAU);
      ctx.fill();
    }
  }
  // gust cells
  for (const cell of chart.cells ?? []) {
    const gx = mapLat(cell.lat ?? 0);
    const gy = mapS(cell.s);
    ctx.fillStyle = 'rgba(8, 22, 34, 0.72)';
    ctx.beginPath();
    ctx.ellipse(gx, gy, 5, 3.5, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 224, 230, 0.6)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(gx - 1.5, gy + 2);
    ctx.lineTo(gx - 3, gy + 7);
    ctx.moveTo(gx + 1.5, gy + 2);
    ctx.lineTo(gx, gy + 7);
    ctx.stroke();
  }
  // plane marker
  const px = mapLat(planeLat);
  const py = mapS(planeS);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(rad(heading - 270));
  ctx.fillStyle = '#ffb23e';
  ctx.strokeStyle = '#07131f';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4.2, 4.5);
  ctx.lineTo(0, 2.6);
  ctx.lineTo(-4.2, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // range rings
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.18)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.55, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // bezel
  ctx.save();
  ctx.strokeStyle = '#6e4f2a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 226, 170, 0.5)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, TAU);
  ctx.stroke();
  // north tick
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r - 1);
  ctx.lineTo(cx - 3, cy - r - 6);
  ctx.lineTo(cx + 3, cy - r - 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawChartCard(ctx, rect, model, opts = {}) {
  paperCard(ctx, rect, { radius: 6, accent: null });
  const r = 41;
  const cx = rect.x + 48;
  const cy = rect.y + 48;
  drawChartCircle(ctx, cx, cy, r, model);
  text(ctx, model.chart?.label ?? 'CHART 2.3 NM', rect.x + 8, rect.y + rect.h - 7, {
    size: 8.5,
    family: FONTS.ui,
    weight: 800,
    color: PALETTE.ink,
  });

  // front forecast strip on the right of the card
  const fx = rect.x + 98;
  const fy = rect.y + 10;
  text(ctx, 'FRONT ETA', fx, fy, { size: 6.5, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft });
  const forecast = model.forecast ?? [];
  for (let i = 0; i < forecast.length; i += 1) {
    const row = forecast[i];
    const y = fy + 10 + i * 24;
    // icon chip
    fillRoundRect(ctx, fx, y, 15, 15, 3, row.current ? PALETTE.amber : row.passed ? 'rgba(26,36,48,0.18)' : 'rgba(15,76,92,0.22)');
    drawIcon(ctx, row.icon, fx + 7.5, y + 7.5, 10, row.current ? PALETTE.ink : row.passed ? PALETTE.inkFaint : PALETTE.teal);
    text(ctx, row.short, fx + 19, y + 6, { size: 6.5, family: FONTS.ui, weight: 800, color: PALETTE.ink });
    const etaText = row.passed ? 'PASSED' : formatEta(row.etaSec);
    text(ctx, etaText, fx + 19, y + 14, {
      size: 7.5,
      family: FONTS.mono,
      weight: 700,
      color: row.current ? PALETTE.red : PALETTE.inkSoft,
    });
  }
}

export function drawChartOverlay(ctx, rect, model) {
  darkCard(ctx, rect, { fill: 'rgba(6, 17, 28, 0.97)', border: 'rgba(255, 178, 62, 0.55)', radius: 8, accent: PALETTE.amber });
  text(ctx, 'CHART - HA LONG BAY', rect.x + 18, rect.y + 24, { size: 16, family: FONTS.display, color: PALETTE.amber });
  text(ctx, 'N CLOSES  /  FRONT FORECAST', rect.x + rect.w - 18, rect.y + 22, { size: 8, color: PALETTE.cream, align: 'right' });
  const r = Math.min(rect.h * 0.36, 140);
  const cx = rect.x + 34 + r;
  const cy = rect.y + 50 + r;
  drawChartCircle(ctx, cx, cy, r, model);
  // forecast rows
  const fx = cx + r + 30;
  let fy = rect.y + 64;
  const forecast = model.forecast ?? [];
  for (const row of forecast) {
    fillRoundRect(ctx, fx, fy, rect.w - (fx - rect.x) - 24, 46, 5, row.current ? 'rgba(255, 178, 62, 0.16)' : 'rgba(255,255,255,0.05)');
    strokeRoundRect(ctx, fx + 0.5, fy + 0.5, rect.w - (fx - rect.x) - 25, 45, 5, row.current ? 'rgba(255,178,62,0.6)' : 'rgba(242,230,201,0.18)', 1);
    drawIcon(ctx, row.icon, fx + 24, fy + 23, 24, row.current ? PALETTE.amber : PALETTE.cream);
    text(ctx, row.name, fx + 46, fy + 19, { size: 12, family: FONTS.display, color: row.current ? PALETTE.amber : PALETTE.cream });
    text(ctx, row.passed ? 'PASSED BEHIND' : `ETA ${formatEta(row.etaSec)}`, fx + 46, fy + 34, { size: 10, family: FONTS.mono, color: row.current ? PALETTE.red : PALETTE.cream });
    fy += 54;
  }
  text(ctx, `WALL ${(model.front?.wallNm ?? 2.8).toFixed(1)} NM BEHIND  -  GUST ${Math.round(model.front?.gustNow ?? 32)} KT`, rect.x + 18, rect.y + rect.h - 18, {
    size: 10,
    family: FONTS.mono,
    color: PALETTE.amber,
  });
}
