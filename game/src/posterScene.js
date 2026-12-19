// The chase-view centre scene: sunset, storm wall left, gust-cell shafts ahead,
// karst, sea, lit lane, target ring, rain, and the banked flying boat.

import { PALETTE, FONTS } from './config.js';
import { TAU, rad, clamp, text, fillRoundRect, strokeRoundRect } from './drawing.js';
import { drawSky, drawStormWall, drawKarst, drawJunks, drawLighthouse, drawPier, drawFlares } from './karstWorld.js';
import { drawSea, drawLane } from './seaRenderer.js';
import { drawRain, drawGustShaft, drawSpray, drawLightningFlash, rainSlantDeg } from './rainAndSpray.js';
import { drawFlyingBoatChase } from './flyingBoat.js';
import { chaseCameraState, planeScreenTransform } from './chaseCamera.js';
import { drawCalloutCard, drawVerdictBadge, drawMoment } from './panels.js';
import { seededNoise } from './seededRandom.js';
import { drawIcon } from './drawing.js';

function drawTargetRing(ctx, x, y, rx, ry, t, opts = {}) {
  const { label = '11/12', color = PALETTE.amber, alpha = 1 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  // glow
  const g = ctx.createRadialGradient(x, y, 2, x, y, rx * 1.8);
  g.addColorStop(0, 'rgba(255, 190, 90, 0.28)');
  g.addColorStop(0.6, 'rgba(255, 150, 60, 0.12)');
  g.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rx * 1.8, 0, TAU);
  ctx.fill();
  // outer ring
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.stroke();
  // inner ring
  ctx.lineWidth = 1.4;
  ctx.shadowBlur = 4;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.72, ry * 0.72, 0, 0, TAU);
  ctx.stroke();
  // gate ticks
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  for (const a of [-Math.PI / 2, 0, Math.PI / 2, Math.PI]) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(x + c * rx * 1.08, y + s * ry * 1.08);
    ctx.lineTo(x + c * rx * 1.28, y + s * ry * 1.28);
    ctx.stroke();
  }
  // label
  if (label) {
    fillRoundRect(ctx, x - 22, y - ry - 20, 44, 14, 3, 'rgba(7, 19, 31, 0.86)');
    text(ctx, label, x, y - ry - 9.5, { size: 8.5, family: FONTS.mono, weight: 700, color: PALETTE.amber, align: 'center' });
  }
  ctx.restore();
}

export function drawChaseScene(ctx, rect, model, t) {
  const { x, y, w, h } = rect;
  const horizonY = y + h * 0.58;
  const flight = model.flight ?? { heading: model.heading ?? 277, bank: model.bank ?? -18, speed: model.ias ?? 93, alt: model.alt ?? 311, s: 2.3, lat: 0, pitch: 1.2, shake: 0.1, gustKt: 32 };
  const front = model.front ?? {};
  const gustKt = front.gustNow ?? 32;
  const wallNm = front.wallNm ?? 2.8;
  const cells = model.cellsAhead ?? [];
  const camera = chaseCameraState(flight, t);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // sky and storm wall
  drawSky(ctx, rect, model.sea ?? {}, t, { horizonY, sunX: x + w * 0.54, sunY: horizonY - 26 });
  drawStormWall(ctx, rect, model.sea ?? {}, t, {
    horizonY,
    wallFrac: 0.34,
    wallNm,
    gustKt,
    lightning: front.lightning ?? 0.68,
    seed: 9,
    showLabel: true,
  });

  // sea with sun glint
  const sprayPoints = cells
    .filter((c) => c.ds > 0.02 && c.ds < 0.8)
    .map((c) => ({
      x: x + w * (0.54 + (c.lat - (flight.lat ?? 0)) * 2.0 + c.ds * 0.12),
      y: horizonY + 24 + c.ds * 38,
      intensity: 1.1,
    }));
  drawSea(ctx, rect, model.sea ?? {}, t, { horizonY, sunX: x + w * 0.54, sprayPoints });

  // lit sea lane 27 ahead
  drawLane(ctx, rect, model.sea ?? {}, t, {
    horizonY,
    laneX: x + w * 0.76,
    laneTopY: horizonY + 1,
    laneBottomY: Math.min(y + h - 8, horizonY + 108),
    topW: 9,
    bottomW: 78,
    label: model.runway ?? '27',
    papi: [0, 0, 1, 1],
    lightsOn: true,
    flarePath: true,
  });

  // karst, junks, lighthouse, pier, flares
  drawKarst(ctx, rect, model.sea ?? {}, t, { horizonY, parallax: Math.sin(rad(flight.heading - (model.sortie?.courseHeading ?? 277))) * 18, seed: 5 });
  drawJunks(ctx, rect, model.sea ?? {}, t, { horizonY });
  drawLighthouse(ctx, rect, model.sea ?? {}, t, { horizonY, x: x + w * 0.87, baseY: horizonY - 40 });
  drawPier(ctx, rect, model.sea ?? {}, t, { horizonY, x: x + w * 0.73, y: horizonY + 48, count: 2 });
  drawFlares(ctx, rect, model.sea ?? {}, t, { horizonY });

  // gust-cell shafts ahead
  const slant = rainSlantDeg(gustKt);
  for (const cell of cells) {
    if (cell.ds < -0.02 || cell.ds > 0.8) continue;
    const sx = x + w * (0.54 + (cell.lat - (flight.lat ?? 0)) * 2.0 + cell.ds * 0.12);
    const topY = horizonY - 152 + cell.ds * 48;
    const baseY = horizonY + 24 + cell.ds * 38;
    const width = 58 + (0.35 - Math.min(0.35, cell.ds)) * 90;
    drawGustShaft(ctx, {
      x: sx,
      topY,
      baseY,
      width,
      slant,
      t,
      rain: cell.rain ?? 0.9,
      alpha: 0.72,
      label: cell.ds > 0.04 ? `GUST CELL +${Math.round(cell.strengthKt ?? 38)} KT` : null,
      seed: 3 + (cell.id?.length ?? 1),
    });
  }

  // target rings ahead
  const nextRing = model.nextRing;
  if (nextRing) {
    const ds = Math.max(0.02, nextRing.s - (flight.s ?? 0));
    const rx = clamp(42 - ds * 50, 18, 44);
    const ry = rx * 1.15;
    const ringX = x + w * (0.705 + ((nextRing.lat ?? 0) - (flight.lat ?? 0)) * 1.5);
    const ringY = horizonY - 10 + ds * 34;
    drawTargetRing(ctx, ringX, ringY, rx, ry, t, { label: `${nextRing.index ?? 11}/${model.ringTotal ?? 12}` });
    // faint previous ring
    drawTargetRing(ctx, ringX - 62, ringY - 6, rx * 0.55, ry * 0.55, t, { label: '', alpha: 0.35 });
  }

  // rain behind the aircraft
  drawRain(ctx, rect, { rain: front.rain ?? 0.94, gustKt }, t, { count: 170, seed: 7 });

  // aircraft
  const tr = planeScreenTransform(flight, camera, rect, { xFrac: 0.43, yFrac: 0.53, scale: 0.98, t });
  // soft warm rim behind the aircraft
  const halo = ctx.createRadialGradient(tr.x, tr.y, 20, tr.x, tr.y, 190);
  halo.addColorStop(0, 'rgba(255, 210, 140, 0.16)');
  halo.addColorStop(1, 'rgba(255, 210, 140, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(tr.x, tr.y, 190, 0, TAU);
  ctx.fill();
  drawFlyingBoatChase(ctx, tr.x, tr.y, tr.scale, (flight.bank ?? -18) - camera.bankLag * 0.2, {
    t,
    damage: model.airframe?.damage ?? {},
    pitch: flight.pitch ?? 1.2,
    yaw: flight.bank ?? -18,
  });
  // prop wash / spray mist below the aircraft
  drawSpray(ctx, tr.x - 60, tr.y + 74, t, 0.9, 'rgba(235, 248, 244, 0.45)');
  drawSpray(ctx, tr.x + 66, tr.y + 72, t + 1.7, 0.8, 'rgba(235, 248, 244, 0.4)');

  // foreground rain streaks over the aircraft
  drawRain(ctx, rect, { rain: 0.55, gustKt }, t + 2.2, { count: 46, seed: 17 });

  // lightning flash wash
  const flash = clamp(Math.pow(Math.max(0, Math.sin(t * 2.1 + 9) * Math.sin(t * 6.7 + 15)), 3) * (front.lightning ?? 0.68) * 2, 0, 1);
  drawLightningFlash(ctx, rect, flash * 0.55);

  // callout cards
  const runway = model.runway ?? '27';
  const call = model.callouts ?? {};
  if (call.runway) {
    drawCalloutCard(ctx, x + 10, y + 8, 174, call.runway.title ?? `RUNWAY ${runway}`, call.runway.lines ?? [], {
      accent: PALETTE.amber,
      icon: null,
      h: 58,
    });
  }
  if (call.ring) {
    drawCalloutCard(ctx, x + w - 162, y + 8, 152, call.ring.title ?? 'TARGET RING 11/12', call.ring.lines ?? [], {
      accent: PALETTE.green,
      check: true,
      h: 58,
    });
  }

  // floating verdicts
  if (model.verdicts?.cleanTurn) {
    drawVerdictBadge(ctx, x + 14, y + 98, model.verdicts.cleanTurn.title, model.verdicts.cleanTurn.detail, { variant: 'cream', w: 136 });
  }
  if (model.verdicts?.onSpeed) {
    drawVerdictBadge(ctx, x + w - 150, y + 98, model.verdicts.onSpeed.title, model.verdicts.onSpeed.detail, { variant: 'amber', w: 132 });
  }

  // giant ladder moment low centre
  drawMoment(ctx, x + w * 0.5, y + h - 48, model.moment, { size: 46, maxWidth: 390 });

  // scene frame
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5, 'rgba(6, 17, 28, 0.85)', 2);
  ctx.restore();
}

export { drawTargetRing };
