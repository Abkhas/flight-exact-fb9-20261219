// Turnaround screen: dusk ramp with Hai Au 07, Chu Tu and the tool stand, the
// sortie board, the airframe card and three priced cards (REFUEL / REPAIR / REFIT).

import { PALETTE, FONTS, TURNAROUND_LAYOUT } from './config.js';
import {
  text,
  paperCard,
  darkCard,
  fillRoundRect,
  strokeRoundRect,
  drawIcon,
  drawPill,
  drawKeyCap,
  drawStamp,
  drawProgressBar,
  drawAvatar,
  drawLightningBolt,
  TAU,
  clamp,
} from './drawing.js';
import { drawFlyingBoatParked } from './flyingBoat.js';
import { drawAirframeDiagram } from './airframeDiagram.js';
import { drawMechanicFigure, drawToolStand, drawMechanicCard } from './mechanicCrew.js';

export function turnaroundCardAt(x, y) {
  for (let i = 0; i < TURNAROUND_LAYOUT.cards.length; i += 1) {
    const r = TURNAROUND_LAYOUT.cards[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i + 1;
  }
  return 0;
}

function drawRampBackground(ctx, model, t) {
  // dusk sky
  const horizonY = 268;
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 20);
  sky.addColorStop(0, '#071726');
  sky.addColorStop(0.3, '#0f3044');
  sky.addColorStop(0.55, '#22515e');
  sky.addColorStop(0.76, '#b06e48');
  sky.addColorStop(0.9, '#ff9a4a');
  sky.addColorStop(1, '#ffcf7a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, horizonY + 20);

  // sun low over the bay
  const sunX = 250;
  const sunY = horizonY - 34;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 190, 96, 0.55)');
  glow.addColorStop(0.6, 'rgba(255, 140, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 150, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffe3a0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, TAU);
  ctx.fill();

  // storm wall on the right
  const wallG = ctx.createLinearGradient(620, 0, 1024, 0);
  wallG.addColorStop(0, 'rgba(10, 26, 40, 0)');
  wallG.addColorStop(0.35, 'rgba(10, 26, 40, 0.75)');
  wallG.addColorStop(1, '#06131f');
  ctx.fillStyle = wallG;
  ctx.beginPath();
  ctx.moveTo(640, 0);
  ctx.lineTo(1024, 0);
  ctx.lineTo(1024, horizonY + 10);
  ctx.lineTo(700, horizonY + 6);
  ctx.quadraticCurveTo(660, 180, 700, 100);
  ctx.quadraticCurveTo(670, 50, 640, 0);
  ctx.closePath();
  ctx.fill();
  // billows
  for (let i = 0; i < 8; i += 1) {
    const cx = 760 + i * 34;
    const cy = 40 + (i % 3) * 48;
    const r = 42 + (i % 4) * 14;
    const g = ctx.createRadialGradient(cx - 10, cy - 10, 2, cx, cy, r);
    g.addColorStop(0, 'rgba(50, 86, 104, 0.9)');
    g.addColorStop(0.6, 'rgba(18, 44, 62, 0.95)');
    g.addColorStop(1, 'rgba(8, 22, 34, 0.95)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
  }
  const flash = Math.pow(Math.max(0, Math.sin(t * 1.9 + 4) * Math.sin(t * 6.1 + 8)), 3);
  if (flash > 0.1) {
    drawLightningBolt(ctx, 860, 36, 1.1, 12, '#fff2c4', flash * 0.9);
  }

  // karst silhouettes at horizon
  for (let i = 0; i < 9; i += 1) {
    const cx = 40 + i * 118;
    const h = 34 + ((i * 37) % 50);
    const w = 46 + ((i * 19) % 30);
    ctx.fillStyle = i % 2 === 0 ? '#123640' : '#0d2a35';
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, horizonY + 4);
    ctx.quadraticCurveTo(cx - w * 0.4, horizonY - h * 0.6, cx - w * 0.16, horizonY - h);
    ctx.quadraticCurveTo(cx + w * 0.1, horizonY - h * 1.08, cx + w * 0.26, horizonY - h * 0.72);
    ctx.quadraticCurveTo(cx + w * 0.46, horizonY - h * 0.34, cx + w / 2, horizonY + 4);
    ctx.closePath();
    ctx.fill();
  }

  // sea band
  const sea = ctx.createLinearGradient(0, horizonY, 0, horizonY + 54);
  sea.addColorStop(0, '#2a6f78');
  sea.addColorStop(1, '#0c3542');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, 1024, 54);
  // sun glints
  for (let i = 0; i < 16; i += 1) {
    const y = horizonY + 6 + i * 2.8;
    const w = 20 + i * 9;
    ctx.strokeStyle = `rgba(255, 205, 120, ${0.42 - i * 0.02})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sunX - w / 2 + Math.sin(t * 1.4 + i) * 8, y);
    ctx.lineTo(sunX + w / 2 + Math.sin(t * 1.4 + i) * 8, y);
    ctx.stroke();
  }

  // ramp foreground
  const ramp = ctx.createLinearGradient(0, 300, 0, 640);
  ramp.addColorStop(0, '#26363d');
  ramp.addColorStop(0.3, '#1a2931');
  ramp.addColorStop(0.75, '#0d1820');
  ramp.addColorStop(1, '#070f15');
  ctx.fillStyle = ramp;
  ctx.beginPath();
  ctx.moveTo(0, 322);
  ctx.lineTo(1024, 300);
  ctx.lineTo(1024, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();
  // wet edge highlight
  ctx.strokeStyle = 'rgba(255, 170, 90, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 322);
  ctx.lineTo(1024, 300);
  ctx.stroke();
  // perspective plank lines
  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i += 1) {
    const y = 330 + i * 26;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y - 6);
    ctx.stroke();
  }
  for (let i = 0; i < 14; i += 1) {
    const x = 40 + i * 78;
    ctx.beginPath();
    ctx.moveTo(x, 310);
    ctx.lineTo(x + (x - 512) * 0.22, 640);
    ctx.stroke();
  }
  // puddles with warm reflections
  for (const p of [{ x: 360, y: 322, w: 140, h: 16 }, { x: 650, y: 334, w: 180, h: 18 }, { x: 160, y: 348, w: 120, h: 14 }]) {
    const pg = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0);
    pg.addColorStop(0, 'rgba(255, 170, 90, 0.06)');
    pg.addColorStop(0.5, 'rgba(255, 190, 110, 0.24)');
    pg.addColorStop(1, 'rgba(255, 170, 90, 0.06)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, p.y, p.w / 2, p.h / 2, 0, 0, TAU);
    ctx.fill();
  }

  // fuel drums on the right
  for (let i = 0; i < 3; i += 1) {
    const dx = 866 + i * 34;
    const dy = 310 - (i === 1 ? 8 : 0);
    ctx.fillStyle = i === 1 ? '#b23a2a' : '#3c6e78';
    ctx.fillRect(dx, dy - 34, 26, 34);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(dx, dy - 24, 26, 3);
    ctx.fillRect(dx, dy - 12, 26, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(dx + 4, dy - 32, 4, 28);
  }
}

function drawSortieBoard(ctx, rect, model) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { radius: 6, accent: PALETTE.red, accentSide: 'left', accentWidth: 4 });
  text(ctx, 'SORTIE BOARD', x + 12, y + 19, { size: 13, family: FONTS.display, color: PALETTE.ink });
  text(ctx, `${model.sortiesFlown ?? 4}/9 FLOWN`, x + w - 8, y + 18, { size: 9, family: FONTS.ui, weight: 800, color: PALETTE.redDark, align: 'right' });
  ctx.strokeStyle = 'rgba(26,36,48,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 26);
  ctx.lineTo(x + w - 8, y + 26);
  ctx.stroke();
  const rows = model.board ?? [];
  const rowH = 19.2;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const ry = y + 36 + i * rowH;
    const isNext = row.status === 'next';
    const locked = row.status === 'locked';
    if (isNext) {
      fillRoundRect(ctx, x + 8, ry - 2, w - 16, rowH - 1, 3, 'rgba(255, 178, 62, 0.28)');
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(x + 8, ry - 2, 3, rowH - 1);
    }
    ctx.globalAlpha = locked ? 0.42 : 1;
    drawIcon(ctx, row.icon ?? 'check', x + 21, ry + 7, 11, isNext ? PALETTE.redDark : locked ? PALETTE.inkFaint : PALETTE.ink);
    text(ctx, `${row.id}. ${row.name}`, x + 32, ry + 10, {
      size: 8.6,
      family: FONTS.ui,
      weight: isNext ? 800 : 700,
      color: isNext ? PALETTE.ink : locked ? PALETTE.inkFaint : PALETTE.ink,
      maxWidth: w - 80,
    });
    if (row.grade) {
      const gcol = row.grade === 'S' ? PALETTE.green : row.grade === 'A' ? PALETTE.amberHot : PALETTE.red;
      fillRoundRect(ctx, x + w - 28, ry + 1, 18, 13, 2.5, 'rgba(255,255,255,0.35)');
      strokeRoundRect(ctx, x + w - 27.5, ry + 1.5, 17, 12, 2.5, gcol, 1.2);
      text(ctx, row.grade, x + w - 19, ry + 11, { size: 10, family: FONTS.display, color: gcol, align: 'center' });
    } else if (isNext) {
      drawPill(ctx, 'NEXT', x + w - 45, ry + 1, 34, 13, { fill: PALETTE.red, color: PALETTE.cream, size: 7, weight: 800 });
    } else if (locked) {
      text(ctx, 'LOCKED', x + w - 10, ry + 10, { size: 6.2, family: FONTS.ui, weight: 800, color: PALETTE.inkFaint, align: 'right' });
    }
    ctx.globalAlpha = 1;
  }
}

function drawTurnaroundAirframe(ctx, rect, model) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { radius: 6, accent: null });
  const air = model.airframe ?? {};
  const d = air.damage ?? {};
  text(ctx, 'AIRFRAME', x + 10, y + 15, { size: 8, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft });
  text(ctx, `${Math.round(air.pct ?? 87)}%`, x + 10, y + 45, { size: 31, family: FONTS.display, color: PALETTE.red });
  drawAirframeDiagram(ctx, x + w - 44, y + 42, 0.58, d, { labels: true });

  const lines = [
    { label: `LEFT FLOAT ${Math.round(d.leftFloat ?? 42)}%`, detail: 'floats bent: pulls left', color: PALETTE.red },
    { label: `HULL ${Math.round(d.hull ?? 71)}%`, detail: 'hull weeping at the chine', color: PALETTE.amberHot },
    { label: `GEAR ${Math.round(d.gear ?? 83)}%`, detail: 'gear strained on the hard landing', color: PALETTE.amberHot },
  ];
  let ly = y + 68;
  for (const line of lines) {
    ctx.fillStyle = line.color;
    ctx.fillRect(x + 10, ly - 8, 3, 9);
    text(ctx, line.label, x + 17, ly, { size: 8.8, family: FONTS.ui, weight: 800, color: line.color, maxWidth: 120 });
    text(ctx, line.detail, x + 17, ly + 9, { size: 6.3, family: FONTS.ui, weight: 600, color: PALETTE.inkSoft, maxWidth: 120 });
    ly += 21;
  }
  // fuel bar
  const fuelPct = air.fuelPct ?? 25;
  const fuelKg = air.fuelKg ?? 222;
  text(ctx, `FUEL ${fuelPct}% - ${fuelKg} KG`, x + 10, ly + 2, { size: 8.6, family: FONTS.ui, weight: 800, color: PALETTE.ink });
  drawProgressBar(ctx, x + 10, ly + 7, w - 20, 6, fuelPct / 100, { bg: 'rgba(26,36,48,0.14)', fill: PALETTE.amber, border: 'rgba(26,36,48,0.3)' });
  ly += 24;
  text(ctx, `PAYLOAD ${air.payload ?? 'NONE'}`, x + 10, ly + 2, { size: 8, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft });
  text(ctx, `REFITS ${air.refits ?? 2}/18 - RESCUED ${air.rescued ?? 1}`, x + 10, ly + 16, { size: 8, family: FONTS.ui, weight: 800, color: PALETTE.ink });
  // save slot
  const slot = air.slot ?? { label: 'SAVE SLOT 1 - 44% - 52 MIN LEFT' };
  fillRoundRect(ctx, x + 8, y + h - 30, w - 16, 22, 3, 'rgba(15, 76, 92, 0.14)');
  strokeRoundRect(ctx, x + 8.5, y + h - 29.5, w - 17, 21, 3, 'rgba(15, 76, 92, 0.4)', 0.8);
  text(ctx, slot.label, x + 14, y + h - 15, { size: 7.6, family: FONTS.ui, weight: 800, color: PALETTE.teal, maxWidth: w - 28 });
}

function drawTurnaroundCard(ctx, rect, card, opts = {}) {
  const { x, y, w, h } = rect;
  const { hovered = false, t = 0 } = opts;
  const lift = hovered ? 6 : 0;
  const yy = y - lift;
  const accent = card.kind === 'refuel' ? PALETTE.amber : card.kind === 'repair' ? PALETTE.red : PALETTE.tealMid;
  // shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = hovered ? 22 : 14;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = hovered ? 10 : 6;
  fillRoundRect(ctx, x, yy, w, h, 7, PALETTE.paper);
  ctx.restore();
  strokeRoundRect(ctx, x + 0.5, yy + 0.5, w - 1, h - 1, 7, hovered ? PALETTE.amber : 'rgba(40,32,20,0.4)', hovered ? 2 : 1);
  // top accent band
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, yy, w, h, 7);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(x, yy, w, 7);
  ctx.restore();

  // title
  text(ctx, card.title, x + 16, yy + 46, { size: 36, family: FONTS.display, color: PALETTE.ink, shadow: 'rgba(255,255,255,0.4)' });
  // take badge
  drawPill(ctx, card.take, x + w - 94, yy + 18, 80, 22, { fill: accent, color: card.kind === 'refit' ? PALETTE.cream : PALETTE.ink, size: 9, weight: 800 });
  // icon roundel
  ctx.fillStyle = 'rgba(26,36,48,0.08)';
  ctx.beginPath();
  ctx.arc(x + 38, yy + 82, 21, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + 38, yy + 82, 21, 0, TAU);
  ctx.stroke();
  drawIcon(ctx, card.icon ?? 'refit', x + 38, yy + 82, 24, PALETTE.ink);
  // lines
  const lines = card.lines ?? [];
  for (let i = 0; i < lines.length; i += 1) {
    text(ctx, lines[i], x + 16, yy + 118 + i * 16, {
      size: i === 0 ? 10.8 : 9.6,
      family: FONTS.ui,
      weight: i === 0 ? 800 : 600,
      color: i === 0 ? PALETTE.ink : PALETTE.inkSoft,
      maxWidth: w - 30,
    });
  }
  // compact visual in the lower body of the card
  const midY = yy + 160;
  if (card.kind === 'refuel') {
    const from = card.delta?.fuelFrom ?? 25;
    const to = card.delta?.fuelTo ?? 95;
    text(ctx, `FUEL ${from}%`, x + 16, midY, { size: 7.8, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft });
    text(ctx, `${to}% - +${card.delta?.gainKg ?? 633} KG`, x + w - 16, midY, { size: 7.8, family: FONTS.ui, weight: 800, color: PALETTE.amberHot, align: 'right' });
    drawProgressBar(ctx, x + 16, midY + 6, w - 32, 8, from / 100, { bg: 'rgba(26,36,48,0.14)', fill: PALETTE.amber, border: 'rgba(26,36,48,0.3)' });
    ctx.fillStyle = 'rgba(255, 138, 31, 0.34)';
    ctx.fillRect(x + 16 + (w - 32) * (from / 100), midY + 6, (w - 32) * ((to - from) / 100), 8);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x + 16 + (w - 32) * (to / 100) - 1, midY + 4, 2, 12);
  } else if (card.kind === 'repair') {
    const from = card.delta?.fromPct ?? 42;
    const to = card.delta?.toPct ?? 87;
    const part = card.delta?.part === 'leftFloat' ? 'FLOAT' : card.delta?.part === 'hull' ? 'HULL' : 'GEAR';
    text(ctx, `${part} ${from}%`, x + 16, midY, { size: 7.8, family: FONTS.ui, weight: 800, color: PALETTE.red });
    text(ctx, `${to}% - SAFE`, x + w - 16, midY, { size: 7.8, family: FONTS.ui, weight: 800, color: PALETTE.green, align: 'right' });
    drawProgressBar(ctx, x + 16, midY + 6, w - 32, 8, from / 100, { bg: 'rgba(26,36,48,0.14)', fill: PALETTE.red, border: 'rgba(26,36,48,0.3)' });
    ctx.fillStyle = 'rgba(63, 154, 106, 0.42)';
    ctx.fillRect(x + 16 + (w - 32) * (from / 100), midY + 6, (w - 32) * ((to - from) / 100), 8);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x + 16 + (w - 32) * (to / 100) - 1, midY + 4, 2, 12);
  } else {
    text(ctx, 'LONG LEGS 1/6', x + 16, midY, { size: 7.8, family: FONTS.ui, weight: 800, color: PALETTE.teal });
    text(ctx, 'COMMON', x + w - 16, midY, { size: 7.8, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft, align: 'right' });
    for (let p = 0; p < 6; p += 1) {
      fillRoundRect(ctx, x + 16 + p * 21, midY + 6, 17, 8, 2, p === 0 ? PALETTE.tealMid : 'rgba(26,36,48,0.14)');
      strokeRoundRect(ctx, x + 16.5 + p * 21, midY + 6.5, 16, 7, 2, 'rgba(26,36,48,0.3)', 0.7);
    }
  }
  // preview delta on hover
  if (hovered) {
    const preview =
      card.kind === 'refuel'
        ? `PREVIEW: FUEL ${card.delta?.fuelFrom ?? 25}% -> ${card.delta?.fuelTo ?? 95}%`
        : card.kind === 'repair'
          ? `PREVIEW: ${card.delta?.part === 'leftFloat' ? 'FLOAT' : card.delta?.part === 'hull' ? 'HULL' : 'GEAR'} ${card.delta?.fromPct ?? 42}% -> ${card.delta?.toPct ?? 87}%`
          : `PREVIEW: +${card.refit?.name ?? 'REFIT'}`;
    fillRoundRect(ctx, x + 68, yy + 72, w - 84, 20, 3, 'rgba(255, 178, 62, 0.28)');
    text(ctx, preview, x + 74, yy + 86, { size: 7.8, family: FONTS.ui, weight: 800, color: PALETTE.ink, maxWidth: w - 96 });
  }
  // cost bar
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, yy + h - 52, w, 52, 7);
  ctx.clip();
  ctx.fillStyle = '#07131f';
  ctx.fillRect(x, yy + h - 52, w, 52);
  ctx.restore();
  ctx.fillStyle = accent;
  ctx.fillRect(x, yy + h - 52, w, 3);
  text(ctx, card.costLabel, x + 16, yy + h - 20, { size: 22, family: FONTS.display, color: PALETTE.amber, shadow: 'rgba(0,0,0,0.5)' });
  text(ctx, 'STORM CLOCK', x + w - 16, yy + h - 30, { size: 6.5, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.6)', align: 'right' });
  text(ctx, 'EVERY MINUTE CLOSER', x + w - 16, yy + h - 18, { size: 6.5, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.45)', align: 'right' });
}

export function drawTurnaroundScreen(ctx, model, t = 0) {
  // background
  drawRampBackground(ctx, model, t);

  // parked flying boat, mechanic, tool stand (scene layer)
  drawFlyingBoatParked(ctx, 520, 212, 0.93, { t });
  drawMechanicFigure(ctx, 742, 310, 1.0, t);
  drawToolStand(ctx, 806, 312, 1.0);

  // title band
  text(ctx, 'TURNAROUND', 24, 68, {
    size: 62,
    family: FONTS.display,
    color: PALETTE.amber,
    stroke: 'rgba(7, 19, 31, 0.92)',
    strokeWidth: 7,
    shadow: 'rgba(0,0,0,0.55)',
  });
  // red ribbon
  ctx.save();
  ctx.translate(392 + 75, 24 + 15);
  ctx.rotate(-0.05);
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.moveTo(-75, -15);
  ctx.lineTo(75, -15);
  ctx.lineTo(64, 0);
  ctx.lineTo(75, 15);
  ctx.lineTo(-75, 15);
  ctx.lineTo(-64, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'PICK 1 OF 3', 0, 5, { size: 16, family: FONTS.display, color: PALETTE.cream, align: 'center' });
  ctx.restore();

  // tags
  drawPill(ctx, 'HAI AU 07 ON THE RAMP', 760, 14, 200, 22, { fill: PALETTE.amber, color: PALETTE.ink, size: 9, weight: 800 });
  drawPill(ctx, 'RAMP BUDGET 5 MIN PER TURNAROUND - TIGHT', 700, 44, 260, 22, { fill: 'rgba(7, 19, 31, 0.88)', color: PALETTE.cream, size: 8, weight: 800, border: 'rgba(255,178,62,0.6)' });

  // black bar
  ctx.fillStyle = '#06111c';
  ctx.fillRect(0, 98, 1024, 28);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(0, 98, 6, 28);
  text(ctx, `LANDFALL IN ${model.landfallBar ?? '0 H 52 MIN'} - EVERY MINUTE ON THE RAMP IS A MINUTE CLOSER`, 24, 116, {
    size: 14,
    family: FONTS.display,
    color: PALETTE.amber,
    maxWidth: 900,
  });

  // sortie board + airframe
  drawSortieBoard(ctx, TURNAROUND_LAYOUT.sortieBoard, model);
  drawTurnaroundAirframe(ctx, TURNAROUND_LAYOUT.airframe, model);

  // mechanic card
  drawMechanicCard(ctx, TURNAROUND_LAYOUT.mechanic, model.sessionForQuote ?? model, t);

  // three cards
  const cards = model.cards ?? [];
  for (let i = 0; i < cards.length; i += 1) {
    drawTurnaroundCard(ctx, TURNAROUND_LAYOUT.cards[i], cards[i], {
      hovered: model.hoveredCard === i + 1,
      t,
    });
  }

  // bottom strip
  ctx.fillStyle = '#06111c';
  ctx.fillRect(0, 604, 1024, 36);
  ctx.fillStyle = 'rgba(255,178,62,0.6)';
  ctx.fillRect(0, 604, 1024, 1.5);
  let cx = 22;
  const items = [
    ['1', 'REFUEL'],
    ['2', 'REPAIR'],
    ['3', 'REFIT'],
    ['R', 'REROLL REFIT -2 MIN'],
    ['CLICK', 'PICK A CARD'],
    ['M', 'MUTE'],
  ];
  for (const [key, label] of items) {
    const kw = drawKeyCap(ctx, key, cx, 615, { size: 8.5, height: 14, padX: 5 });
    cx += kw + 5;
    text(ctx, label, cx, 625, { size: 9.5, family: FONTS.ui, weight: 800, color: PALETTE.cream });
    cx += label.length * 5.2 + 20;
  }
  text(ctx, 'HAI AU 07 - TURNAROUND', 1002, 625, { size: 8, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.5)', align: 'right' });
}
