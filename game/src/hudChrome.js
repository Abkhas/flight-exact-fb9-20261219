// Top bar, front bar, heading tape, altitude tape, radio strip and bottom key strip.
// These are the shared chrome of the chase and cockpit flight screens.

import { PALETTE, FONTS, LAYOUT } from './config.js';
import {
  text,
  fillRoundRect,
  strokeRoundRect,
  drawIcon,
  drawPill,
  drawKeyCap,
  drawAvatar,
  formatScore,
  formatLandfall,
  drawProgressBar,
  paperCard,
  TAU,
  rad,
  clamp,
} from './drawing.js';
import { frontTrack } from './stormFronts.js';

function cardinal(deg) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
}

export function drawTopBar(ctx, model, opts = {}) {
  const { x, y, w, h } = LAYOUT.topBar;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#0e2436');
  g.addColorStop(0.55, '#0a1b2b');
  g.addColorStop(1, '#07131f');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // amber rule
  const rule = ctx.createLinearGradient(0, 0, w, 0);
  rule.addColorStop(0, 'rgba(255, 178, 62, 0.15)');
  rule.addColorStop(0.2, 'rgba(255, 178, 62, 0.85)');
  rule.addColorStop(0.8, 'rgba(255, 138, 31, 0.85)');
  rule.addColorStop(1, 'rgba(255, 178, 62, 0.2)');
  ctx.fillStyle = rule;
  ctx.fillRect(x, y + h - 2, w, 2);

  // left title block
  text(ctx, 'EMBER WAKE', 12, 38, { size: 34, family: FONTS.display, color: PALETTE.amber, shadow: 'rgba(0,0,0,0.55)' });
  text(ctx, 'TYPHOON No. 9 - HA LONG BAY', 14, 53, { size: 8.2, family: FONTS.ui, weight: 800, color: PALETTE.cream });
  // small red slash accent
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(12, 8, 4, 22);

  // sortie block
  const sortieLabel = model.top?.sortieLabel ?? `SORTIE ${model.sortieIndex + 1}/${model.sortieCount ?? 9}`;
  const sortieTitle = model.top?.sortieTitle ?? model.sortie?.name ?? '';
  text(ctx, sortieLabel, 190, 25, { size: 14, family: FONTS.display, color: PALETTE.amber, maxWidth: 112 });
  text(ctx, `/ ${sortieTitle}`, 190, 40, { size: 9.5, family: FONTS.ui, weight: 800, color: PALETTE.cream, maxWidth: 116 });
  text(ctx, model.top?.status ?? 'STORM IMMINENT', 190, 53, { size: 7, family: FONTS.ui, weight: 800, color: PALETTE.redBright, maxWidth: 116 });

  // centre landfall block
  const cx = 312;
  text(ctx, 'LANDFALL IN', cx, 15, { size: 8.5, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.72)' });
  text(ctx, model.top?.statusMain ?? 'STORM IMMINENT', cx + 62, 15, { size: 8.5, family: FONTS.ui, weight: 800, color: PALETTE.redBright });
  // front progress track: 3 front icons + anchor
  const track = model.frontTrack ?? frontTrack(model.front ?? { frontIndex: 2 });
  const trackY = 32;
  ctx.strokeStyle = 'rgba(242,230,201,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 8, trackY);
  ctx.lineTo(cx + 148, trackY);
  ctx.stroke();
  for (let i = 0; i < track.length; i += 1) {
    const tx = cx + 8 + i * 52;
    const reached = track[i].reached;
    ctx.fillStyle = reached ? PALETTE.amber : 'rgba(10, 27, 43, 0.9)';
    ctx.beginPath();
    ctx.arc(tx, trackY, 8, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = reached ? PALETTE.amberPale : 'rgba(242,230,201,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawIcon(ctx, track[i].icon, tx, trackY, 10, reached ? PALETTE.ink : 'rgba(242,230,201,0.5)');
  }
  // anchor / landfall marker
  const ax = cx + 148;
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.arc(ax, trackY, 8, 0, TAU);
  ctx.fill();
  drawIcon(ctx, 'anchor', ax, trackY, 10, PALETTE.cream);
  // rule line
  text(ctx, 'WIN every sortie flown before landfall / LOSE airframe 0% - dry tanks - caught by the wall', cx, 48, {
    size: 5.9,
    family: FONTS.ui,
    weight: 700,
    color: 'rgba(242,230,201,0.7)',
    maxWidth: 208,
  });
  text(ctx, `SEED ${model.seed ?? 9} - ${model.sortieCount ?? 9} SORTIES`, cx, 57, { size: 6, family: FONTS.mono, weight: 700, color: 'rgba(255,178,62,0.7)' });

  // giant landfall clock
  const clock = formatLandfall(model.landfallSec ?? 287);
  text(ctx, clock, 526, 48, { size: 43, family: FONTS.display, color: PALETTE.amber, shadow: 'rgba(0,0,0,0.55)', maxWidth: 96 });
  text(ctx, 'STORM CLOCK', 528, 58, { size: 6, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.55)' });

  // stats block
  const stx = 632;
  text(ctx, 'RESCUED', stx, 18, { size: 7.5, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.62)' });
  text(ctx, `${model.rescued ?? 0}/${model.rescuedTotal ?? 9}`, stx + 58, 18, { size: 12, family: FONTS.display, color: PALETTE.amber });
  text(ctx, 'SCORE', stx, 34, { size: 7.5, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.62)' });
  text(ctx, formatScore(model.score ?? 0), stx + 58, 34, { size: 12, family: FONTS.mono, weight: 700, color: PALETTE.cream });
  text(ctx, 'BEST', stx, 50, { size: 7.5, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.62)' });
  text(ctx, formatScore(model.best ?? 0), stx + 58, 50, { size: 12, family: FONTS.mono, weight: 700, color: PALETTE.cream });

  // right view pill + location
  const viewLabel = model.view === 'cockpit' ? 'COCKPIT VIEW C' : 'CHASE VIEW C';
  drawPill(ctx, viewLabel, 862, 9, 146, 21, { fill: PALETTE.amber, color: PALETTE.ink, size: 9.5, weight: 800 });
  text(ctx, model.location ?? 'HA LONG BAY - THE NARROWS', 1008, 44, {
    size: 8.5,
    family: FONTS.ui,
    weight: 800,
    color: PALETTE.cream,
    align: 'right',
    maxWidth: 190,
  });
  text(ctx, model.top?.viewNote ?? 'HAI AU 07 - RESCUE FLYING BOAT', 1008, 55, {
    size: 6.5,
    family: FONTS.ui,
    weight: 700,
    color: 'rgba(242,230,201,0.55)',
    align: 'right',
  });
}

export function drawFrontBar(ctx, model) {
  const { x, y, w, h } = LAYOUT.frontBar;
  fillRoundRect(ctx, x, y, w, h, 4, 'rgba(5, 15, 25, 0.96)');
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 4, 'rgba(255, 178, 62, 0.32)', 1);
  ctx.fillStyle = 'rgba(255, 178, 62, 0.75)';
  ctx.fillRect(x + 10, y, w - 20, 1.5);

  const front = model.front ?? {};
  const title = front.name ?? 'THE EYEWALL';
  const sub = front.sub ?? `PHASE ${front.phase ?? 3}/3 THE WALL - GUST ${Math.round(front.gustNow ?? 32)} KT - WALL ${(front.wallNm ?? 2.8).toFixed(1)} NM BEHIND`;
  // icon
  ctx.fillStyle = 'rgba(255, 178, 62, 0.16)';
  ctx.beginPath();
  ctx.arc(x + 20, y + 15, 12, 0, TAU);
  ctx.fill();
  drawIcon(ctx, front.icon ?? 'eyewall', x + 20, y + 15, 18, PALETTE.amber);
  text(ctx, title, x + 38, y + 13, { size: 13, family: FONTS.display, color: PALETTE.amber, maxWidth: 150 });
  text(ctx, sub, x + 38, y + 24, { size: 7.4, family: FONTS.ui, weight: 800, color: PALETTE.cream, maxWidth: 255 });

  // ladder cells on the right
  const cells = model.ladder?.cells ?? [];
  const cw = 72;
  const gap = 3;
  const startX = x + w - (cw * 4 + gap * 3) - 8;
  for (let i = 0; i < cells.length; i += 1) {
    const c = cells[i];
    const cx = startX + i * (cw + gap);
    const cy = y + 5;
    fillRoundRect(ctx, cx, cy, cw, 20, 3, c.lit ? (c.current ? PALETTE.amber : '#c8892c') : 'rgba(255,255,255,0.05)');
    strokeRoundRect(ctx, cx + 0.5, cy + 0.5, cw - 1, 19, 3, c.lit ? PALETTE.amberPale : 'rgba(242,230,201,0.18)', c.current ? 1.4 : 0.8);
    text(ctx, `${c.name} x${c.mult}`, cx + cw / 2, cy + 11, {
      size: 7.2,
      family: FONTS.ui,
      weight: 800,
      color: c.lit ? PALETTE.ink : 'rgba(242,230,201,0.42)',
      align: 'center',
      maxWidth: cw - 5,
    });
  }
}

export function drawHeadingTape(ctx, model) {
  const { x, y, w, h } = LAYOUT.headingTape;
  fillRoundRect(ctx, x, y, w, h, 4, 'rgba(6, 17, 28, 0.90)');
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 4, 'rgba(242,230,201,0.22)', 0.8);
  const heading = ((model.heading ?? 277) % 360 + 360) % 360;
  const pxPerDeg = 2.4;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 4, y + 2, w - 8, h - 4);
  ctx.clip();
  for (let d = Math.floor((heading - 70) / 5) * 5; d <= heading + 70; d += 5) {
    const px = x + w / 2 + (d - heading) * pxPerDeg;
    const major = d % 10 === 0;
    const isLabel = d % 30 === 0;
    ctx.strokeStyle = isLabel ? 'rgba(255,178,62,0.9)' : major ? 'rgba(242,230,201,0.65)' : 'rgba(242,230,201,0.35)';
    ctx.lineWidth = isLabel ? 1.4 : 1;
    ctx.beginPath();
    ctx.moveTo(px, y + h - 3);
    ctx.lineTo(px, y + h - (isLabel ? 10 : major ? 7 : 5));
    ctx.stroke();
    if (isLabel) {
      const norm = ((d % 360) + 360) % 360;
      const label = String(Math.round(norm / 10)).padStart(2, '0');
      text(ctx, label, px, y + 8, { size: 7, family: FONTS.mono, weight: 700, color: 'rgba(242,230,201,0.8)', align: 'center' });
    }
  }
  ctx.restore();
  // centre box
  const bw = 104;
  const bx = x + w / 2 - bw / 2;
  fillRoundRect(ctx, bx, y + 2, bw, h - 4, 3, '#07131f');
  strokeRoundRect(ctx, bx + 0.5, y + 2.5, bw - 1, h - 5, 3, PALETTE.amber, 1.2);
  text(ctx, `HEADING ${String(Math.round(heading)).padStart(3, '0')}deg`, bx + bw / 2 - 8, y + 14, {
    size: 9.5,
    family: FONTS.ui,
    weight: 800,
    color: PALETTE.amber,
    align: 'center',
  });
  text(ctx, cardinal(heading), bx + bw - 14, y + 14, { size: 8, family: FONTS.ui, weight: 800, color: PALETTE.cream, align: 'center' });
}

export function drawAltTape(ctx, rect, model) {
  const { x, y, w, h } = rect;
  fillRoundRect(ctx, x, y, w, h, 4, 'rgba(6, 17, 28, 0.90)');
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 4, 'rgba(242,230,201,0.22)', 0.8);
  const alt = clamp(model.alt ?? 311, 0, 520);
  const min = 0;
  const max = 520;
  const top = y + 26;
  const bottom = y + h - 26;
  const mapY = (v) => bottom - ((v - min) / (max - min)) * (bottom - top);
  // vertical spine
  ctx.strokeStyle = 'rgba(242,230,201,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 9, top - 8);
  ctx.lineTo(x + 9, bottom + 8);
  ctx.stroke();
  for (let v = 0; v <= 500; v += 50) {
    const ty = mapY(v);
    const major = v % 100 === 0;
    ctx.strokeStyle = major ? 'rgba(242,230,201,0.8)' : 'rgba(242,230,201,0.4)';
    ctx.lineWidth = major ? 1.2 : 0.8;
    ctx.beginPath();
    ctx.moveTo(x + 9, ty);
    ctx.lineTo(x + (major ? 18 : 14), ty);
    ctx.stroke();
    if (major) {
      text(ctx, String(v), x + 21, ty + 2.5, { size: 6.5, family: FONTS.mono, weight: 700, color: 'rgba(242,230,201,0.7)' });
    }
  }
  // pointer box
  const py = mapY(alt);
  fillRoundRect(ctx, x + 2, py - 15, w - 4, 30, 4, '#0b1c2c');
  strokeRoundRect(ctx, x + 2.5, py - 14.5, w - 5, 29, 4, PALETTE.amber, 1.3);
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(x + 2, py);
  ctx.lineTo(x - 4, py - 5);
  ctx.lineTo(x - 4, py + 5);
  ctx.closePath();
  ctx.fill();
  text(ctx, String(Math.round(alt)), x + w / 2, py + 2, { size: 18, family: FONTS.display, color: PALETTE.amber, align: 'center' });
  text(ctx, 'ALT FT', x + w / 2, py + 12, { size: 5.5, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.72)', align: 'center' });
}

export function drawRadioStrip(ctx, rect, radio, opts = {}) {
  const { x, y, w, h } = rect;
  paperCard(ctx, rect, { radius: 4, accent: PALETTE.red, accentSide: 'left', accentWidth: 4, grain: false, shadow: false, fill: '#f2e6c9' });
  // subtle top edge
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x + 4, y + 1, w - 8, 1);
  drawAvatar(ctx, x + 19, y + h / 2, 11.5, radio?.avatar ?? 'hanh');
  text(ctx, `${radio?.name ?? 'HANH'} - ${radio?.role ?? 'HARBOUR RADIO'}`, x + 36, y + 11, {
    size: 7.5,
    family: FONTS.ui,
    weight: 800,
    color: PALETTE.redDark,
  });
  text(ctx, radio?.text ?? '', x + 36, y + 24, {
    size: 10.5,
    family: FONTS.serif,
    weight: 400,
    italic: true,
    color: PALETTE.ink,
    maxWidth: w - 76,
  });
  // signal bars
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i < 3 ? PALETTE.redDark : 'rgba(143,36,28,0.25)';
    ctx.fillRect(x + w - 22 + i * 4, y + h - 10 - i * 2.2, 2.5, 4 + i * 2.2);
  }
}

export function drawKeyStrip(ctx, mode = 'flight') {
  const { x, y, w, h } = LAYOUT.keys;
  ctx.fillStyle = '#06111c';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,178,62,0.55)';
  ctx.fillRect(x, y, w, 1);
  text(ctx, 'EMBER WAKE', 8, y + 12.5, { size: 8.5, family: FONTS.display, color: PALETTE.amber });
  const items = [
    ['W/S', 'PITCH'],
    ['A/D', 'ROLL'],
    ['R/F', 'THROTTLE'],
    ['SPACE', 'DROP'],
    ['1/2', 'DECIDE'],
    ['C', 'VIEW'],
    ['G', 'GEAR'],
    ['L', 'FLAPS'],
    ['N', 'CHART'],
    ['P', 'PAUSE'],
    ['M', 'MUTE'],
    ['ESC', 'HANGAR'],
  ];
  let cx = 78;
  for (const [key, label] of items) {
    const kw = drawKeyCap(ctx, key, cx, y + 3.2, { size: 6.8, height: 11.5, padX: 3.2 });
    cx += kw + 3;
    text(ctx, label, cx, y + 12, { size: 6.6, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.78)' });
    cx += label.length * 3.55 + 8;
  }
}

export function drawReadoutBand(ctx, rect, model) {
  const { x, y, w, h } = rect;
  fillRoundRect(ctx, x, y, w, h, 4, 'rgba(6, 17, 28, 0.94)');
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 4, 'rgba(255,178,62,0.35)', 1);
  const items = [
    { label: 'ALTITUDE', value: `${Math.round(model.alt ?? 141)} FT`, color: PALETTE.amber },
    { label: 'SPEED', value: `${Math.round(model.ias ?? 74)} KT`, color: PALETTE.cream },
    { label: 'HEADING', value: `${String(Math.round(model.heading ?? 242)).padStart(3, '0')}deg ${cardinal(model.heading ?? 242)}`, color: PALETTE.amber },
  ];
  const colW = w / 3;
  for (let i = 0; i < items.length; i += 1) {
    const cx = x + i * colW;
    if (i > 0) {
      ctx.strokeStyle = 'rgba(242,230,201,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, y + 5);
      ctx.lineTo(cx, y + h - 5);
      ctx.stroke();
    }
    text(ctx, items[i].label, cx + 12, y + 11, { size: 7, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.62)' });
    text(ctx, items[i].value, cx + 12, y + 29, { size: 19, family: FONTS.display, color: items[i].color, maxWidth: colW - 22 });
  }
}

export { cardinal };
