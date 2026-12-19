// EVERYONE HOME debrief: flight-recorder graph, touchdown plan, grade, final score,
// sortie bars, fronts outrun, feat grid, incident log and buttons.

import { PALETTE, FONTS, DEBRIEF_LAYOUT } from './config.js';
import {
  text,
  paperCard,
  darkCard,
  fillRoundRect,
  strokeRoundRect,
  drawIcon,
  drawCheckbox,
  drawStamp,
  drawPill,
  drawKeyCap,
  drawProgressBar,
  TAU,
  clamp,
} from './drawing.js';
import { recorderGraphData } from './touchdownRecorder.js';
import { FEATS, featIcons } from './featLedger.js';
import { FRONTS } from './stormFronts.js';

export function debriefButtonAt(x, y) {
  const b = DEBRIEF_LAYOUT.buttons;
  const gap = 8;
  const bw = (b.w - gap * 2) / 3;
  for (let i = 0; i < 3; i += 1) {
    const bx = b.x + i * (bw + gap);
    if (x >= bx && x <= bx + bw && y >= b.y && y <= b.y + b.h) return ['again', 'same', 'hangar'][i];
  }
  return null;
}

function drawRecorderCard(ctx, rect, d, t) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { radius: 7, accent: PALETTE.red, accentSide: 'left', accentWidth: 4 });
  text(ctx, 'FLIGHT RECORDER - LAST LIGHT', x + 16, y + 18, { size: 9, family: FONTS.ui, weight: 800, color: PALETTE.redDark });
  text(ctx, 'WHAT HAPPENED', x + 16, y + 41, { size: 23, family: FONTS.display, color: PALETTE.ink });
  text(ctx, 'ALT TEAL / SPEED RED / EVENTS MARKED', x + w - 14, y + 41, { size: 6.8, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft, align: 'right' });

  const gx = x + 26;
  const gy = y + 58;
  const gw = w - 52;
  const gh = 164;
  const rec = d.recorder;
  const axisMaxAlt = d.graphAxis?.altMax ?? 720;
  const axisMaxSpeed = d.graphAxis?.speedMax ?? 116;
  const graph = recorderGraphData(rec, gw, gh, { axisMaxAlt, axisMaxSpeed });

  // plot background
  fillRoundRect(ctx, gx, gy, gw, gh, 4, 'rgba(26, 36, 48, 0.055)');
  strokeRoundRect(ctx, gx + 0.5, gy + 0.5, gw - 1, gh - 1, 4, 'rgba(26, 36, 48, 0.28)', 1);
  // grid
  ctx.strokeStyle = 'rgba(26, 36, 48, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i += 1) {
    const yy = gy + (i / 4) * gh;
    ctx.beginPath();
    ctx.moveTo(gx, yy);
    ctx.lineTo(gx + gw, yy);
    ctx.stroke();
  }
  for (let i = 0; i <= 5; i += 1) {
    const xx = gx + (i / 5) * gw;
    ctx.beginPath();
    ctx.moveTo(xx, gy);
    ctx.lineTo(xx, gy + gh);
    ctx.stroke();
  }
  // axis labels
  text(ctx, `ALT FT (MAX ${axisMaxAlt})`, gx, gy - 4, { size: 7.2, family: FONTS.ui, weight: 800, color: PALETTE.teal });
  text(ctx, `SPEED KT (MAX ${axisMaxSpeed})`, gx + gw, gy - 4, { size: 7.2, family: FONTS.ui, weight: 800, color: PALETTE.red, align: 'right' });
  // altitude fill
  if (graph.altPoints.length > 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy, gw, gh);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(gx + graph.altPoints[0].x, gy + gh);
    for (const p of graph.altPoints) ctx.lineTo(gx + p.x, gy + p.y);
    ctx.lineTo(gx + graph.altPoints[graph.altPoints.length - 1].x, gy + gh);
    ctx.closePath();
    ctx.fillStyle = 'rgba(27, 107, 115, 0.16)';
    ctx.fill();
    // altitude line
    ctx.strokeStyle = PALETTE.teal;
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    graph.altPoints.forEach((p, i) => (i === 0 ? ctx.moveTo(gx + p.x, gy + p.y) : ctx.lineTo(gx + p.x, gy + p.y)));
    ctx.stroke();
    // speed line
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 2;
    ctx.beginPath();
    graph.speedPoints.forEach((p, i) => (i === 0 ? ctx.moveTo(gx + p.x, gy + p.y) : ctx.lineTo(gx + p.x, gy + p.y)));
    ctx.stroke();
    // event markers
    for (let i = 0; i < graph.events.length; i += 1) {
      const ev = graph.events[i];
      const ex = gx + ev.x;
      ctx.strokeStyle = ev.type === 'touchdown' ? 'rgba(217, 67, 47, 0.75)' : 'rgba(255, 138, 31, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(ex, gy + 2);
      ctx.lineTo(ex, gy + gh - 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const ey = ev.y != null ? gy + ev.y : gy + 12;
      ctx.fillStyle = ev.type === 'touchdown' ? PALETTE.red : PALETTE.amberHot;
      ctx.beginPath();
      ctx.arc(ex, ey, 3, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = PALETTE.paper;
      ctx.lineWidth = 1;
      ctx.stroke();
      const label = ev.label ?? ev.type;
      const ly = i % 2 === 0 ? gy + 12 + (i % 3) * 9 : gy + gh - 10 - (i % 2) * 8;
      fillRoundRect(ctx, ex - 2, ly - 8, Math.max(26, label.length * 4.3 + 6), 10, 2, 'rgba(244, 234, 210, 0.86)');
      text(ctx, label, ex + 2, ly, { size: 6.2, family: FONTS.ui, weight: 800, color: PALETTE.ink });
    }
    ctx.restore();
  }
  // time ticks
  const tSpan = Math.max(1, graph.tMax - graph.tMin);
  for (let i = 0; i <= 5; i += 1) {
    const tt = graph.tMin + (i / 5) * tSpan;
    text(ctx, `${Math.round(tt)}s`, gx + (i / 5) * gw, gy + gh + 11, { size: 6.5, family: FONTS.mono, weight: 700, color: PALETTE.inkSoft, align: i === 0 ? 'left' : i === 5 ? 'right' : 'center' });
  }

  // divider
  ctx.strokeStyle = 'rgba(26,36,48,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 242);
  ctx.lineTo(x + w - 14, y + 242);
  ctx.stroke();
  text(ctx, 'TOUCHDOWN PLAN', x + 16, y + 258, { size: 11, family: FONTS.display, color: PALETTE.ink });
  text(ctx, `LANE ${d.touchdown?.runway ?? '27'} - FINAL APPROACH`, x + w - 14, y + 257, { size: 7, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft, align: 'right' });

  // plan strip
  const px = x + 16;
  const py = y + 266;
  const pw = w - 32;
  const ph = h - 266 - 10;
  // lane diagram
  const lw = 208;
  const lh = ph - 8;
  const lx = px + 4;
  const ly = py + 4;
  fillRoundRect(ctx, lx, ly, lw, lh, 4, '#15323c');
  strokeRoundRect(ctx, lx + 0.5, ly + 0.5, lw - 1, lh - 1, 4, 'rgba(26,36,48,0.5)', 1);
  // lane edges
  const laneLeft = lx + 34;
  const laneRight = lx + lw - 34;
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(laneLeft, ly + 8);
  ctx.lineTo(laneLeft - 12, ly + lh - 8);
  ctx.moveTo(laneRight, ly + 8);
  ctx.lineTo(laneRight + 12, ly + lh - 8);
  ctx.stroke();
  // dashed centreline
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo((laneLeft + laneRight) / 2, ly + 8);
  ctx.lineTo((laneLeft + laneRight) / 2, ly + lh - 8);
  ctx.stroke();
  ctx.setLineDash([]);
  // threshold bars
  ctx.strokeStyle = 'rgba(242,230,201,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const bx = laneLeft - 4 + (i / 4) * (laneRight - laneLeft + 8);
    ctx.beginPath();
    ctx.moveTo(bx, ly + 10);
    ctx.lineTo(bx, ly + 20);
    ctx.stroke();
  }
  text(ctx, d.touchdown?.runway ?? '27', (laneLeft + laneRight) / 2, ly + 34, { size: 20, family: FONTS.display, color: 'rgba(242,230,201,0.85)', align: 'center' });
  // touchdown diamond
  const tdx = lx + lw * 0.53;
  const tdy = ly + lh * 0.64;
  ctx.save();
  ctx.translate(tdx, tdy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(-6, -6, 12, 12);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-6, -6, 12, 12);
  ctx.restore();
  // aim markers
  ctx.strokeStyle = 'rgba(255, 178, 62, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(tdx - 24, tdy);
  ctx.lineTo(tdx - 12, tdy);
  ctx.moveTo(tdx + 12, tdy);
  ctx.lineTo(tdx + 24, tdy);
  ctx.stroke();
  // greaser stamp
  drawStamp(ctx, 'GREASER', lx + lw - 58, ly + lh - 22, { angle: -0.12, color: PALETTE.amber, size: 15, alpha: 0.95 });
  text(ctx, 'TOUCHDOWN', tdx, tdy + 20, { size: 6.5, family: FONTS.ui, weight: 800, color: PALETTE.amber, align: 'center' });

  // stat boxes 2x2
  const sx = lx + lw + 8;
  const sw = pw - lw - 16;
  const boxW = (sw - 6) / 2;
  const boxH = (lh - 6) / 2;
  const td = d.touchdown ?? {};
  const stats = [
    { label: 'SINK', value: `${td.sink ?? 176} FPM` },
    { label: 'SPEED', value: `${td.speed ?? 52} KT` },
    { label: 'OFF CL', value: `${td.offCl ?? 1.7} M` },
    { label: 'CRAB', value: `${td.crab ?? 3}deg` },
  ];
  for (let i = 0; i < stats.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = sx + col * (boxW + 6);
    const by = ly + row * (boxH + 6);
    fillRoundRect(ctx, bx, by, boxW, boxH, 3, 'rgba(26,36,48,0.06)');
    strokeRoundRect(ctx, bx + 0.5, by + 0.5, boxW - 1, boxH - 1, 3, 'rgba(26,36,48,0.28)', 1);
    text(ctx, stats[i].label, bx + 8, by + 14, { size: 7, family: FONTS.ui, weight: 800, color: PALETTE.redDark });
    text(ctx, stats[i].value, bx + 8, by + boxH - 9, { size: 16, family: FONTS.display, color: PALETTE.ink, maxWidth: boxW - 14 });
  }
}

function drawTopRightCard(ctx, rect, d, t) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { radius: 7, accent: PALETTE.amber, accentSide: 'top', accentWidth: 4 });
  // grade stamp
  const gx = x + 62;
  const gy = y + 92;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(-0.1);
  ctx.fillStyle = 'rgba(217, 67, 47, 0.08)';
  ctx.beginPath();
  ctx.roundRect(-46, -52, 92, 104, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-46, -52, 92, 104, 8);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(217, 67, 47, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-40, -46, 80, 92, 5);
  ctx.stroke();
  text(ctx, d.grade ?? 'S', 0, 24, { size: 78, family: FONTS.display, color: PALETTE.red, align: 'center' });
  text(ctx, 'FINAL GRADE', 0, 44, { size: 7.5, family: FONTS.ui, weight: 800, color: PALETTE.redDark, align: 'center' });
  ctx.restore();
  // score block
  const sx = x + 124;
  text(ctx, 'FINAL SCORE', sx, y + 30, { size: 8, family: FONTS.ui, weight: 800, color: PALETTE.redDark });
  text(ctx, String(d.finalScore ?? 250304), sx, y + 62, { size: 28, family: FONTS.display, color: PALETTE.ink, maxWidth: 124 });
  if (d.newBest) {
    drawStamp(ctx, 'NEW BEST!', sx + 58, y + 88, { angle: -0.12, color: PALETTE.red, size: 16, alpha: 0.95 });
  }
  text(ctx, `SEED ${d.seed ?? 9} - ${d.sorties ?? 9} SORTIES`, sx, y + 122, { size: 7.2, family: FONTS.mono, weight: 700, color: PALETTE.inkSoft });
  text(ctx, 'ALL SORTIES FLOWN BEFORE LANDFALL', sx, y + 136, { size: 6.8, family: FONTS.ui, weight: 800, color: PALETTE.teal, maxWidth: 124 });
  // tiny route line
  ctx.strokeStyle = 'rgba(26,36,48,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, y + 148);
  ctx.lineTo(sx + 118, y + 148);
  ctx.stroke();
  text(ctx, 'HAI AU 07 - EVERYONE HOME', sx, y + 164, { size: 6.8, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft });

  // eight stat boxes 2 cols x 4 rows
  const stats = d.stats ?? [];
  const bx0 = x + 256;
  const by0 = y + 12;
  const colW = (w - 266) / 2;
  const rowH = 39;
  for (let i = 0; i < stats.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = bx0 + col * (colW + 6);
    const by = by0 + row * (rowH + 3);
    fillRoundRect(ctx, bx, by, colW, rowH, 3, 'rgba(26,36,48,0.06)');
    strokeRoundRect(ctx, bx + 0.5, by + 0.5, colW - 1, rowH - 1, 3, 'rgba(26,36,48,0.24)', 1);
    text(ctx, stats[i].label, bx + 7, by + 12, { size: 6.2, family: FONTS.ui, weight: 800, color: PALETTE.redDark, maxWidth: colW - 10 });
    text(ctx, stats[i].value, bx + 7, by + rowH - 7, {
      size: stats[i].value.length > 8 ? 8.5 : 12,
      family: stats[i].value.length > 8 ? FONTS.ui : FONTS.display,
      weight: stats[i].value.length > 8 ? 800 : 400,
      color: PALETTE.ink,
      maxWidth: colW - 12,
    });
  }
}

function drawBarsCard(ctx, rect, d, t) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { radius: 7, accent: null });
  text(ctx, 'SCORE BY SORTIE', x + 14, y + 20, { size: 12, family: FONTS.display, color: PALETTE.ink });
  text(ctx, '9 BARS', x + w - 12, y + 19, { size: 7, family: FONTS.ui, weight: 800, color: PALETTE.redDark, align: 'right' });
  ctx.strokeStyle = 'rgba(26,36,48,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 27);
  ctx.lineTo(x + w - 12, y + 27);
  ctx.stroke();

  const bars = d.bars ?? [];
  const maxScore = Math.max(1, ...bars.map((b) => b.score));
  const areaX = x + 18;
  const areaY = y + 42;
  const areaW = w - 36;
  const areaH = h - 42 - 40;
  // grid
  for (let i = 0; i <= 3; i += 1) {
    const gy = areaY + (i / 3) * areaH;
    ctx.strokeStyle = 'rgba(26,36,48,0.12)';
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(areaX, gy);
    ctx.lineTo(areaX + areaW, gy);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // baseline
  ctx.strokeStyle = 'rgba(26,36,48,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(areaX, areaY + areaH);
  ctx.lineTo(areaX + areaW, areaY + areaH);
  ctx.stroke();
  const n = Math.max(1, bars.length);
  const gap = 6;
  const bw = (areaW - gap * (n - 1)) / n;
  for (let i = 0; i < bars.length; i += 1) {
    const b = bars[i];
    const bh = Math.max(4, (b.score / maxScore) * (areaH - 12));
    const bx = areaX + i * (bw + gap);
    const by = areaY + areaH - bh;
    const last = i === bars.length - 1;
    const fill = last ? PALETTE.red : b.grade === 'S' ? PALETTE.tealMid : b.grade === 'A' ? PALETTE.amberHot : PALETTE.steel;
    fillRoundRect(ctx, bx, by, bw, bh, 2.5, fill);
    // highlight cap
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(bx + 2, by + 2, bw - 4, 2);
    // score value
    text(ctx, String(Math.round(b.score / 100) / 10).replace('.', '') + 'k', bx + bw / 2, by - 4, {
      size: 6.2,
      family: FONTS.mono,
      weight: 700,
      color: last ? PALETTE.redDark : PALETTE.inkSoft,
      align: 'center',
    });
    // label
    text(ctx, b.label ?? `${b.sortieId}${b.grade}`, bx + bw / 2, areaY + areaH + 15, {
      size: 8.2,
      family: FONTS.ui,
      weight: 800,
      color: last ? PALETTE.redDark : PALETTE.ink,
      align: 'center',
    });
  }
  // footer
  text(ctx, `TOTAL ${d.finalScore ?? 250304}`, x + 14, y + h - 9, { size: 9, family: FONTS.mono, weight: 700, color: PALETTE.redDark });
  text(ctx, 'LAST BAR TALLEST', x + w - 12, y + h - 9, { size: 6.4, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft, align: 'right' });
}

function drawFrontsCard(ctx, rect, d, t) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { radius: 7, accent: null });
  text(ctx, 'FRONTS OUTRUN', x + 12, y + 19, { size: 11, family: FONTS.display, color: PALETTE.ink });
  text(ctx, '3/3', x + w - 12, y + 18, { size: 9, family: FONTS.ui, weight: 800, color: PALETTE.green, align: 'right' });
  const fronts = d.fronts ?? FRONTS.map((f) => ({ name: f.name, icon: f.icon, outrun: true }));
  for (let i = 0; i < fronts.length; i += 1) {
    const f = fronts[i];
    const ry = y + 34 + i * 24;
    ctx.fillStyle = 'rgba(26,36,48,0.07)';
    ctx.beginPath();
    ctx.arc(x + 22, ry + 7, 9, 0, TAU);
    ctx.fill();
    drawIcon(ctx, f.icon, x + 22, ry + 7, 12, PALETTE.teal);
    text(ctx, f.name, x + 37, ry + 10, { size: 9, family: FONTS.ui, weight: 800, color: PALETTE.ink });
    text(ctx, 'OUTRUN', x + w - 12, ry + 10, { size: 7.5, family: FONTS.ui, weight: 800, color: PALETTE.green, align: 'right' });
  }
}

function drawFeatsCard(ctx, rect, d, t) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { radius: 7, accent: null });
  const earnedIds = d.feats?.earnedIds ?? [];
  const icons = featIcons(earnedIds);
  text(ctx, `FEATS ${earnedIds.length}/${d.feats?.total ?? FEATS.length}`, x + 12, y + 19, { size: 12, family: FONTS.display, color: PALETTE.ink });
  text(ctx, 'EARNED LIT', x + w - 12, y + 18, { size: 6.8, family: FONTS.ui, weight: 800, color: PALETTE.redDark, align: 'right' });
  const cols = 10;
  const cellW = (w - 24) / cols;
  const cellH = 28;
  const startX = x + 12;
  const startY = y + 30;
  for (let i = 0; i < icons.length; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = startX + col * cellW + cellW / 2;
    const cy = startY + row * cellH + 11;
    const earned = icons[i].earned;
    ctx.fillStyle = earned ? PALETTE.amber : 'rgba(26,36,48,0.10)';
    ctx.beginPath();
    ctx.arc(cx, cy, 9.5, 0, TAU);
    ctx.fill();
    if (earned) {
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    drawIcon(ctx, icons[i].icon, cx, cy, 11, earned ? PALETTE.ink : 'rgba(26,36,48,0.32)');
  }
  text(ctx, '20 FEATS - 7 LIT ON THIS RUN', x + 12, y + h - 7, { size: 6.4, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft });
}

function drawButtons(ctx, d) {
  const b = DEBRIEF_LAYOUT.buttons;
  const gap = 8;
  const bw = (b.w - gap * 2) / 3;
  const labels = [
    { key: 'R', label: 'FLY AGAIN', fill: PALETTE.amber, color: PALETTE.ink, border: '#7a4a12' },
    { key: 'S', label: 'SAME SEED', fill: 'rgba(8,21,33,0.94)', color: PALETTE.cream, border: 'rgba(255,178,62,0.5)' },
    { key: 'ESC', label: 'HANGAR', fill: 'rgba(8,21,33,0.94)', color: PALETTE.cream, border: 'rgba(255,178,62,0.5)' },
  ];
  for (let i = 0; i < 3; i += 1) {
    const bx = b.x + i * (bw + gap);
    fillRoundRect(ctx, bx, b.y, bw, b.h, 5, labels[i].fill);
    strokeRoundRect(ctx, bx + 0.5, b.y + 0.5, bw - 1, b.h - 1, 5, labels[i].border, 1.2);
    const kw = drawKeyCap(ctx, labels[i].key, bx + 12, b.y + 10, {
      size: 8,
      height: 14,
      padX: 4,
      bg: i === 0 ? 'rgba(26,36,48,0.18)' : 'rgba(255,255,255,0.1)',
      color: labels[i].color,
      border: i === 0 ? 'rgba(26,36,48,0.4)' : 'rgba(242,230,201,0.4)',
    });
    text(ctx, labels[i].label, bx + 18 + kw, b.y + 21, { size: 11, family: FONTS.ui, weight: 800, color: labels[i].color });
  }
}

export function drawDebriefScreen(ctx, model, t = 0) {
  // background
  const bg = ctx.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, '#0a1b2b');
  bg.addColorStop(0.5, '#0c2233');
  bg.addColorStop(1, '#050b10');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 640);
  // faint storm/sea bands
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#1b6b73' : '#07131f';
    ctx.beginPath();
    ctx.ellipse(800, 500 + i * 18, 420, 26, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  const d = model.debrief ?? {};
  // title
  text(ctx, d.title ?? 'EVERYONE HOME', 24, 56, {
    size: 56,
    family: FONTS.display,
    color: PALETTE.amber,
    stroke: 'rgba(7,19,31,0.92)',
    strokeWidth: 7,
    shadow: 'rgba(0,0,0,0.55)',
  });
  // black bar
  ctx.fillStyle = '#06111c';
  ctx.fillRect(0, 64, 1024, 28);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(0, 64, 6, 28);
  text(ctx, d.landfallLine ?? 'TYPHOON No. 9 MADE LANDFALL 3:44 AFTER HAI AU 07 TOUCHED DOWN - 9/9 RESCUED', 24, 82, {
    size: 14,
    family: FONTS.display,
    color: PALETTE.amber,
    maxWidth: 980,
  });

  drawRecorderCard(ctx, DEBRIEF_LAYOUT.recorder, d, t);
  drawTopRightCard(ctx, DEBRIEF_LAYOUT.topRight, d, t);
  drawBarsCard(ctx, DEBRIEF_LAYOUT.bars, d, t);
  drawFrontsCard(ctx, DEBRIEF_LAYOUT.fronts, d, t);
  drawFeatsCard(ctx, DEBRIEF_LAYOUT.feats, d, t);

  // incident log
  const inc = DEBRIEF_LAYOUT.incident;
  fillRoundRect(ctx, inc.x, inc.y, inc.w, inc.h, 4, 'rgba(7, 19, 31, 0.94)');
  strokeRoundRect(ctx, inc.x + 0.5, inc.y + 0.5, inc.w - 1, inc.h - 1, 4, 'rgba(255, 178, 62, 0.4)', 1);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(inc.x, inc.y, 5, inc.h);
  text(ctx, 'INCIDENT LOG', inc.x + 12, inc.y + 18, { size: 7.2, family: FONTS.ui, weight: 800, color: PALETTE.amber });
  text(ctx, d.incident ?? '', inc.x + 84, inc.y + 18, { size: 8.2, family: FONTS.ui, weight: 700, color: PALETTE.cream, maxWidth: inc.w - 92 });

  drawButtons(ctx, d);

  // seed line
  const sl = DEBRIEF_LAYOUT.seedLine;
  text(ctx, `SEED ${d.seed ?? 9} - ${d.sorties ?? 9} SORTIES`, sl.x + 4, sl.y + 12, { size: 8.5, family: FONTS.mono, weight: 700, color: PALETTE.amber });
  text(ctx, 'HAI AU 07 - RESCUE FLYING BOAT - HA LONG BAY', sl.x + sl.w - 4, sl.y + 12, { size: 7.5, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.55)', align: 'right' });
}
