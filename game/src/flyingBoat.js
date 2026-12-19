// Hai Au 07, the cream-and-red twin-engine rescue flying boat. Drawn from vectors
// in two views: chase (banked, props blurred, damage smoke) and parked on the ramp.

import { PALETTE, FONTS } from './config.js';
import { TAU, fillRoundRect, strokeRoundRect, text, rad } from './drawing.js';

function poly(ctx, pts, fill, stroke = null, lw = 1.2) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawPropDisc(ctx, x, y, r, t, side = 1, fast = true) {
  ctx.save();
  ctx.translate(x, y);
  // blurred disc
  const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  g.addColorStop(0, 'rgba(255, 244, 214, 0.05)');
  g.addColorStop(0.55, 'rgba(255, 244, 214, 0.14)');
  g.addColorStop(0.9, 'rgba(255, 210, 130, 0.24)');
  g.addColorStop(1, 'rgba(255, 178, 62, 0.06)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 226, 170, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  // spinning blade arcs
  const spin = fast ? t * 26 * side : 0.6;
  ctx.strokeStyle = 'rgba(20, 30, 40, 0.42)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const a = spin + (i / 3) * TAU;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, a, a + 0.55);
    ctx.stroke();
  }
  // amber blade tips
  ctx.fillStyle = 'rgba(255, 178, 62, 0.75)';
  for (let i = 0; i < 3; i += 1) {
    const a = spin + (i / 3) * TAU + 0.5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, 2.2, 0, TAU);
    ctx.fill();
  }
  // hub
  ctx.fillStyle = '#4c5c66';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#d9c7a0';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawChaseSilhouette(ctx, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-155, -4);
  ctx.quadraticCurveTo(-150, -28, -80, -32);
  ctx.lineTo(0, -34);
  ctx.lineTo(80, -32);
  ctx.quadraticCurveTo(150, -28, 155, -4);
  ctx.lineTo(150, 18);
  ctx.lineTo(0, 16);
  ctx.lineTo(-150, 18);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -98);
  ctx.quadraticCurveTo(22, -75, 24, -30);
  ctx.lineTo(24, 40);
  ctx.lineTo(12, 102);
  ctx.lineTo(-12, 102);
  ctx.lineTo(-24, 40);
  ctx.lineTo(-24, -30);
  ctx.quadraticCurveTo(-22, -75, 0, -98);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-70, 68);
  ctx.lineTo(70, 68);
  ctx.lineTo(64, 86);
  ctx.lineTo(-64, 86);
  ctx.closePath();
  ctx.fill();
}

export function drawFlyingBoatChase(ctx, cx, cy, scale = 1, bankDeg = 0, opts = {}) {
  const t = opts.t ?? 0;
  const damage = opts.damage ?? {};
  const rightEngine = damage.rightEngine ?? 100;
  const leftEngine = damage.leftEngine ?? 100;
  const pitch = opts.pitch ?? 0;
  ctx.save();
  ctx.translate(cx, cy);
  // A slight perspective skew gives the chase view depth.
  ctx.rotate(rad(bankDeg));
  ctx.transform(1, 0, -0.06 + (opts.yaw ?? 0) * 0.002, 1 + pitch * 0.002, 0, 0);
  ctx.scale(scale, scale);

  // shadow / dark halo
  ctx.save();
  ctx.translate(10, 14);
  drawChaseSilhouette(ctx, 'rgba(2, 10, 16, 0.30)');
  ctx.restore();

  // tailplane
  poly(ctx, [[-72, 68], [72, 68], [64, 84], [-64, 84]], PALETTE.cream, PALETTE.ink, 1.4);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(-72, 68, 14, 16);
  ctx.fillRect(58, 68, 14, 16);
  // elevator seam
  ctx.strokeStyle = 'rgba(26, 36, 48, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-58, 78);
  ctx.lineTo(58, 78);
  ctx.stroke();

  // vertical fin
  poly(ctx, [[0, 54], [-11, 108], [11, 108]], PALETTE.red, PALETTE.ink, 1.4);
  poly(ctx, [[0, 62], [-6, 98], [6, 98]], PALETTE.cream, null);
  text(ctx, '07', 0, 92, { size: 13, family: FONTS.display, color: PALETTE.red, align: 'center' });

  // wingtip floats (under the wing)
  for (const side of [-1, 1]) {
    const x = side * 144;
    ctx.strokeStyle = '#4a5a62';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - side * 6, 10);
    ctx.lineTo(x, 20);
    ctx.moveTo(x + side * 4, 10);
    ctx.lineTo(x, 20);
    ctx.stroke();
    fillRoundRect(ctx, x - 9, 18, 18, 44, 8, PALETTE.cream);
    strokeRoundRect(ctx, x - 9, 18, 18, 44, 8, PALETTE.ink, 1.2);
    fillRoundRect(ctx, x - 9, 48, 18, 14, 6, PALETTE.red);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x - 5, 22, 3, 22);
  }

  // fuselage
  const fus = ctx.createLinearGradient(-24, 0, 24, 0);
  fus.addColorStop(0, '#d9c8a4');
  fus.addColorStop(0.22, PALETTE.cream);
  fus.addColorStop(0.55, '#fff6df');
  fus.addColorStop(0.82, PALETTE.cream);
  fus.addColorStop(1, '#c9b58e');
  ctx.beginPath();
  ctx.moveTo(0, -100);
  ctx.quadraticCurveTo(22, -78, 24, -38);
  ctx.lineTo(25, 42);
  ctx.quadraticCurveTo(22, 82, 11, 104);
  ctx.lineTo(-11, 104);
  ctx.quadraticCurveTo(-22, 82, -25, 42);
  ctx.lineTo(-24, -38);
  ctx.quadraticCurveTo(-22, -78, 0, -100);
  ctx.closePath();
  ctx.fillStyle = fus;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // teal hull keel stripe
  ctx.strokeStyle = PALETTE.tealMid;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.lineTo(0, 100);
  ctx.stroke();
  // red cheat lines
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-19, -50);
  ctx.lineTo(-20, 92);
  ctx.moveTo(19, -50);
  ctx.lineTo(20, 92);
  ctx.stroke();
  // nose cap
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.ellipse(0, -94, 9, 7, 0, 0, TAU);
  ctx.fill();

  // cockpit canopy
  const glass = ctx.createLinearGradient(-14, -78, 14, -42);
  glass.addColorStop(0, '#2a7a86');
  glass.addColorStop(0.5, '#123b4a');
  glass.addColorStop(1, '#0b2430');
  fillRoundRect(ctx, -14, -78, 28, 36, 10, glass);
  strokeRoundRect(ctx, -14, -78, 28, 36, 10, PALETTE.ink, 1.2);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-8, -72);
  ctx.lineTo(-8, -50);
  ctx.moveTo(0, -76);
  ctx.lineTo(0, -46);
  ctx.stroke();
  // canopy frame highlight
  ctx.strokeStyle = 'rgba(255, 240, 205, 0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-11, -76);
  ctx.quadraticCurveTo(0, -82, 11, -76);
  ctx.stroke();

  // registration on rear fuselage
  text(ctx, 'HAI AU 07', 0, 64, { size: 7.5, family: FONTS.ui, weight: 800, color: PALETTE.ink, align: 'center' });

  // wings
  const wingGrad = ctx.createLinearGradient(0, -34, 0, 18);
  wingGrad.addColorStop(0, '#fff7e2');
  wingGrad.addColorStop(0.5, PALETTE.cream);
  wingGrad.addColorStop(1, '#d3bf96');
  ctx.beginPath();
  ctx.moveTo(-158, -2);
  ctx.quadraticCurveTo(-154, -30, -82, -34);
  ctx.lineTo(0, -36);
  ctx.lineTo(82, -34);
  ctx.quadraticCurveTo(154, -30, 158, -2);
  ctx.lineTo(152, 20);
  ctx.lineTo(80, 15);
  ctx.lineTo(0, 18);
  ctx.lineTo(-80, 15);
  ctx.lineTo(-152, 20);
  ctx.closePath();
  ctx.fillStyle = wingGrad;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.7;
  ctx.stroke();
  // red wingtips
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-158, -2);
  ctx.quadraticCurveTo(-154, -30, -82, -34);
  ctx.lineTo(0, -36);
  ctx.lineTo(82, -34);
  ctx.quadraticCurveTo(154, -30, 158, -2);
  ctx.lineTo(152, 20);
  ctx.lineTo(80, 15);
  ctx.lineTo(0, 18);
  ctx.lineTo(-80, 15);
  ctx.lineTo(-152, 20);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(-162, -36, 26, 60);
  ctx.fillRect(136, -36, 26, 60);
  // wing panel lines
  ctx.strokeStyle = 'rgba(26, 36, 48, 0.32)';
  ctx.lineWidth = 1;
  for (const x of [-100, -62, -30, 30, 62, 100]) {
    ctx.beginPath();
    ctx.moveTo(x, -36);
    ctx.lineTo(x, 20);
    ctx.stroke();
  }
  // ailerons (deflect with bank)
  const aileronDeflect = Math.max(-1, Math.min(1, bankDeg / 30)) * 4;
  ctx.strokeStyle = 'rgba(26, 36, 48, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-132, 18);
  ctx.lineTo(-84, 15 + aileronDeflect);
  ctx.moveTo(84, 15 - aileronDeflect);
  ctx.lineTo(132, 18);
  ctx.stroke();
  ctx.restore();

  // wing roundels and markings
  for (const side of [-1, 1]) {
    const rx = side * 56;
    ctx.fillStyle = PALETTE.tealMid;
    ctx.beginPath();
    ctx.arc(rx, -8, 9, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(rx, -8, 3.2, 0, TAU);
    ctx.fill();
  }
  text(ctx, 'HAI AU 07', 98, -4, { size: 8.5, family: FONTS.ui, weight: 800, color: PALETTE.ink, align: 'center' });
  text(ctx, '07', -102, -3, { size: 12, family: FONTS.display, color: PALETTE.ink, align: 'center' });

  // engine nacelles and props
  for (const side of [-1, 1]) {
    const x = side * 82;
    const enginePct = side < 0 ? leftEngine : rightEngine;
    const nac = ctx.createLinearGradient(x - 14, 0, x + 14, 0);
    nac.addColorStop(0, '#cdb88f');
    nac.addColorStop(0.5, '#fff6df');
    nac.addColorStop(1, '#c2aa80');
    fillRoundRect(ctx, x - 14, -48, 28, 66, 8, nac);
    strokeRoundRect(ctx, x - 14, -48, 28, 66, 8, PALETTE.ink, 1.5);
    // red nose ring
    fillRoundRect(ctx, x - 14, -48, 28, 10, 5, PALETTE.red);
    // teal band
    ctx.fillStyle = PALETTE.tealMid;
    ctx.fillRect(x - 14, 2, 28, 5);
    // exhaust stubs
    ctx.fillStyle = '#3a454c';
    ctx.fillRect(x - 10, 14, 6, 5);
    ctx.fillRect(x + 4, 14, 6, 5);
    // cowl flap line
    ctx.strokeStyle = 'rgba(26,36,48,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 10, 9);
    ctx.lineTo(x + 10, 9);
    ctx.stroke();
    // prop
    drawPropDisc(ctx, x, -51, 25, t, side, true);
    // damage smoke
    if (enginePct < 90) {
      const n = Math.round((100 - enginePct) / 8);
      for (let i = 0; i < n; i += 1) {
        const p = ((t * 0.7 + i * 0.22) % 1);
        ctx.fillStyle = `rgba(30, 38, 44, ${0.34 * (1 - p)})`;
        ctx.beginPath();
        ctx.arc(x + 8 + Math.sin(t * 2 + i) * 5 + p * 10, 18 + p * 62, 6 + p * 14, 0, TAU);
        ctx.fill();
      }
    }
  }

  // antenna wire and fluttering pennant
  ctx.strokeStyle = 'rgba(26, 36, 48, 0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -46);
  ctx.lineTo(0, 58);
  ctx.stroke();
  const flutter = Math.sin(t * 9) * 4;
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.moveTo(0, 58);
  ctx.lineTo(18 + flutter, 62);
  ctx.lineTo(0, 68);
  ctx.closePath();
  ctx.fill();

  // soft highlight along the fuselage
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -34);
  ctx.lineTo(-10, 42);
  ctx.stroke();

  ctx.restore();
}

/** Parked three-quarter view for the dusk ramp turnaround screen. */
export function drawFlyingBoatParked(ctx, cx, cy, scale = 1, opts = {}) {
  const t = opts.t ?? 0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // shadow on wet ramp
  ctx.fillStyle = 'rgba(2, 8, 14, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 46, 190, 26, 0, 0, TAU);
  ctx.fill();

  // beaching cradle
  ctx.strokeStyle = '#3c2a1e';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-92, 38);
  ctx.lineTo(-70, 62);
  ctx.moveTo(-50, 42);
  ctx.lineTo(-28, 66);
  ctx.moveTo(92, 38);
  ctx.lineTo(70, 62);
  ctx.moveTo(50, 42);
  ctx.lineTo(28, 66);
  ctx.stroke();
  ctx.strokeStyle = '#6b4a32';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-110, 62);
  ctx.lineTo(110, 62);
  ctx.stroke();

  // far wing
  poly(ctx, [[-20, -34], [150, -58], [168, -40], [22, -14]], '#d8c59d', PALETTE.ink, 1.4);
  // far engine
  fillRoundRect(ctx, 58, -58, 44, 22, 8, '#d8c59d');
  strokeRoundRect(ctx, 58, -58, 44, 22, 8, PALETTE.ink, 1.2);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(96, -58, 8, 22);

  // tail fin
  poly(ctx, [[-136, -34], [-180, -112], [-148, -116], [-108, -42]], PALETTE.red, PALETTE.ink, 1.6);
  poly(ctx, [[-150, -58], [-174, -104], [-154, -106], [-134, -62]], PALETTE.cream, null);
  text(ctx, '07', -154, -78, { size: 22, family: FONTS.display, color: PALETTE.red, align: 'center' });
  // tailplane
  poly(ctx, [[-150, -40], [-90, -50], [-84, -34], [-140, -24]], PALETTE.cream, PALETTE.ink, 1.3);

  // hull
  const hull = ctx.createLinearGradient(0, -50, 0, 50);
  hull.addColorStop(0, '#fff6df');
  hull.addColorStop(0.45, PALETTE.cream);
  hull.addColorStop(0.78, '#d6c199');
  hull.addColorStop(1, '#8f7a55');
  ctx.beginPath();
  ctx.moveTo(-170, -20);
  ctx.quadraticCurveTo(-154, -46, -100, -48);
  ctx.lineTo(80, -48);
  ctx.quadraticCurveTo(160, -46, 192, -16);
  ctx.quadraticCurveTo(176, 22, 120, 34);
  ctx.lineTo(-70, 38);
  ctx.quadraticCurveTo(-140, 34, -170, -20);
  ctx.closePath();
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  // hull chine / red stripe
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-154, 2);
  ctx.quadraticCurveTo(-40, 14, 150, 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.tealMid;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-140, 26);
  ctx.quadraticCurveTo(-20, 34, 110, 28);
  ctx.stroke();
  // planing step
  ctx.strokeStyle = 'rgba(26,36,48,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(28, 34);
  ctx.lineTo(36, 16);
  ctx.stroke();

  // cockpit windows
  const glass = ctx.createLinearGradient(110, -44, 160, -16);
  glass.addColorStop(0, '#2a7a86');
  glass.addColorStop(1, '#0d2c38');
  ctx.beginPath();
  ctx.moveTo(112, -42);
  ctx.lineTo(152, -38);
  ctx.quadraticCurveTo(172, -30, 180, -18);
  ctx.lineTo(146, -16);
  ctx.closePath();
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(134, -40);
  ctx.lineTo(130, -17);
  ctx.stroke();
  // nose red cap
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.ellipse(184, -18, 9, 12, 0.2, 0, TAU);
  ctx.fill();

  // registration
  text(ctx, 'HAI AU 07', -72, -6, { size: 18, family: FONTS.ui, weight: 800, color: PALETTE.ink, align: 'center' });
  text(ctx, 'RESCUE', 62, -8, { size: 10, family: FONTS.ui, weight: 800, color: PALETTE.red, align: 'center' });

  // near wing
  poly(ctx, [[-34, -16], [130, -42], [176, -4], [26, 14]], PALETTE.cream, PALETTE.ink, 1.6);
  poly(ctx, [[130, -42], [176, -4], [160, 2], [120, -34]], PALETTE.red, null);
  // wing roundel
  ctx.fillStyle = PALETTE.tealMid;
  ctx.beginPath();
  ctx.arc(60, -14, 12, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(60, -14, 4.5, 0, TAU);
  ctx.fill();

  // near engine
  fillRoundRect(ctx, 16, -50, 62, 30, 10, '#f7edd4');
  strokeRoundRect(ctx, 16, -50, 62, 30, 10, PALETTE.ink, 1.5);
  fillRoundRect(ctx, 66, -50, 12, 30, 5, PALETTE.red);
  ctx.fillStyle = PALETTE.tealMid;
  ctx.fillRect(30, -26, 34, 5);
  // static prop
  ctx.save();
  ctx.translate(82, -36);
  ctx.rotate(0.35 + Math.sin(t * 0.8) * 0.03);
  ctx.fillStyle = '#2b343b';
  ctx.fillRect(-3, -34, 6, 68);
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(-3, -34, 6, 7);
  ctx.restore();

  // wingtip float near
  ctx.strokeStyle = '#4a5a62';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(150, 0);
  ctx.lineTo(158, 28);
  ctx.stroke();
  fillRoundRect(ctx, 142, 26, 34, 16, 8, PALETTE.cream);
  strokeRoundRect(ctx, 142, 26, 34, 16, 8, PALETTE.ink, 1.3);
  fillRoundRect(ctx, 166, 26, 10, 16, 5, PALETTE.red);

  // wet reflection
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.scale(1, -0.35);
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.ellipse(0, -80, 140, 24, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}
