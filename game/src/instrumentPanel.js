// Bottom instrument panel: left identity stack and annunciator lights, six big
// brass-rimmed dials, four small fuel/coolant dials and the throttle lever slot.

import { PALETTE, FONTS, LAYOUT } from './config.js';
import { text, fillRoundRect, strokeRoundRect, clamp, setFont } from './drawing.js';
import { drawAllBigDials, drawSmallDial } from './dialRenderer.js';
import { throttleBand, throttlePct, leverYForThrottle } from './throttleDiscipline.js';
import { engineTemps } from './engineHealth.js';

export function annunciatorsFor(state) {
  const gearUp = !state.gearDown;
  return [
    { label: gearUp ? 'GEAR UP' : 'GEAR DOWN', lit: true, color: PALETTE.greenBright },
    { label: `FLAPS ${state.flaps}`, lit: state.flaps > 0, color: PALETTE.amber },
    { label: 'LANDING LT', lit: state.landingLight !== false, color: PALETTE.amber },
    { label: 'LOW FUEL', lit: Boolean(state.lowFuel), color: PALETTE.redBright },
    { label: 'STALL', lit: Boolean(state.stalled), color: PALETTE.redBright },
    { label: 'HOT ENG', lit: Boolean(state.hotEng), color: PALETTE.redBright },
  ];
}

export function drawInstrumentPanel(ctx, state, opts = {}) {
  const rect = LAYOUT.panel;
  const { x, y, w, h } = rect;
  // panel background
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, '#14222c');
  bg.addColorStop(0.12, '#0c1720');
  bg.addColorStop(0.85, '#081118');
  bg.addColorStop(1, '#050b10');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  // top brass rail
  const rail = ctx.createLinearGradient(0, y, 0, y + 6);
  rail.addColorStop(0, '#e3bd7a');
  rail.addColorStop(0.45, '#8a6330');
  rail.addColorStop(1, '#3d2a15');
  ctx.fillStyle = rail;
  ctx.fillRect(x, y, w, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x, y + 5, w, 2);
  // rivets
  ctx.fillStyle = 'rgba(227, 189, 122, 0.45)';
  for (let rx = 14; rx < w; rx += 64) {
    ctx.beginPath();
    ctx.arc(rx, y + 12, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // left stack
  const lx = 10;
  text(ctx, 'INSTRUMENTS', lx, y + 21, { size: 9, family: FONTS.ui, weight: 800, color: PALETTE.amber });
  text(ctx, 'PANEL LIGHTS ON', lx, y + 31, { size: 6.5, family: FONTS.ui, weight: 700, color: 'rgba(242,230,201,0.62)' });
  text(ctx, 'No. 7', lx, y + 46, { size: 13, family: FONTS.display, color: PALETTE.cream });
  text(ctx, 'HAI AU 07', lx + 42, y + 45, { size: 8.5, family: FONTS.ui, weight: 800, color: PALETTE.cream });
  text(ctx, `${Math.round(state.ias ?? 0)} KT - ${Math.round(state.alt ?? 0)} FT`, lx, y + 59, {
    size: 8.5,
    family: FONTS.mono,
    weight: 700,
    color: PALETTE.amberPale,
  });

  // annunciator grid 2 x 3
  const ann = annunciatorsFor(state);
  const cellW = 66;
  const cellH = 13;
  const gridX = lx;
  const gridY = y + 66;
  for (let i = 0; i < ann.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = gridX + col * (cellW + 3);
    const cy = gridY + row * (cellH + 3);
    fillRoundRect(ctx, cx, cy, cellW, cellH, 2.5, ann[i].lit ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.025)');
    strokeRoundRect(ctx, cx + 0.5, cy + 0.5, cellW - 1, cellH - 1, 2.5, ann[i].lit ? ann[i].color : 'rgba(242,230,201,0.16)', ann[i].lit ? 1.1 : 0.7);
    if (ann[i].lit) {
      ctx.fillStyle = ann[i].color;
      ctx.beginPath();
      ctx.arc(cx + 7, cy + cellH / 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, ann[i].label, cx + 13, cy + cellH / 2 + 2.3, {
      size: 6.5,
      family: FONTS.ui,
      weight: 800,
      color: ann[i].lit ? ann[i].color : 'rgba(242,230,201,0.34)',
      maxWidth: cellW - 15,
    });
  }

  // six big dials
  drawAllBigDials(ctx, state, { y: y + 56, r: 40, xs: [208, 308, 408, 508, 608, 708] });

  // four small dials 2x2
  const smallX = [770, 812];
  const smallY = [y + 34, y + 76];
  const fuelL = state.fuelLeftPct ?? state.fuelPct ?? 0.5;
  const fuelR = state.fuelRightPct ?? state.fuelPct ?? 0.5;
  const temps = state.engineTemps ?? { leftCool: 72, rightCool: 78 };
  drawSmallDial(ctx, smallX[0], smallY[0], 16, 'FUEL L', fuelL, { color: fuelL < 0.2 ? PALETTE.redBright : PALETTE.amber });
  drawSmallDial(ctx, smallX[1], smallY[0], 16, 'FUEL R', fuelR, { color: fuelR < 0.2 ? PALETTE.redBright : PALETTE.amber });
  drawSmallDial(ctx, smallX[0], smallY[1], 16, 'L COOL', clamp(temps.leftCool / 130, 0, 1), { color: temps.leftCool > 108 ? PALETTE.redBright : PALETTE.greenBright });
  drawSmallDial(ctx, smallX[1], smallY[1], 16, 'R COOL', clamp(temps.rightCool / 130, 0, 1), { color: temps.rightCool > 108 ? PALETTE.redBright : PALETTE.greenBright });

  // throttle block
  const tx = 852;
  text(ctx, 'THROTTLE', tx, y + 20, { size: 8.5, family: FONTS.ui, weight: 800, color: PALETTE.amber });
  const pct = throttlePct(state.throttle ?? 0);
  text(ctx, `${pct}%`, tx, y + 44, { size: 24, family: FONTS.display, color: PALETTE.cream });
  const band = throttleBand(state.throttle ?? 0);
  text(ctx, band.name, tx, y + 57, { size: 8, family: FONTS.ui, weight: 800, color: band.color });
  text(ctx, `RPM ${state.rpm ?? 2140}`, tx, y + 68, { size: 7, family: FONTS.mono, weight: 700, color: 'rgba(242,230,201,0.6)' });

  // lever slot
  const slot = { x: 936, y: y + 18, w: 20, h: h - 18 - 14 };
  fillRoundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8, '#050b10');
  strokeRoundRect(ctx, slot.x + 0.5, slot.y + 0.5, slot.w - 1, slot.h - 1, 8, 'rgba(227,189,122,0.55)', 1.2);
  // slot ticks
  for (let i = 0; i <= 10; i += 1) {
    const ty = slot.y + (i / 10) * slot.h;
    ctx.strokeStyle = 'rgba(242,230,201,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(slot.x + 2, ty);
    ctx.lineTo(slot.x + (i % 5 === 0 ? 8 : 5), ty);
    ctx.stroke();
  }
  // lever knob
  const leverY = leverYForThrottle(slot, state.throttle ?? 0);
  const knobY = clamp(leverY, slot.y + 4, slot.y + slot.h - 4);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(slot.x + 7, knobY, 6, 6);
  fillRoundRect(ctx, slot.x - 4, knobY - 5, slot.w + 8, 10, 4, PALETTE.amber);
  strokeRoundRect(ctx, slot.x - 3.5, knobY - 4.5, slot.w + 7, 9, 4, '#7a4a12', 1);
  ctx.fillStyle = PALETTE.ink;
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(slot.x + 2 + i * 5, knobY - 2, 2, 4);
  }
  // slot labels
  text(ctx, 'FULL', slot.x + 24, slot.y + 8, { size: 6.5, family: FONTS.ui, weight: 700, color: 'rgba(242,230,201,0.6)' });
  text(ctx, 'BEST', slot.x + 24, slot.y + slot.h * 0.72, { size: 6.5, family: FONTS.ui, weight: 700, color: PALETTE.greenBright });
  text(ctx, 'RANGE', slot.x + 24, slot.y + slot.h * 0.72 + 8, { size: 6.5, family: FONTS.ui, weight: 700, color: PALETTE.greenBright });
  text(ctx, 'LOW', slot.x + 24, slot.y + slot.h - 2, { size: 6.5, family: FONTS.ui, weight: 700, color: 'rgba(242,230,201,0.6)' });
  // green best-range band on slot
  ctx.fillStyle = 'rgba(63, 154, 106, 0.55)';
  const bandTop = slot.y + slot.h * (1 - 0.36);
  const bandBot = slot.y + slot.h * (1 - 0.18);
  ctx.fillRect(slot.x + slot.w - 4, bandTop, 3, bandBot - bandTop);

  // bottom edge highlight
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x, y + h - 2, w, 2);
}
