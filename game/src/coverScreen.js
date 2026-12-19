// The cover: one clean painted scene of Hai Au 07 running home ahead of the
// Eyewall, with lit flight instruments and the priced BINGO FUEL plaque.
// Five text blocks only: title, counts strip, small HUD, priced plaque, instruments.

import { PALETTE, FONTS, W, H } from './config.js';
import {
  TAU,
  rad,
  clamp,
  text,
  measureText,
  fillRoundRect,
  strokeRoundRect,
} from './drawing.js';
import {
  drawSky,
  drawStormWall,
  drawKarst,
  drawJunks,
  drawLighthouse,
  drawPier,
  drawFlares,
} from './karstWorld.js';
import { drawSea, drawLane } from './seaRenderer.js';
import { drawRain, drawGustShaft, drawSpray, drawLightningFlash, rainSlantDeg } from './rainAndSpray.js';
import { drawFlyingBoatChase } from './flyingBoat.js';
import { chaseCameraState, planeScreenTransform } from './chaseCamera.js';
import { COUNTS } from './counts.js';
import { drawTargetRing } from './posterScene.js';

const HORIZON_Y = 372;

function polar(cx, cy, r, angleDeg) {
  const a = rad(angleDeg);
  return { x: cx + Math.sin(a) * r, y: cy - Math.cos(a) * r };
}

function glowText(ctx, str, x, y, opts, glow = 'rgba(255, 178, 62, 0.75)', blur = 12) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = blur;
  text(ctx, str, x, y, opts);
  ctx.restore();
}

function drawSegments(ctx, segments, x, y, opts = {}) {
  let cx = x;
  for (const seg of segments) {
    const size = seg.size ?? opts.size ?? 20;
    const family = seg.family ?? opts.family ?? FONTS.ui;
    const weight = seg.weight ?? opts.weight ?? 800;
    text(ctx, seg.text, cx, y, {
      size,
      family,
      weight,
      color: seg.color ?? opts.color ?? PALETTE.cream,
      shadow: opts.shadow ?? null,
    });
    cx += measureText(ctx, seg.text, size, family, weight);
  }
  return cx;
}

// ── lit instrument dials ─────────────────────────────────────────────────────

function drawDialFace(ctx, cx, cy, r) {
  // warm glow behind the dial
  const glow = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r * 1.65);
  glow.addColorStop(0, 'rgba(255, 178, 62, 0.30)');
  glow.addColorStop(0.55, 'rgba(255, 150, 60, 0.11)');
  glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.65, 0, TAU);
  ctx.fill();
  // brass bezel
  const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rim.addColorStop(0, '#ffe3a8');
  rim.addColorStop(0.25, '#b98a4a');
  rim.addColorStop(0.5, '#f0c87e');
  rim.addColorStop(0.75, '#6e4f2a');
  rim.addColorStop(1, '#d7ab62');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4.2, 0, TAU);
  ctx.fill();
  // inner dark bezel
  ctx.fillStyle = '#1b1712';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 1.2, 0, TAU);
  ctx.fill();
  // dark face
  const face = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#223744');
  face.addColorStop(0.62, '#0e1a22');
  face.addColorStop(1, '#050b10');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  // inner lit rim
  ctx.strokeStyle = 'rgba(255, 190, 100, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.2, 0, TAU);
  ctx.stroke();
}

function drawGlass(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();
  const g = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.4, cy + r * 0.2);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
  g.addColorStop(0.35, 'rgba(255, 255, 255, 0.035)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.25, cy - r * 0.45, r * 0.8, r * 0.42, -0.35, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawLitNeedle(ctx, cx, cy, angleDeg, length, opts = {}) {
  const { color = PALETTE.amber, width = 3.2, tail = 0.22, hub = 5.5 } = opts;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rad(angleDeg));
  // glow stroke
  ctx.shadowColor = 'rgba(255, 178, 62, 0.95)';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, length * tail);
  ctx.lineTo(0, -length);
  ctx.stroke();
  // bright core
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255, 246, 220, 0.92)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, length * tail * 0.8);
  ctx.lineTo(0, -length + 2);
  ctx.stroke();
  // pointer tip
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -length - 4.5);
  ctx.lineTo(-width * 1.35, -length + 3);
  ctx.lineTo(width * 1.35, -length + 3);
  ctx.closePath();
  ctx.fill();
  // hub
  ctx.fillStyle = '#2b343b';
  ctx.beginPath();
  ctx.arc(0, 0, hub + 1.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, hub * 0.55, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawGhostNeedle(ctx, cx, cy, angleDeg, length) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rad(angleDeg));
  ctx.strokeStyle = 'rgba(255, 214, 150, 0.30)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, length * 0.2);
  ctx.lineTo(0, -length);
  ctx.stroke();
  ctx.restore();
}

function drawMotionArc(ctx, cx, cy, radius, fromDeg, toDeg, color = 'rgba(255, 210, 140, 0.72)') {
  if (Math.abs(toDeg - fromDeg) < 0.5) return;
  const a0 = rad(fromDeg - 90);
  const a1 = rad(toDeg - 90);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, a0, a1, false);
  ctx.stroke();
  // arrowhead at the moving end
  const dir = a1 + Math.PI / 2;
  const tx = cx + Math.cos(a1) * radius + Math.cos(dir) * 4;
  const ty = cy + Math.sin(a1) * radius + Math.sin(dir) * 4;
  const bx = tx - Math.cos(dir) * 7;
  const by = ty - Math.sin(dir) * 7;
  const nx = -Math.sin(dir);
  const ny = Math.cos(dir);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(bx + nx * 4, by + ny * 4);
  ctx.lineTo(bx - nx * 4, by - ny * 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawScaleDial(ctx, cx, cy, r, opts) {
  const { value, min = 0, max = 160, step = 10, major = 20, labels = [], band = null, prev = null } = opts;
  drawDialFace(ctx, cx, cy, r);
  const start = -120;
  const end = 120;
  const degFor = (v) => start + ((v - min) / (max - min)) * (end - start);

  // lit tick marks
  ctx.save();
  ctx.shadowColor = 'rgba(255, 190, 100, 0.55)';
  ctx.shadowBlur = 4;
  for (let v = min; v <= max + 0.001; v += step) {
    const deg = degFor(v);
    const isMajor = Math.abs(v % major) < 0.001;
    const p1 = polar(cx, cy, r - 2.5, deg);
    const p2 = polar(cx, cy, r - (isMajor ? 9.5 : 5.5), deg);
    ctx.strokeStyle = isMajor ? 'rgba(255, 225, 170, 0.95)' : 'rgba(242, 230, 201, 0.55)';
    ctx.lineWidth = isMajor ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.restore();

  // labels
  for (const label of labels) {
    const deg = degFor(label.value);
    const lp = polar(cx, cy, r - 17, deg);
    text(ctx, label.text, lp.x, lp.y, {
      size: 7.5,
      family: FONTS.ui,
      weight: 800,
      color: 'rgba(255, 232, 190, 0.92)',
      align: 'center',
      baseline: 'middle',
    });
  }

  // lit gate band (speed on-speed gate)
  if (band) {
    const a0 = rad(degFor(band.from) - 90);
    const a1 = rad(degFor(band.to) - 90);
    ctx.save();
    ctx.strokeStyle = 'rgba(111, 211, 154, 0.95)';
    ctx.shadowColor = 'rgba(111, 211, 154, 0.85)';
    ctx.shadowBlur = 7;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 5, a0, a1, false);
    ctx.stroke();
    ctx.restore();
  }

  const needleDeg = degFor(value);
  const prevDeg = prev != null ? degFor(prev) : needleDeg - 8;
  drawGhostNeedle(ctx, cx, cy, prevDeg, r - 10);
  drawMotionArc(ctx, cx, cy, r - 11, prevDeg, needleDeg);
  drawLitNeedle(ctx, cx, cy, needleDeg, r - 9);
  drawGlass(ctx, cx, cy, r);
}

function drawHeadingDial(ctx, cx, cy, r, opts) {
  const { value = 277, prev = 268 } = opts;
  drawDialFace(ctx, cx, cy, r);
  // compass ticks every 10 degrees, majors every 30
  ctx.save();
  ctx.shadowColor = 'rgba(255, 190, 100, 0.5)';
  ctx.shadowBlur = 4;
  for (let d = 0; d < 360; d += 10) {
    const isMajor = d % 30 === 0;
    const p1 = polar(cx, cy, r - 2.5, d);
    const p2 = polar(cx, cy, r - (isMajor ? 9.5 : 5.5), d);
    ctx.strokeStyle = isMajor ? 'rgba(255, 225, 170, 0.95)' : 'rgba(242, 230, 201, 0.5)';
    ctx.lineWidth = isMajor ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.restore();
  // cardinal letters
  const cards = [
    { text: 'N', deg: 0 },
    { text: 'E', deg: 90 },
    { text: 'S', deg: 180 },
    { text: 'W', deg: 270 },
  ];
  for (const c of cards) {
    const lp = polar(cx, cy, r - 17, c.deg);
    text(ctx, c.text, lp.x, lp.y, {
      size: 8.5,
      family: FONTS.ui,
      weight: 800,
      color: c.deg === 270 ? PALETTE.amber : 'rgba(255, 232, 190, 0.92)',
      align: 'center',
      baseline: 'middle',
    });
  }
  // fixed lubber line at the top
  ctx.strokeStyle = 'rgba(255, 178, 62, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r + 1);
  ctx.lineTo(cx, cy - r + 8);
  ctx.stroke();

  const norm = ((value % 360) + 360) % 360;
  const prevNorm = ((prev % 360) + 360) % 360;
  drawGhostNeedle(ctx, cx, cy, prevNorm, r - 10);
  drawMotionArc(ctx, cx, cy, r - 11, prevNorm, norm);
  drawLitNeedle(ctx, cx, cy, norm, r - 9);
  drawGlass(ctx, cx, cy, r);
}

// ── bottom dashboard: priced plaque + lit instrument cluster ─────────────────

function drawBrassRail(ctx, x, y, w) {
  const rail = ctx.createLinearGradient(0, y, 0, y + 6);
  rail.addColorStop(0, '#ffe3a8');
  rail.addColorStop(0.35, '#b98a4a');
  rail.addColorStop(0.7, '#6e4f2a');
  rail.addColorStop(1, '#2b1d0f');
  ctx.fillStyle = rail;
  ctx.fillRect(x, y, w, 6);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(x, y + 6, w, 2);
  ctx.fillStyle = 'rgba(255, 240, 205, 0.55)';
  for (let rx = x + 18; rx < x + w; rx += 58) {
    ctx.beginPath();
    ctx.arc(rx, y + 3, 1.4, 0, TAU);
    ctx.fill();
  }
}

function drawPlaque(ctx, x, y, w, h, decision) {
  const d = decision ?? {};
  const options = d.options ?? [];
  const opt1 = options[0] ?? { key: 1, label: 'STRAIGHT IN', text: 'lands with reserve, drops 2 rings' };
  const opt2 = options[1] ?? { key: 2, label: 'PRESS ON', text: 'about 99 kg spare at the strip' };

  // plaque body
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  const body = ctx.createLinearGradient(0, y, 0, y + h);
  body.addColorStop(0, '#123049');
  body.addColorStop(0.45, '#0a1e30');
  body.addColorStop(1, '#050f18');
  fillRoundRect(ctx, x, y, w, h, 8, body);
  ctx.restore();
  // brass rim + inner line
  strokeRoundRect(ctx, x + 1, y + 1, w - 2, h - 2, 8, '#e3bd7a', 2.6);
  strokeRoundRect(ctx, x + 5.5, y + 5.5, w - 11, h - 11, 5, 'rgba(255, 178, 62, 0.32)', 1);
  // top highlight
  ctx.fillStyle = 'rgba(255, 240, 205, 0.12)';
  ctx.fillRect(x + 12, y + 3, w - 24, 1.2);

  // header
  glowText(ctx, d.title ?? 'BINGO FUEL', x + 20, y + 38, {
    size: 34,
    family: FONTS.display,
    color: PALETTE.amber,
    stroke: 'rgba(7, 19, 31, 0.9)',
    strokeWidth: 4,
  }, 'rgba(255, 178, 62, 0.55)', 8);
  const fuelKg = d.fuelKg ?? 44;
  const bingoKg = d.bingoKg ?? 124;
  text(ctx, `${fuelKg} KG ABOARD · BINGO ${bingoKg} KG`, x + w - 20, y + 35, {
    size: 19,
    family: FONTS.ui,
    weight: 800,
    color: 'rgba(242, 230, 201, 0.92)',
    align: 'right',
    maxWidth: w - 210,
  });
  ctx.strokeStyle = 'rgba(255, 178, 62, 0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 47);
  ctx.lineTo(x + w - 16, y + 47);
  ctx.stroke();

  // two numbered option rows
  const ringsLost = opt1.effect?.forfeitRings ?? 2;
  const spareKg = d.spareKg ?? 99;
  const rows = [
    {
      key: opt1.key ?? 1,
      label: opt1.label ?? 'STRAIGHT IN',
      segments: [
        { text: `DROPS ${ringsLost} RINGS`, color: PALETTE.amberHot },
        { text: '  ·  ', color: 'rgba(242,230,201,0.6)' },
        { text: 'LANDS WITH RESERVE', color: PALETTE.greenBright },
      ],
      highlight: true,
    },
    {
      key: opt2.key ?? 2,
      label: opt2.label ?? 'PRESS ON',
      segments: [
        { text: 'RISKS RESERVE', color: PALETTE.amberHot },
        { text: '  ·  ', color: 'rgba(242,230,201,0.6)' },
        { text: `${spareKg} KG SPARE AT STRIP`, color: PALETTE.greenBright },
      ],
      highlight: false,
    },
  ];
  const rowX = x + 12;
  const rowW = w - 24;
  const rowH = 58;
  const rowGap = 6;
  const rowTop = y + 53;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const ry = rowTop + i * (rowH + rowGap);
    fillRoundRect(ctx, rowX, ry, rowW, rowH, 5, row.highlight ? 'rgba(255, 178, 62, 0.14)' : 'rgba(255, 255, 255, 0.045)');
    strokeRoundRect(ctx, rowX + 0.5, ry + 0.5, rowW - 1, rowH - 1, 5, row.highlight ? 'rgba(255, 178, 62, 0.55)' : 'rgba(242, 230, 201, 0.2)', 1);
    // left accent bar
    ctx.fillStyle = row.highlight ? PALETTE.amber : 'rgba(242, 230, 201, 0.3)';
    ctx.fillRect(rowX, ry + 4, 4, rowH - 8);
    // number badge
    const bx = rowX + 27;
    const by = ry + rowH / 2;
    ctx.fillStyle = row.highlight ? PALETTE.amber : '#d99a3a';
    ctx.beginPath();
    ctx.arc(bx, by, 17, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(7, 19, 31, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, String(row.key), bx, by + 1, {
      size: 24,
      family: FONTS.display,
      color: PALETTE.ink,
      align: 'center',
      baseline: 'middle',
    });
    // label
    text(ctx, row.label, rowX + 54, ry + 24, {
      size: 27,
      family: FONTS.display,
      color: row.highlight ? PALETTE.amber : PALETTE.cream,
      shadow: 'rgba(0, 0, 0, 0.5)',
    });
    // cost + loss line
    drawSegments(ctx, row.segments, rowX + 54, ry + 48, {
      size: 23,
      family: FONTS.ui,
      weight: 800,
      shadow: 'rgba(0, 0, 0, 0.45)',
    });
  }
}

function drawInstrumentCluster(ctx, x, y, w, h, model) {
  // panel body
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  const body = ctx.createLinearGradient(0, y, 0, y + h);
  body.addColorStop(0, '#123049');
  body.addColorStop(0.45, '#0a1e30');
  body.addColorStop(1, '#050f18');
  fillRoundRect(ctx, x, y, w, h, 8, body);
  ctx.restore();
  strokeRoundRect(ctx, x + 1, y + 1, w - 2, h - 2, 8, '#e3bd7a', 2.6);
  strokeRoundRect(ctx, x + 5.5, y + 5.5, w - 11, h - 11, 5, 'rgba(255, 178, 62, 0.32)', 1);
  ctx.fillStyle = 'rgba(255, 240, 205, 0.12)';
  ctx.fillRect(x + 12, y + 3, w - 24, 1.2);

  const inst = model.instrument ?? {};
  const ias = Math.round(inst.ias ?? model.ias ?? 93);
  const alt = Math.round(inst.alt ?? model.alt ?? 311);
  const heading = Math.round(((inst.heading ?? model.heading ?? 277) % 360 + 360) % 360);

  const cols = [
    { cx: x + 60, numeral: `${ias}`, label: 'AIRSPEED · KT', kind: 'speed', value: ias, prev: Math.max(0, ias - 7) },
    { cx: x + 182, numeral: `${alt}`, label: 'ALTITUDE · FT', kind: 'alt', value: alt, prev: Math.max(0, alt - 24) },
    { cx: x + 304, numeral: `${heading}°`, label: 'HEADING · DEG', kind: 'heading', value: heading, prev: (heading - 9 + 360) % 360 },
  ];

  for (const col of cols) {
    // giant lit numeral
    glowText(ctx, col.numeral, col.cx, y + 44, {
      size: col.kind === 'heading' ? 38 : 42,
      family: FONTS.display,
      color: PALETTE.amber,
      align: 'center',
      stroke: 'rgba(7, 19, 31, 0.9)',
      strokeWidth: 4,
      shadow: 'rgba(0, 0, 0, 0.55)',
    }, 'rgba(255, 178, 62, 0.8)', 12);

    const cy = y + 108;
    const r = 40;
    if (col.kind === 'speed') {
      drawScaleDial(ctx, col.cx, cy, r, {
        value: col.value,
        min: 0,
        max: 160,
        step: 10,
        major: 20,
        labels: [
          { value: 0, text: '0' },
          { value: 40, text: '40' },
          { value: 80, text: '80' },
          { value: 120, text: '120' },
          { value: 160, text: '160' },
        ],
        band: { from: 72, to: 84 },
        prev: col.prev,
      });
    } else if (col.kind === 'alt') {
      drawScaleDial(ctx, col.cx, cy, r, {
        value: col.value,
        min: 0,
        max: 500,
        step: 25,
        major: 50,
        labels: [
          { value: 0, text: '0' },
          { value: 100, text: '100' },
          { value: 200, text: '200' },
          { value: 300, text: '300' },
          { value: 400, text: '400' },
          { value: 500, text: '500' },
        ],
        prev: col.prev,
      });
    } else {
      drawHeadingDial(ctx, col.cx, cy, r, { value: col.value, prev: col.prev });
    }
    text(ctx, col.label, col.cx, y + h - 11, {
      size: 15,
      family: FONTS.ui,
      weight: 800,
      color: 'rgba(255, 232, 190, 0.92)',
      align: 'center',
      maxWidth: 112,
    });
  }
}

// ── top chrome: title, counts strip, small HUD ───────────────────────────────

function drawTitleBlock(ctx) {
  // red slash accent
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(28, 30, 6, 58);
  glowText(ctx, 'EMBER WAKE', 42, 90, {
    size: 84,
    family: FONTS.display,
    color: PALETTE.amber,
    stroke: 'rgba(7, 19, 31, 0.96)',
    strokeWidth: 8,
    shadow: 'rgba(0, 0, 0, 0.55)',
  }, 'rgba(255, 150, 50, 0.35)', 10);
  text(ctx, 'TYPHOON No. 9 - HA LONG BAY', 46, 120, {
    size: 20,
    family: FONTS.ui,
    weight: 800,
    color: PALETTE.cream,
    stroke: 'rgba(7, 19, 31, 0.9)',
    strokeWidth: 4,
    shadow: 'rgba(0, 0, 0, 0.5)',
  });
  // counts strip
  const counts = `${COUNTS.sorties} SORTIES · ${COUNTS.stages} STAGES · ${COUNTS.fronts} FRONTS · ${COUNTS.refits} REFITS · ${COUNTS.feats} FEATS`;
  const sx = 32;
  const sy = 136;
  const sw = 660;
  const sh = 36;
  fillRoundRect(ctx, sx, sy, sw, sh, 5, 'rgba(7, 19, 31, 0.88)');
  strokeRoundRect(ctx, sx + 0.5, sy + 0.5, sw - 1, sh - 1, 5, 'rgba(255, 178, 62, 0.55)', 1.2);
  text(ctx, counts, sx + sw / 2, sy + sh / 2 + 1, {
    size: 21,
    family: FONTS.ui,
    weight: 800,
    color: PALETTE.amberPale,
    align: 'center',
    baseline: 'middle',
    maxWidth: sw - 18,
  });
}

function drawSmallHud(ctx, model) {
  const x = 704;
  const y = 26;
  const w = 296;
  const h = 62;
  fillRoundRect(ctx, x, y, w, h, 6, 'rgba(7, 19, 31, 0.88)');
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 6, 'rgba(255, 178, 62, 0.55)', 1.2);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(x, y + 5, 4, h - 10);
  const sortie = model.top?.sortieLabel ?? 'SORTIE 9/9';
  const title = model.top?.sortieTitle ?? 'LAST LIGHT';
  const clock = `${Math.floor((model.landfallSec ?? 287) / 60)}:${String(Math.floor((model.landfallSec ?? 287) % 60)).padStart(2, '0')}`;
  text(ctx, `${sortie} · ${title}`, x + 16, y + 25, {
    size: 17,
    family: FONTS.ui,
    weight: 800,
    color: PALETTE.cream,
    maxWidth: w - 26,
  });
  const moment = model.moment?.text ?? 'ON RAILS! x8';
  text(ctx, `LANDFALL ${clock} · ${moment}`, x + 16, y + 47, {
    size: 17,
    family: FONTS.ui,
    weight: 800,
    color: PALETTE.amber,
    maxWidth: w - 26,
  });
}

// ── the full cover ───────────────────────────────────────────────────────────

export function drawCoverScreen(ctx, model, t = 0) {
  const rect = { x: 0, y: 0, w: W, h: H };
  const horizonY = HORIZON_Y;
  const flight = model.flight ?? {
    heading: model.heading ?? 277,
    bank: model.bank ?? -18,
    speed: model.ias ?? 93,
    alt: model.alt ?? 311,
    s: 2.3,
    lat: 0,
    pitch: 1.2,
    shake: 0.1,
    gustKt: 32,
  };
  const front = model.front ?? {};
  const gustKt = front.gustNow ?? 32;
  const cells = model.cellsAhead ?? [];
  const camera = chaseCameraState(flight, t);
  const sunX = 756;
  // Phase the wall so the frozen shot catches a lightning bolt.
  const wallT = t + 4.7;

  // painted scene: sky, Eyewall, sea, lane 27, karst, boats, lighthouse, pier, flares
  drawSky(ctx, rect, model.sea ?? {}, t, { horizonY, sunX, sunY: horizonY - 32 });
  drawStormWall(ctx, rect, model.sea ?? {}, wallT, {
    horizonY,
    wallFrac: 0.33,
    wallNm: front.wallNm ?? 2.8,
    gustKt,
    lightning: front.lightning ?? 0.68,
    seed: 9,
    showLabel: false,
  });
  // broad warm sunset wash on the open side of the frame
  const sunWash = ctx.createRadialGradient(sunX, horizonY - 34, 12, sunX, horizonY - 34, 310);
  sunWash.addColorStop(0, 'rgba(255, 196, 116, 0.26)');
  sunWash.addColorStop(0.5, 'rgba(255, 150, 80, 0.10)');
  sunWash.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = sunWash;
  ctx.beginPath();
  ctx.arc(sunX, horizonY - 34, 310, 0, TAU);
  ctx.fill();
  const sprayPoints = cells
    .filter((c) => c.ds > 0.02 && c.ds < 0.8)
    .map((c) => ({
      x: W * (0.54 + (c.lat - (flight.lat ?? 0)) * 2.0 + c.ds * 0.12),
      y: horizonY + 26 + c.ds * 40,
      intensity: 1.2,
    }));
  drawSea(ctx, rect, model.sea ?? {}, t, { horizonY, sunX, sprayPoints });
  drawLane(ctx, rect, model.sea ?? {}, t, {
    horizonY,
    laneX: 812,
    laneTopY: horizonY + 2,
    laneBottomY: 426,
    topW: 10,
    bottomW: 88,
    label: '27',
    papi: [0, 0, 1, 1],
    lightsOn: true,
    flarePath: true,
  });
  drawKarst(ctx, rect, model.sea ?? {}, t, { horizonY, parallax: 8, seed: 5 });
  drawJunks(ctx, rect, model.sea ?? {}, t, {
    horizonY,
    boats: [
      { x: 0.39, y: 0.022, s: 0.62, sail: '#d9a441' },
      { x: 0.68, y: 0.05, s: 0.82, sail: '#b23a2a' },
      { x: 0.91, y: 0.028, s: 0.68, sail: '#e8d8b4' },
    ],
  });
  drawLighthouse(ctx, rect, model.sea ?? {}, t, { horizonY, x: 934, baseY: horizonY - 44 });
  drawPier(ctx, rect, model.sea ?? {}, t, { horizonY, x: 694, y: horizonY + 42, count: 2 });
  drawFlares(ctx, rect, model.sea ?? {}, t, { horizonY });

  // gust-cell shafts ahead
  const slant = rainSlantDeg(gustKt);
  for (const cell of cells) {
    if (cell.ds < -0.02 || cell.ds > 0.8) continue;
    const sx = W * (0.54 + (cell.lat - (flight.lat ?? 0)) * 2.0 + cell.ds * 0.12);
    const topY = horizonY - 176 + cell.ds * 52;
    const baseY = horizonY + 26 + cell.ds * 40;
    const width = 62 + (0.35 - Math.min(0.35, cell.ds)) * 92;
    drawGustShaft(ctx, {
      x: sx,
      topY,
      baseY,
      width,
      slant,
      t,
      rain: cell.rain ?? 0.9,
      alpha: 0.6,
      label: null,
      seed: 3 + (cell.id?.length ?? 1),
    });
  }

  // target ring ahead, over the lit lane
  drawTargetRing(ctx, 818, 296, 40, 46, t, { label: '', alpha: 1 });
  drawTargetRing(ctx, 752, 304, 23, 26, t, { label: '', alpha: 0.32 });

  // rain behind the aircraft
  drawRain(ctx, rect, { rain: front.rain ?? 0.94, gustKt }, t, { count: 190, seed: 7 });

  // aircraft: ~20% larger than the old cover (effective scale ~1.27 vs ~1.05)
  const tr = planeScreenTransform(flight, camera, rect, { xFrac: 0.59, yFrac: 0.462, scale: 1.19, t });
  const halo = ctx.createRadialGradient(tr.x, tr.y, 26, tr.x, tr.y, 250);
  halo.addColorStop(0, 'rgba(255, 214, 150, 0.20)');
  halo.addColorStop(0.55, 'rgba(255, 200, 130, 0.08)');
  halo.addColorStop(1, 'rgba(255, 200, 130, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(tr.x, tr.y, 250, 0, TAU);
  ctx.fill();
  drawFlyingBoatChase(ctx, tr.x, tr.y, tr.scale, (flight.bank ?? -18) - camera.bankLag * 0.2, {
    t,
    damage: model.airframe?.damage ?? {},
    pitch: flight.pitch ?? 1.2,
    yaw: flight.bank ?? -18,
  });
  drawSpray(ctx, tr.x - 74, tr.y + 88, t, 1.0, 'rgba(235, 248, 244, 0.45)');
  drawSpray(ctx, tr.x + 80, tr.y + 86, t + 1.7, 0.9, 'rgba(235, 248, 244, 0.4)');

  // foreground rain over the aircraft
  drawRain(ctx, rect, { rain: 0.55, gustKt }, t + 2.2, { count: 50, seed: 17 });

  // lightning flash wash
  const flash = clamp(Math.pow(Math.max(0, Math.sin(wallT * 2.1 + 9) * Math.sin(wallT * 6.7 + 15)), 3) * (front.lightning ?? 0.68) * 2, 0, 1);
  drawLightningFlash(ctx, rect, flash * 0.32);

  // contrast washes so the title and bottom dashboard read over the painting
  const topWash = ctx.createRadialGradient(0, 0, 60, 0, 0, 680);
  topWash.addColorStop(0, 'rgba(4, 12, 20, 0.80)');
  topWash.addColorStop(0.5, 'rgba(4, 12, 20, 0.30)');
  topWash.addColorStop(1, 'rgba(4, 12, 20, 0)');
  ctx.fillStyle = topWash;
  ctx.fillRect(0, 0, 680, 260);
  const bottomWash = ctx.createLinearGradient(0, 392, 0, 640);
  bottomWash.addColorStop(0, 'rgba(4, 12, 20, 0)');
  bottomWash.addColorStop(0.55, 'rgba(4, 12, 20, 0.26)');
  bottomWash.addColorStop(1, 'rgba(4, 12, 20, 0.55)');
  ctx.fillStyle = bottomWash;
  ctx.fillRect(0, 392, W, 248);
  const vignette = ctx.createRadialGradient(512, 318, 340, 512, 320, 780);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  // bottom dashboard: brass rail, priced plaque, lit instruments
  drawBrassRail(ctx, 24, 428, 976);
  drawPlaque(ctx, 28, 436, 590, 182, model.decision);
  drawInstrumentCluster(ctx, 632, 436, 364, 182, model);

  // top chrome: title, counts strip, small HUD
  drawTitleBlock(ctx);
  drawSmallHud(ctx, model);
}
