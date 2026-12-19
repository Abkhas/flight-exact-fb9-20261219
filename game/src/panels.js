// Cream and dark side panels: goals, speed tape, airframe, fuel, live decision,
// refits, callout cards, verdicts and the taped water-landing checklist.

import { PALETTE, FONTS } from './config.js';
import {
  paperCard,
  darkCard,
  text,
  drawCheckbox,
  drawIcon,
  fillRoundRect,
  strokeRoundRect,
  drawProgressBar,
  tapeStrip,
  clamp,
  TAU,
} from './drawing.js';
import { drawAirframeDiagram } from './airframeDiagram.js';
import { REFITS, familyIcon } from './refitCatalog.js';

export function drawGoalsCard(ctx, rect, model) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { accent: PALETTE.red, accentSide: 'left', accentWidth: 4 });
  const g = model.goals ?? { stageLabel: 'STAGE 1/1', goalsLabel: 'GOALS 0/0', title: '', rows: [] };
  text(ctx, g.stageLabel, x + 11, y + 15, { size: 8, family: FONTS.ui, weight: 800, color: PALETTE.redDark });
  text(ctx, g.goalsLabel, x + w - 8, y + 15, { size: 9.5, family: FONTS.ui, weight: 800, color: PALETTE.ink, align: 'right' });
  text(ctx, g.title, x + 11, y + 31, { size: 13, family: FONTS.display, color: PALETTE.ink, maxWidth: w - 20 });
  ctx.strokeStyle = 'rgba(26,36,48,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 9, y + 37);
  ctx.lineTo(x + w - 8, y + 37);
  ctx.stroke();
  const rows = g.rows ?? [];
  const areaTop = y + 43;
  const areaH = h - 48 - (g.footer ? 16 : 0);
  const rowGap = rows.length ? Math.min(21, areaH / rows.length) : 20;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const ry = areaTop + i * rowGap + 10;
    drawCheckbox(ctx, x + 11, ry - 8, 9.5, row.checked, { color: PALETTE.amber, ink: PALETTE.ink });
    text(ctx, row.label, x + 25, ry, {
      size: 9.1,
      family: FONTS.ui,
      weight: row.checked ? 700 : 600,
      color: row.checked ? PALETTE.ink : PALETTE.inkSoft,
      maxWidth: w - 31,
    });
  }
  if (g.footer) {
    text(ctx, g.footer, x + 11, y + h - 7, { size: 6.8, family: FONTS.ui, weight: 800, color: PALETTE.redDark, maxWidth: w - 18 });
  }
}

export function drawSpeedTape(ctx, rect, model) {
  const { x, y, w, h } = rect;
  darkCard(ctx, rect, { radius: 6, border: 'rgba(242,230,201,0.2)', accent: null });
  text(ctx, 'SPEED KT', x + 9, y + 13, { size: 7.2, family: FONTS.ui, weight: 800, color: PALETTE.amber });
  const value = clamp(model.ias ?? model.speedTape?.value ?? 93, 45, 135);
  const gateLow = model.speedTape?.gateLow ?? 72;
  const gateHigh = model.speedTape?.gateHigh ?? 84;
  const tapeX = x + 14;
  const tapeTop = y + 20;
  const tapeBottom = y + h - 12;
  const min = 45;
  const max = 135;
  const mapY = (v) => tapeBottom - ((v - min) / (max - min)) * (tapeBottom - tapeTop);
  // green gate band
  ctx.fillStyle = 'rgba(63, 154, 106, 0.5)';
  ctx.fillRect(tapeX, mapY(gateHigh), 22, mapY(gateLow) - mapY(gateHigh));
  ctx.strokeStyle = 'rgba(111, 211, 154, 0.9)';
  ctx.lineWidth = 1;
  ctx.strokeRect(tapeX, mapY(gateHigh), 22, mapY(gateLow) - mapY(gateHigh));
  // ticks
  for (let v = 50; v <= 130; v += 10) {
    const ty = mapY(v);
    const major = v % 20 === 0;
    ctx.strokeStyle = major ? 'rgba(242,230,201,0.8)' : 'rgba(242,230,201,0.4)';
    ctx.lineWidth = major ? 1.2 : 0.8;
    ctx.beginPath();
    ctx.moveTo(tapeX + 22, ty);
    ctx.lineTo(tapeX + (major ? 31 : 27), ty);
    ctx.stroke();
    if (v === 60 || v === 80 || v === 100 || v === 120) {
      text(ctx, String(v), tapeX + 34, ty + 2.5, { size: 6.5, family: FONTS.mono, weight: 700, color: 'rgba(242,230,201,0.72)' });
    }
  }
  // pointer
  const py = mapY(value);
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(tapeX + 23, py);
  ctx.lineTo(tapeX + 13, py - 5);
  ctx.lineTo(tapeX + 13, py + 5);
  ctx.closePath();
  ctx.fill();
  // giant value
  text(ctx, String(Math.round(value)), x + 72, y + 67, { size: 42, family: FONTS.display, color: PALETTE.amber, shadow: 'rgba(0,0,0,0.5)' });
  text(ctx, 'ON SPEED BAND', x + 72, y + 81, { size: 6.5, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.65)' });
  text(ctx, `${gateLow}-${gateHigh} KT`, x + 72, y + 92, { size: 9, family: FONTS.mono, weight: 700, color: PALETTE.greenBright });
  const inGate = value >= gateLow && value <= gateHigh;
  text(ctx, inGate ? 'IN GATE' : 'GATE ARMED', x + 72, y + 106, { size: 7.5, family: FONTS.ui, weight: 800, color: inGate ? PALETTE.greenBright : PALETTE.amber });
}

export function drawAirframeCard(ctx, rect, model, opts = {}) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { radius: 6, accent: null });
  const air = model.airframe ?? { pct: 100, damage: {}, lines: [] };
  const compact = h < 120;
  text(ctx, 'AIRFRAME', x + 10, y + 14, { size: 8, family: FONTS.ui, weight: 800, color: PALETTE.inkSoft });
  const pct = Math.round(air.pct ?? 100);
  const pctColor = pct < 80 ? PALETTE.red : pct < 95 ? PALETTE.amberHot : PALETTE.green;
  text(ctx, `${pct}%`, x + 10, y + (compact ? 38 : 44), { size: compact ? 25 : 31, family: FONTS.display, color: pctColor, shadow: 'rgba(255,255,255,0.4)' });
  drawAirframeDiagram(ctx, x + w - 52, y + (compact ? 34 : 46), compact ? 0.55 : 0.72, air.damage, { labels: true });
  const lines = air.lines ?? [];
  const startY = y + (compact ? 59 : 72);
  const lineGap = compact ? 22 : 34;
  for (let i = 0; i < Math.min(lines.length, 2); i += 1) {
    const line = lines[i];
    const ly = startY + i * lineGap;
    ctx.fillStyle = line.color ?? PALETTE.red;
    ctx.fillRect(x + 10, ly - 8, 3, 9);
    text(ctx, line.label, x + 17, ly, { size: 9.3, family: FONTS.ui, weight: 800, color: line.color ?? PALETTE.red, maxWidth: w - 26 });
    text(ctx, line.detail, x + 17, ly + 10, { size: 7.1, family: FONTS.ui, weight: 600, color: PALETTE.inkSoft, maxWidth: w - 26 });
  }
}

export function drawFuelBlock(ctx, rect, model) {
  const { x, y, w, h } = rect;
  darkCard(ctx, rect, { radius: 6, border: 'rgba(255,178,62,0.35)', accent: null });
  const f = model.fuel ?? {};
  text(ctx, 'FUEL', x + 9, y + 13, { size: 7.2, family: FONTS.ui, weight: 800, color: PALETTE.amber });
  text(ctx, `${Math.round(f.pct ?? 0)}%`, x + 9, y + 42, { size: 25, family: FONTS.display, color: PALETTE.amber });
  const barX = x + 64;
  const barY = y + 13;
  const barW = w - 74;
  drawProgressBar(ctx, barX, barY, barW, 6, (f.pct ?? 0) / 100, {
    bg: 'rgba(255,255,255,0.12)',
    fill: (f.pct ?? 0) <= 15 ? PALETTE.red : PALETTE.amber,
    border: 'rgba(242,230,201,0.25)',
  });
  text(ctx, f.line1 ?? '', barX, y + 31, { size: 7.3, family: FONTS.mono, weight: 700, color: PALETTE.cream, maxWidth: barW });
  text(ctx, f.line2 ?? '', barX, y + 43, { size: 7.3, family: FONTS.mono, weight: 700, color: PALETTE.cream, maxWidth: barW });
  text(ctx, f.line3 ?? '', barX, y + 55, { size: 7.3, family: FONTS.ui, weight: 800, color: f.inReach === false ? PALETTE.redBright : PALETTE.greenBright, maxWidth: barW });
}

export function drawDecisionCard(ctx, rect, model) {
  const { x, y, w, h } = rect;
  darkCard(ctx, rect, {
    radius: 6,
    fill: 'rgba(7, 19, 31, 0.96)',
    border: 'rgba(255,178,62,0.55)',
    accent: PALETTE.amber,
    accentSide: 'left',
    accentWidth: 4,
  });
  const d = model.decision;
  const compact = h < 130;
  if (!d || !d.active) {
    text(ctx, 'NO DECISION', x + 13, y + 25, { size: compact ? 18 : 21, family: FONTS.display, color: PALETTE.cream });
    text(ctx, 'Hold your line. Watch the wall.', x + 13, y + 42, { size: 8, family: FONTS.ui, weight: 700, color: 'rgba(242,230,201,0.7)' });
    text(ctx, '1/2 DECIDE WHEN CALLED', x + 13, y + h - 12, { size: 7, family: FONTS.ui, weight: 800, color: PALETTE.amber });
    return;
  }
  text(ctx, d.title, x + 13, y + (compact ? 24 : 28), {
    size: compact ? 21 : 24,
    family: FONTS.display,
    color: PALETTE.amber,
    shadow: 'rgba(0,0,0,0.5)',
    maxWidth: w - 22,
  });
  text(ctx, d.detail ?? '', x + 13, y + (compact ? 37 : 44), {
    size: compact ? 7.5 : 9,
    family: FONTS.ui,
    weight: 700,
    color: PALETTE.cream,
    maxWidth: w - 22,
  });
  const startY = y + (compact ? 45 : 54);
  const rowH = compact ? 28 : 40;
  for (let i = 0; i < Math.min(2, d.options?.length ?? 0); i += 1) {
    const opt = d.options[i];
    const ry = startY + i * rowH;
    const highlight = i === 0;
    fillRoundRect(ctx, x + 8, ry, w - 16, rowH - 3, 4, highlight ? 'rgba(255,178,62,0.14)' : 'rgba(255,255,255,0.04)');
    if (highlight) {
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(x + 8, ry, 3, rowH - 3);
    }
    // key badge
    fillRoundRect(ctx, x + 14, ry + (compact ? 5 : 8), 16, 16, 3, highlight ? PALETTE.amber : 'rgba(242,230,201,0.16)');
    text(ctx, String(opt.key), x + 22, ry + (compact ? 16 : 19), {
      size: 10,
      family: FONTS.mono,
      weight: 700,
      color: highlight ? PALETTE.ink : PALETTE.cream,
      align: 'center',
    });
    text(ctx, opt.label, x + 35, ry + (compact ? 14 : 18), {
      size: compact ? 10.5 : 12,
      family: FONTS.ui,
      weight: 800,
      color: highlight ? PALETTE.amber : PALETTE.cream,
      maxWidth: w - 46,
    });
    text(ctx, opt.text, x + 35, ry + (compact ? 24 : 32), {
      size: compact ? 7.2 : 8.6,
      family: FONTS.ui,
      weight: 600,
      color: 'rgba(242,230,201,0.86)',
      maxWidth: w - 46,
    });
  }
}

export function drawRefitsCard(ctx, rect, model) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { radius: 6, accent: null });
  const r = model.refits ?? { count: 0, total: 18, owned: [], stormEyes: 0, stormEyesTotal: 6 };
  const compact = h < 50;
  text(ctx, `REFITS ${r.count}/${r.total}`, x + 9, y + 14, { size: compact ? 9 : 10.5, family: FONTS.ui, weight: 800, color: PALETTE.ink });
  const owned = new Set(r.owned ?? []);
  if (compact) {
    for (let i = 0; i < REFITS.length; i += 1) {
      const ix = x + 92 + i * 6.6;
      const iy = y + 10;
      ctx.fillStyle = owned.has(REFITS[i].id) ? PALETTE.amber : 'rgba(26,36,48,0.16)';
      ctx.beginPath();
      ctx.arc(ix, iy, 2.4, 0, TAU);
      ctx.fill();
    }
    text(ctx, `STORM EYES ${r.stormEyes}/${r.stormEyesTotal} - GUSTS ${r.gustSoftPct ?? 10}% SOFTER`, x + 9, y + 30, {
      size: 7.2,
      family: FONTS.ui,
      weight: 800,
      color: PALETTE.redDark,
      maxWidth: w - 18,
    });
    return;
  }
  // 18 refit icons in two rows of nine
  const startX = x + 12;
  const startY = y + 23;
  for (let i = 0; i < REFITS.length; i += 1) {
    const col = i % 9;
    const row = Math.floor(i / 9);
    const ix = startX + col * 16.5;
    const iy = startY + row * 13;
    const has = owned.has(REFITS[i].id);
    fillRoundRect(ctx, ix, iy, 13, 11, 2, has ? PALETTE.amber : 'rgba(26,36,48,0.10)');
    drawIcon(ctx, familyIcon(REFITS[i].family), ix + 6.5, iy + 5.5, 8, has ? PALETTE.ink : 'rgba(26,36,48,0.32)');
  }
  text(ctx, `STORM EYES ${r.stormEyes}/${r.stormEyesTotal} - GUSTS ${r.gustSoftPct ?? 10}% SOFTER`, x + 9, y + h - 7, {
    size: 7.4,
    family: FONTS.ui,
    weight: 800,
    color: PALETTE.redDark,
    maxWidth: w - 18,
  });
}

export function drawCalloutCard(ctx, x, y, w, title, lines, opts = {}) {
  const { accent = PALETTE.amber, titleColor = PALETTE.ink, check = false, icon = null, h = null, tone = 'paper' } = opts;
  const height = h ?? (24 + lines.length * 12);
  if (tone === 'dark') {
    darkCard(ctx, { x, y, w, h: height }, { radius: 5, fill: 'rgba(7,19,31,0.93)', border: 'rgba(255,178,62,0.5)', accent, accentSide: 'left', accentWidth: 3 });
  } else {
    paperCard(ctx, { x, y, w, h: height }, { radius: 5, accent, accentSide: 'left', accentWidth: 3, grain: false });
  }
  const ink = tone === 'dark' ? PALETTE.cream : titleColor;
  const soft = tone === 'dark' ? 'rgba(242,230,201,0.82)' : PALETTE.inkSoft;
  text(ctx, title, x + 10, y + 14, { size: 10, family: FONTS.ui, weight: 800, color: ink, maxWidth: w - (check ? 28 : 18) });
  if (check) {
    ctx.fillStyle = PALETTE.green;
    ctx.beginPath();
    ctx.arc(x + w - 16, y + 11, 7, 0, TAU);
    ctx.fill();
    drawIcon(ctx, 'check', x + w - 16, y + 11, 9, PALETTE.white);
  }
  if (icon) drawIcon(ctx, icon, x + w - 16, y + 12, 13, accent);
  for (let i = 0; i < lines.length; i += 1) {
    text(ctx, lines[i], x + 10, y + 26 + i * 12, {
      size: 8.1,
      family: FONTS.ui,
      weight: i === lines.length - 1 ? 800 : 600,
      color: i === lines.length - 1 && opts.lastColor ? opts.lastColor : soft,
      maxWidth: w - 18,
    });
  }
}

export function drawVerdictBadge(ctx, x, y, title, detail, opts = {}) {
  const { variant = 'cream', w = 132 } = opts;
  if (variant === 'amber') {
    fillRoundRect(ctx, x, y, w, 46, 6, PALETTE.amber);
    strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, 45, 6, '#7a4a12', 1.2);
    text(ctx, title, x + 10, y + 25, { size: 22, family: FONTS.display, color: PALETTE.ink });
    text(ctx, detail, x + 10, y + 38, { size: 8, family: FONTS.ui, weight: 800, color: PALETTE.ink });
  } else {
    paperCard(ctx, { x, y, w, h: 44 }, { radius: 6, accent: PALETTE.amber, accentSide: 'left', accentWidth: 4, grain: false });
    text(ctx, title, x + 11, y + 20, { size: 13, family: FONTS.display, color: PALETTE.ink });
    text(ctx, detail, x + 11, y + 34, { size: 7.3, family: FONTS.ui, weight: 800, color: PALETTE.redDark, maxWidth: w - 16 });
  }
}

export function drawChecklistCard(ctx, rect, model) {
  const { x, y, w, h } = rect;
  // shadow
  ctx.save();
  ctx.shadowColor = 'rgba(2,8,14,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 4;
  fillRoundRect(ctx, x, y, w, h, 4, PALETTE.paper);
  ctx.restore();
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 4, 'rgba(40,32,20,0.35)', 1);
  tapeStrip(ctx, x + 6, y - 5, 38, 12, -0.18);
  tapeStrip(ctx, x + w - 44, y - 4, 38, 12, 0.15);
  text(ctx, 'WATER LANDING', x + 10, y + 22, { size: 14, family: FONTS.display, color: PALETTE.ink, maxWidth: w - 20 });
  ctx.strokeStyle = 'rgba(26,36,48,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 9, y + 28);
  ctx.lineTo(x + w - 9, y + 28);
  ctx.stroke();
  const items = model.checklist ?? model.cockpit?.checklist ?? [];
  for (let i = 0; i < items.length; i += 1) {
    const iy = y + 44 + i * 22;
    drawCheckbox(ctx, x + 10, iy - 8, 10, items[i].checked, { color: PALETTE.green, ink: PALETTE.ink });
    text(ctx, items[i].label, x + 25, iy, { size: 9.5, family: FONTS.ui, weight: 800, color: PALETTE.ink, maxWidth: w - 32 });
  }
}

export function drawMoment(ctx, cx, y, moment, opts = {}) {
  if (!moment?.active) return;
  const textStr = moment.text ?? 'ON RAILS! x8';
  const size = opts.size ?? 46;
  // dark backing smear
  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 20, 0.58)';
  ctx.beginPath();
  ctx.ellipse(cx, y - 14, 190, 34, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  text(ctx, textStr, cx, y, {
    size,
    family: FONTS.display,
    color: PALETTE.amber,
    align: 'center',
    stroke: 'rgba(7, 19, 31, 0.95)',
    strokeWidth: 6,
    shadow: 'rgba(0,0,0,0.55)',
    maxWidth: opts.maxWidth ?? 380,
  });
  if (moment.sub) {
    text(ctx, moment.sub, cx, y + 15, {
      size: 8,
      family: FONTS.ui,
      weight: 800,
      color: PALETTE.cream,
      align: 'center',
      stroke: 'rgba(7,19,31,0.8)',
      strokeWidth: 2.5,
    });
  }
}
