// Brass-rimmed flight instruments: airspeed, attitude, altimeter, turn coordinator,
// heading and vertical speed, plus the four small engine/fuel dials. Every needle
// is driven by the flight state passed in.

import { PALETTE, FONTS } from './config.js';
import { TAU, rad, clamp, text, setFont } from './drawing.js';

const polar = (cx, cy, r, angleDeg) => {
  const a = rad(angleDeg);
  return { x: cx + Math.sin(a) * r, y: cy - Math.cos(a) * r };
};

export function drawBezel(ctx, cx, cy, r) {
  // outer brass ring
  const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rim.addColorStop(0, '#e3bd7a');
  rim.addColorStop(0.25, '#8a6330');
  rim.addColorStop(0.5, '#d7ab62');
  rim.addColorStop(0.75, '#6e4f2a');
  rim.addColorStop(1, '#b98a4a');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 3.2, 0, TAU);
  ctx.fill();
  // dark inner bezel
  ctx.fillStyle = '#1b1712';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 0.8, 0, TAU);
  ctx.fill();
  // face
  const face = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#1c2a33');
  face.addColorStop(0.65, '#0e1a22');
  face.addColorStop(1, '#070f15');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
}

export function drawGlass(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();
  const g = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.4, cy + r * 0.2);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  g.addColorStop(0.35, 'rgba(255, 255, 255, 0.03)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.25, cy - r * 0.45, r * 0.8, r * 0.42, -0.35, 0, TAU);
  ctx.fill();
  // faint worn scratches
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.08)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.6, cy + r * 0.25);
  ctx.lineTo(cx - r * 0.1, cy + r * 0.42);
  ctx.moveTo(cx + r * 0.2, cy - r * 0.55);
  ctx.lineTo(cx + r * 0.45, cy - r * 0.2);
  ctx.stroke();
  ctx.restore();
}

export function drawNeedle(ctx, cx, cy, angleDeg, length, opts = {}) {
  const { color = PALETTE.amber, width = 2.6, tail = 0.22, hub = 4.2, shadow = true } = opts;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rad(angleDeg));
  if (shadow) {
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = width + 1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.lineTo(2, 2 - length);
    ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, length * tail);
  ctx.lineTo(0, -length);
  ctx.stroke();
  // pointer tip
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -length - 4);
  ctx.lineTo(-width * 0.9, -length + 3);
  ctx.lineTo(width * 0.9, -length + 3);
  ctx.closePath();
  ctx.fill();
  // hub
  ctx.fillStyle = '#2b343b';
  ctx.beginPath();
  ctx.arc(0, 0, hub + 1, 0, TAU);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, hub * 0.55, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawArcTicks(ctx, cx, cy, r, startDeg, endDeg, majorStep, minorStep, opts = {}) {
  const { color = 'rgba(242, 230, 201, 0.8)', majorLen = 6, minorLen = 3, labelEvery = 1, labels = null, labelColor = PALETTE.cream, labelSize = 7.5, valueOffset = 0, valueScale = 1 } = opts;
  const span = endDeg - startDeg;
  const count = Math.round(span / minorStep);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i <= count; i += 1) {
    const deg = startDeg + i * minorStep;
    const isMajor = Math.abs((deg - startDeg) % majorStep) < 0.001 || Math.abs((deg - startDeg) % majorStep - majorStep) < 0.001;
    const p1 = polar(cx, cy, r - 1, deg);
    const p2 = polar(cx, cy, r - (isMajor ? majorLen : minorLen), deg);
    ctx.strokeStyle = color;
    ctx.lineWidth = isMajor ? 1.3 : 0.8;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    if (isMajor && labels) {
      const idx = Math.round((deg - startDeg) / majorStep);
      if (idx % labelEvery === 0) {
        const lp = polar(cx, cy, r - majorLen - 7, deg);
        const val = labels[idx];
        if (val != null) {
          text(ctx, String(val), lp.x, lp.y + 2, { size: labelSize, family: FONTS.ui, weight: 700, color: labelColor, align: 'center', baseline: 'middle' });
        }
      }
    }
  }
  ctx.restore();
}

export function drawLabel(ctx, cx, y, label) {
  text(ctx, label, cx, y, { size: 6.5, family: FONTS.ui, weight: 800, color: 'rgba(242, 230, 201, 0.72)', align: 'center' });
}

export function drawAirspeedDial(ctx, cx, cy, r, state) {
  drawBezel(ctx, cx, cy, r);
  const start = -135;
  const end = 135;
  // green speed band 72-84 kt
  const a0 = start + (72 / 160) * 270;
  const a1 = start + (84 / 160) * 270;
  ctx.strokeStyle = 'rgba(63, 154, 106, 0.85)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 7, rad(a0 - 90), rad(a1 - 90));
  ctx.stroke();
  // amber high-speed arc
  ctx.strokeStyle = 'rgba(255, 138, 31, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 7, rad(start + (130 / 160) * 270 - 90), rad(end - 90));
  ctx.stroke();
  drawArcTicks(ctx, cx, cy, r - 3, start, end, 20, 10, {
    labels: [0, 20, 40, 60, 80, 100, 120, 140, 160],
    labelEvery: 2,
    labelSize: 7,
  });
  const ias = clamp(state.ias ?? 0, 0, 160);
  const angle = start + (ias / 160) * 270;
  drawNeedle(ctx, cx, cy, angle, r - 12, { color: PALETTE.amber, width: 2.4 });
  drawGlass(ctx, cx, cy, r);
  // digital readout
  text(ctx, String(Math.round(state.ias ?? 0)), cx, cy + r * 0.48, { size: 9, family: FONTS.mono, weight: 700, color: PALETTE.amberPale, align: 'center' });
  drawLabel(ctx, cx, cy + r + 10, 'AIRSPEED KT');
}

export function drawAttitudeDial(ctx, cx, cy, r, state) {
  drawBezel(ctx, cx, cy, r);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(rad(-(state.bank ?? 0)));
  const pitchOffset = clamp(state.pitch ?? 0, -14, 14) * 2.4;
  ctx.translate(0, pitchOffset);
  // sky
  const sky = ctx.createLinearGradient(0, -r * 2, 0, 0);
  sky.addColorStop(0, '#1c6a8a');
  sky.addColorStop(1, '#4aa3b8');
  ctx.fillStyle = sky;
  ctx.fillRect(-r * 2, -r * 2, r * 4, r * 2);
  // ground
  const ground = ctx.createLinearGradient(0, 0, 0, r * 2);
  ground.addColorStop(0, '#8a5a2e');
  ground.addColorStop(1, '#3d2818');
  ctx.fillStyle = ground;
  ctx.fillRect(-r * 2, 0, r * 4, r * 2);
  // horizon
  ctx.strokeStyle = '#fff6df';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-r * 2, 0);
  ctx.lineTo(r * 2, 0);
  ctx.stroke();
  // pitch ladder
  ctx.strokeStyle = 'rgba(255, 246, 223, 0.65)';
  ctx.lineWidth = 1;
  for (let i = -3; i <= 3; i += 1) {
    if (i === 0) continue;
    const y = i * r * 0.28;
    const w = i % 2 === 0 ? r * 0.42 : r * 0.24;
    ctx.beginPath();
    ctx.moveTo(-w, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
  // fixed bank scale at top
  ctx.save();
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.85)';
  ctx.lineWidth = 1.2;
  for (const deg of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
    const p1 = polar(cx, cy, r - 2, deg);
    const p2 = polar(cx, cy, r - (deg % 30 === 0 ? 8 : 5), deg);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.restore();
  // fixed aircraft symbol
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy);
  ctx.lineTo(cx - r * 0.14, cy);
  ctx.lineTo(cx - r * 0.06, cy + 5);
  ctx.moveTo(cx + r * 0.42, cy);
  ctx.lineTo(cx + r * 0.14, cy);
  ctx.lineTo(cx + r * 0.06, cy + 5);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(cx, cy, 2.4, 0, TAU);
  ctx.fill();
  drawGlass(ctx, cx, cy, r);
  drawLabel(ctx, cx, cy + r + 10, 'ATTITUDE');
}

export function drawAltimeterDial(ctx, cx, cy, r, state) {
  drawBezel(ctx, cx, cy, r);
  const start = -135;
  const end = 135;
  drawArcTicks(ctx, cx, cy, r - 3, start, end, 50, 25, {
    labels: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7],
    labelEvery: 2,
    labelSize: 6.5,
  });
  // Re-label in hundreds: 0, 1, 2 ... 7 (x100 ft)
  const alt = clamp(state.alt ?? 0, 0, 700);
  const angle = start + (alt / 700) * 270;
  // 1000-ft style short needle (alt/1000)
  const angle2 = start + ((alt / 1000) % 1) * 270;
  drawNeedle(ctx, cx, cy, angle2, r * 0.52, { color: 'rgba(242, 230, 201, 0.55)', width: 2 });
  drawNeedle(ctx, cx, cy, angle, r - 11, { color: PALETTE.amber, width: 2.5 });
  drawGlass(ctx, cx, cy, r);
  text(ctx, String(Math.round(state.alt ?? 0)), cx, cy + r * 0.5, { size: 9, family: FONTS.mono, weight: 700, color: PALETTE.amberPale, align: 'center' });
  drawLabel(ctx, cx, cy + r + 10, 'ALTIMETER FT');
}

export function drawTurnCoordinator(ctx, cx, cy, r, state) {
  drawBezel(ctx, cx, cy, r);
  // bank scale
  ctx.save();
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.7)';
  ctx.lineWidth = 1;
  for (const deg of [-30, -20, -10, 0, 10, 20, 30]) {
    const p1 = polar(cx, cy, r - 3, deg);
    const p2 = polar(cx, cy, r - (deg === 0 ? 9 : 6), deg);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.restore();
  // mini aircraft
  ctx.save();
  ctx.translate(cx, cy - 2);
  ctx.rotate(rad(clamp(state.bank ?? 0, -35, 35)));
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.46, 0);
  ctx.lineTo(r * 0.46, 0);
  ctx.moveTo(0, -r * 0.16);
  ctx.lineTo(0, r * 0.16);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, TAU);
  ctx.fill();
  ctx.restore();
  // slip ball tube
  const tubeY = cy + r * 0.5;
  const tubeW = r * 1.05;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.roundRect(cx - tubeW / 2, tubeY - 5, tubeW, 10, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // ball position from yaw bias / gust slip
  const ball = clamp((state.gustSlip ?? 0) * 0.05 + (state.yawBias ?? 0) * 0.15, -1, 1);
  const bx = cx + ball * (tubeW / 2 - 6);
  ctx.fillStyle = '#f2e6c9';
  ctx.beginPath();
  ctx.arc(bx, tubeY, 3.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(26,36,48,0.5)';
  ctx.beginPath();
  ctx.arc(bx + 1, tubeY + 1, 1.2, 0, TAU);
  ctx.fill();
  // L / R marks
  text(ctx, 'L', cx - tubeW / 2 - 4, tubeY + 2.5, { size: 6, color: PALETTE.cream, align: 'center' });
  text(ctx, 'R', cx + tubeW / 2 + 4, tubeY + 2.5, { size: 6, color: PALETTE.cream, align: 'center' });
  drawGlass(ctx, cx, cy, r);
  drawLabel(ctx, cx, cy + r + 10, 'TURN COORD');
}

export function drawHeadingDial(ctx, cx, cy, r, state) {
  drawBezel(ctx, cx, cy, r);
  const hdg = ((state.heading ?? 0) % 360 + 360) % 360;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rad(-hdg));
  // compass card ticks every 10 deg, labels every 30
  for (let deg = 0; deg < 360; deg += 10) {
    const a = rad(deg);
    const p1 = { x: Math.sin(a) * (r - 3), y: -Math.cos(a) * (r - 3) };
    const p2 = { x: Math.sin(a) * (r - (deg % 30 === 0 ? 9 : 5)), y: -Math.cos(a) * (r - (deg % 30 === 0 ? 9 : 5)) };
    ctx.strokeStyle = deg % 30 === 0 ? 'rgba(242, 230, 201, 0.9)' : 'rgba(242, 230, 201, 0.45)';
    ctx.lineWidth = deg % 30 === 0 ? 1.3 : 0.8;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    if (deg % 90 === 0) {
      const lp = { x: Math.sin(a) * (r - 20), y: -Math.cos(a) * (r - 20) };
      const lab = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : 'W';
      text(ctx, lab, lp.x, lp.y + 3, { size: 10, family: FONTS.ui, weight: 800, color: deg === 0 ? PALETTE.amber : PALETTE.cream, align: 'center', baseline: 'middle' });
    } else if (deg % 30 === 0) {
      const lp = { x: Math.sin(a) * (r - 18), y: -Math.cos(a) * (r - 18) };
      text(ctx, String(deg / 10), lp.x, lp.y + 2.5, { size: 6.5, family: FONTS.ui, weight: 700, color: 'rgba(242,230,201,0.75)', align: 'center', baseline: 'middle' });
    }
  }
  ctx.restore();
  // fixed lubber line and aircraft
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r - 1);
  ctx.lineTo(cx, cy - r + 9);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 2);
  ctx.lineTo(cx - 5, cy + 12);
  ctx.lineTo(cx - 1.5, cy + 12);
  ctx.lineTo(cx - 1.5, cy + 20);
  ctx.lineTo(cx + 1.5, cy + 20);
  ctx.lineTo(cx + 1.5, cy + 12);
  ctx.lineTo(cx + 5, cy + 12);
  ctx.closePath();
  ctx.fill();
  drawGlass(ctx, cx, cy, r);
  text(ctx, `${String(Math.round(hdg)).padStart(3, '0')}deg`, cx, cy + r * 0.56, { size: 8, family: FONTS.mono, weight: 700, color: PALETTE.amberPale, align: 'center' });
  drawLabel(ctx, cx, cy + r + 10, 'HEADING');
}

export function drawVsiDial(ctx, cx, cy, r, state) {
  drawBezel(ctx, cx, cy, r);
  // 0 at top, climb right, descent left
  ctx.save();
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.75)';
  ctx.lineWidth = 1;
  for (let i = -15; i <= 15; i += 1) {
    const deg = (i / 15) * 150;
    const p1 = polar(cx, cy, r - 3, deg);
    const p2 = polar(cx, cy, r - (i % 5 === 0 ? 8 : 4), deg);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    if (i % 5 === 0 && i !== 0) {
      const lp = polar(cx, cy, r - 16, deg);
      text(ctx, String(Math.abs(i / 5)), lp.x, lp.y + 2.5, { size: 6.5, color: PALETTE.cream, align: 'center', baseline: 'middle' });
    }
  }
  ctx.restore();
  text(ctx, '0', cx, cy - r + 13, { size: 7, color: PALETTE.cream, align: 'center' });
  const vs = clamp(state.vsFpm ?? 0, -1500, 1500);
  const angle = (vs / 1500) * 150;
  drawNeedle(ctx, cx, cy, angle, r - 11, { color: PALETTE.amber, width: 2.4 });
  drawGlass(ctx, cx, cy, r);
  text(ctx, `${vs >= 0 ? '+' : ''}${Math.round(vs / 10) * 10}`, cx, cy + r * 0.5, { size: 7.5, family: FONTS.mono, weight: 700, color: PALETTE.amberPale, align: 'center' });
  drawLabel(ctx, cx, cy + r + 10, 'VERT SPEED');
}

export function drawSmallDial(ctx, cx, cy, r, label, pct, opts = {}) {
  const { color = PALETTE.amber, unit = '%' } = opts;
  drawBezel(ctx, cx, cy, r);
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.55)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i <= 6; i += 1) {
    const deg = -120 + i * 40;
    const p1 = polar(cx, cy, r - 2, deg);
    const p2 = polar(cx, cy, r - (i % 2 === 0 ? 6 : 4), deg);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  const angle = -120 + clamp(pct, 0, 1) * 240;
  drawNeedle(ctx, cx, cy, angle, r - 6, { color, width: 1.6, hub: 2.4, tail: 0.15 });
  drawGlass(ctx, cx, cy, r);
  text(ctx, label, cx, cy + r + 7, { size: 5.5, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.7)', align: 'center' });
  text(ctx, `${Math.round(pct * 100)}${unit}`, cx, cy + r * 0.55, { size: 6, family: FONTS.mono, weight: 700, color: PALETTE.amberPale, align: 'center' });
}

export function drawAllBigDials(ctx, state, opts = {}) {
  const y = opts.y ?? 568;
  const r = opts.r ?? 40;
  const xs = opts.xs ?? [208, 308, 408, 508, 608, 708];
  drawAirspeedDial(ctx, xs[0], y, r, state);
  drawAttitudeDial(ctx, xs[1], y, r, state);
  drawAltimeterDial(ctx, xs[2], y, r, state);
  drawTurnCoordinator(ctx, xs[3], y, r, state);
  drawHeadingDial(ctx, xs[4], y, r, state);
  drawVsiDial(ctx, xs[5], y, r, state);
}
