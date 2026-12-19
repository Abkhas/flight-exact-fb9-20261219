// Cockpit-view scene: windscreen frame, rain on glass, karst to the right, sea lane
// 24 with PAPI glideslope lights, target ring, downdraught column and low cloud.

import { PALETTE, FONTS } from './config.js';
import { TAU, rad, clamp, text, fillRoundRect, strokeRoundRect, drawIcon } from './drawing.js';
import { drawSky, drawStormWall, drawKarst, drawJunks, drawLighthouse } from './karstWorld.js';
import { drawSea, drawLane } from './seaRenderer.js';
import { drawRain, drawRainOnGlass, drawGustShaft, rainSlantDeg } from './rainAndSpray.js';
import { drawTargetRing } from './posterScene.js';

export function drawCockpitScene(ctx, rect, model, t) {
  const { x, y, w, h } = rect;
  const horizonY = y + h * 0.52;
  const front = model.front ?? {};
  const gustKt = front.gustNow ?? 17;
  const flight = model.flight ?? { heading: 242, bank: 0, pitch: -5.2, alt: 141, ias: 74 };

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // outside world
  drawSky(ctx, rect, model.sea ?? {}, t, { horizonY, sunX: x + w * 0.34, sunY: horizonY - 34 });
  drawStormWall(ctx, rect, model.sea ?? {}, t, {
    horizonY,
    wallFrac: 0.2,
    wallNm: front.wallNm ?? 7.6,
    gustKt,
    lightning: front.lightning ?? 0.18,
    seed: 14,
    showLabel: false,
  });
  drawSea(ctx, rect, model.sea ?? {}, t, { horizonY, sunX: x + w * 0.34 });

  // sea lane 24 straight ahead, PAPI 2 red / 2 white on glideslope
  drawLane(ctx, rect, model.sea ?? {}, t, {
    horizonY,
    laneX: x + w * 0.5,
    laneTopY: horizonY - 2,
    laneBottomY: horizonY + 146,
    topW: 12,
    bottomW: 196,
    label: model.runway ?? '24',
    papi: [0, 0, 1, 1],
    lightsOn: true,
    flarePath: true,
  });

  // karst right and distant junks / lighthouse
  drawKarst(ctx, rect, model.sea ?? {}, t, { horizonY, parallax: 14 + Math.sin(rad(flight.heading - (model.sortie?.courseHeading ?? 242))) * 12, seed: 8 });
  drawJunks(ctx, rect, model.sea ?? {}, t, {
    horizonY,
    boats: [
      { x: 0.36, y: 0.16, s: 0.65, sail: '#d9a441' },
      { x: 0.74, y: 0.22, s: 0.8, sail: '#b23a2a' },
    ],
  });
  drawLighthouse(ctx, rect, model.sea ?? {}, t, { horizonY, x: x + w * 0.86, baseY: horizonY - 38 });

  // downdraught column ahead-left of the lane
  const dd = model.cockpit?.downdraught;
  if (dd?.active) {
    drawGustShaft(ctx, {
      x: x + w * 0.36,
      topY: y + 64,
      baseY: horizonY + 36,
      width: 92,
      slant: rainSlantDeg(gustKt),
      t,
      rain: 0.85,
      alpha: 0.62,
      label: null,
      seed: 5,
    });
  }

  // target ring around the lane threshold
  drawTargetRing(ctx, x + w * 0.5, horizonY + 24, 46, 56, t, { label: model.runway ?? '24', color: PALETTE.amber, alpha: 0.95 });

  // outside rain
  drawRain(ctx, rect, { rain: front.rain ?? 0.5, gustKt }, t, { count: 110, seed: 13 });

  // rain beads on the windscreen
  drawRainOnGlass(ctx, { x: x + 16, y: y + 12, w: w - 32, h: h - 34 }, t, 0.75);

  // cockpit windscreen frame
  // top eyebrow
  const topG = ctx.createLinearGradient(0, y, 0, y + 20);
  topG.addColorStop(0, '#1a2a34');
  topG.addColorStop(1, '#0a141c');
  ctx.fillStyle = topG;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - 26, y + 14);
  ctx.lineTo(x + 26, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(227,189,122,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 26, y + 14);
  ctx.lineTo(x + w - 26, y + 14);
  ctx.stroke();

  // left and right A-pillars
  for (const side of [-1, 1]) {
    const bx = side < 0 ? x : x + w;
    const inner = side < 0 ? x + 30 : x + w - 30;
    const g = ctx.createLinearGradient(bx, 0, inner, 0);
    g.addColorStop(0, '#1b2b35');
    g.addColorStop(0.5, '#0c1720');
    g.addColorStop(1, '#22343f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.lineTo(inner, y + 14);
    ctx.lineTo(inner - side * 10, y + h - 18);
    ctx.lineTo(bx, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(227,189,122,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(inner, y + 14);
    ctx.lineTo(inner - side * 10, y + h - 18);
    ctx.stroke();
    // rivets
    ctx.fillStyle = 'rgba(227,189,122,0.5)';
    for (let i = 0; i < 7; i += 1) {
      const ry = y + 26 + i * ((h - 60) / 6);
      const rx = bx + side * -14 + (inner - bx) * 0.35;
      ctx.beginPath();
      ctx.arc(rx, ry, 1.3, 0, TAU);
      ctx.fill();
    }
  }

  // glare shield / dashboard lip
  const bottomG = ctx.createLinearGradient(0, y + h - 30, 0, y + h);
  bottomG.addColorStop(0, '#22343f');
  bottomG.addColorStop(0.25, '#0c1720');
  bottomG.addColorStop(1, '#050b10');
  ctx.fillStyle = bottomG;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + 10, y + h - 24);
  ctx.quadraticCurveTo(x + w * 0.5, y + h - 34, x + w - 10, y + h - 24);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(227,189,122,0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + h - 24);
  ctx.quadraticCurveTo(x + w * 0.5, y + h - 34, x + w - 10, y + h - 24);
  ctx.stroke();

  // wiper arm and blade
  ctx.strokeStyle = '#1b262e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.42, y + h - 22);
  ctx.lineTo(x + w * 0.56, y + 42);
  ctx.stroke();
  ctx.strokeStyle = '#33444e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.56, y + 42);
  ctx.lineTo(x + w * 0.67, y + 26);
  ctx.stroke();
  ctx.strokeStyle = '#0b141b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.54, y + 40);
  ctx.lineTo(x + w * 0.68, y + 24);
  ctx.stroke();

  // small wet compass on the glare shield
  const cx = x + w * 0.5;
  const cy = y + h - 15;
  ctx.fillStyle = '#0a141c';
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '242', cx, cy + 3, { size: 7, family: FONTS.mono, weight: 700, color: PALETTE.amber, align: 'center' });

  // frame edge
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5, 'rgba(4, 12, 18, 0.95)', 2);
  ctx.restore();
}

export function drawCockpitOverlays(ctx, rect, model, t) {
  const { x, y, w, h } = rect;
  const c = model.cockpit ?? {};
  // final approach banner
  if (c.finalApproach) {
    const fa = c.finalApproach;
    const bw = 336;
    const bx = x + w / 2 - bw / 2;
    fillRoundRect(ctx, bx, y + 14, bw, 46, 5, 'rgba(7, 19, 31, 0.86)');
    strokeRoundRect(ctx, bx + 0.5, y + 14.5, bw - 1, 45, 5, 'rgba(255,178,62,0.55)', 1);
    text(ctx, fa.title ?? 'FINAL APPROACH', x + w / 2, y + 34, {
      size: 23,
      family: FONTS.display,
      color: PALETTE.amber,
      align: 'center',
      shadow: 'rgba(0,0,0,0.5)',
    });
    text(ctx, fa.detail ?? '', x + w / 2, y + 50, {
      size: 9.5,
      family: FONTS.ui,
      weight: 800,
      color: PALETTE.cream,
      align: 'center',
      maxWidth: bw - 16,
    });
  }
  // downdraught callout
  if (c.downdraught?.active) {
    const dd = c.downdraught;
    const dw = 168;
    const dx = x + 38;
    const dy = y + h * 0.46;
    fillRoundRect(ctx, dx, dy, dw, 32, 4, 'rgba(143, 36, 28, 0.92)');
    strokeRoundRect(ctx, dx + 0.5, dy + 0.5, dw - 1, 31, 4, 'rgba(255, 120, 90, 0.8)', 1);
    drawIcon(ctx, 'arrowDown', dx + 17, dy + 16, 14, PALETTE.cream);
    text(ctx, dd.text ?? `DOWNDRAUGHT ${dd.fpm ?? -276} FPM`, dx + 30, dy + 20, {
      size: 10.5,
      family: FONTS.ui,
      weight: 800,
      color: PALETTE.cream,
      maxWidth: dw - 36,
    });
  }
}
