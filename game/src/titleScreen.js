// Title / hangar screen: the poster backdrop, the title formula, the counts and
// the start / continue prompt.

import { PALETTE, FONTS } from './config.js';
import { text, fillRoundRect, strokeRoundRect, drawPill, drawKeyCap, drawIcon, TAU } from './drawing.js';
import { drawSky, drawStormWall, drawKarst, drawJunks, drawLighthouse } from './karstWorld.js';
import { drawSea, drawLane } from './seaRenderer.js';
import { drawRain } from './rainAndSpray.js';
import { drawFlyingBoatChase } from './flyingBoat.js';
import { COUNTS, TITLE_COUNTS } from './counts.js';

export function drawTitleScreen(ctx, model, t = 0) {
  const rect = { x: 0, y: 0, w: 1024, h: 640 };
  const horizonY = 372;
  // backdrop
  drawSky(ctx, rect, { rain: 0.6 }, t, { horizonY, sunX: 690, sunY: horizonY - 28 });
  drawStormWall(ctx, rect, { rain: 0.8 }, t, { horizonY, wallFrac: 0.3, wallNm: 2.8, gustKt: 28, lightning: 0.55, seed: 21, showLabel: false });
  drawSea(ctx, rect, { chop: 0.6, whitecapDensity: 0.55, swellM: 1.8 }, t, { horizonY, sunX: 690 });
  drawLane(ctx, rect, { runway: '27' }, t, { horizonY, laneX: 690, laneTopY: horizonY + 2, laneBottomY: horizonY + 120, topW: 10, bottomW: 92, label: '27', papi: [0, 0, 1, 1] });
  drawKarst(ctx, rect, { chop: 0.5 }, t, { horizonY, parallax: 12, seed: 9 });
  drawJunks(ctx, rect, { chop: 0.5 }, t, { horizonY });
  drawLighthouse(ctx, rect, { chop: 0.5 }, t, { horizonY, x: 900, baseY: horizonY - 42 });
  drawRain(ctx, rect, { rain: 0.55, gustKt: 28 }, t, { count: 90, seed: 5 });
  drawFlyingBoatChase(ctx, 760, 312, 1.18, -14, { t, damage: { rightEngine: 88 }, pitch: 1.5 });

  // dark left wash for type
  const wash = ctx.createLinearGradient(0, 0, 720, 0);
  wash.addColorStop(0, 'rgba(5, 15, 25, 0.94)');
  wash.addColorStop(0.55, 'rgba(5, 15, 25, 0.72)');
  wash.addColorStop(1, 'rgba(5, 15, 25, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 760, 640);

  // top eyebrow
  drawPill(ctx, 'RESCUE FLYING BOAT HAI AU 07 - HA LONG BAY', 40, 34, 310, 24, { fill: 'rgba(255,178,62,0.16)', color: PALETTE.amber, size: 9, weight: 800, border: 'rgba(255,178,62,0.55)' });
  // title
  text(ctx, 'EMBER WAKE', 36, 150, {
    size: 104,
    family: FONTS.display,
    color: PALETTE.amber,
    stroke: 'rgba(7, 19, 31, 0.95)',
    strokeWidth: 9,
    shadow: 'rgba(0,0,0,0.55)',
  });
  text(ctx, 'TYPHOON No. 9 - HA LONG BAY', 42, 184, { size: 20, family: FONTS.ui, weight: 800, color: PALETTE.cream });
  text(ctx, '9 SORTIES - 18 STAGES - 3 STORM FRONTS - 18 REFITS - 20 FEATS', 42, 214, { size: 14, family: FONTS.ui, weight: 800, color: PALETTE.amberPale });
  text(ctx, 'Fly a rescue flying boat through Ha Long Bay before Typhoon No. 9,', 42, 242, { size: 13, family: FONTS.serif, italic: true, color: PALETTE.cream });
  text(ctx, 'threading gust cells ahead of a closing storm wall.', 42, 260, { size: 13, family: FONTS.serif, italic: true, color: PALETTE.cream });
  text(ctx, 'LEAP A - STORM-FRONT PHYSICS: the wall is a system, not a backdrop', 42, 286, { size: 9, family: FONTS.ui, weight: 800, color: PALETTE.amber });

  // start / continue button
  const hasSlot = Boolean(model.slot);
  const btnLabel = hasSlot ? `ENTER - CONTINUE SORTIE ${model.slot ? Math.min(9, (model.slot.pct / 100) * 9 + 1).toFixed(0) : 1}` : 'PRESS ENTER OR CLICK TO FLY';
  fillRoundRect(ctx, 42, 318, 348, 50, 6, PALETTE.amber);
  strokeRoundRect(ctx, 42.5, 318.5, 347, 49, 6, '#7a4a12', 1.5);
  text(ctx, btnLabel, 216, 350, { size: 20, family: FONTS.display, color: PALETTE.ink, align: 'center' });
  if (hasSlot) {
    text(ctx, `N - NEW RUN  /  ${model.slot.label}`, 42, 386, { size: 9, family: FONTS.ui, weight: 800, color: PALETTE.cream });
  } else {
    text(ctx, `SEED ${model.seed} - 9 SORTIES - WIN: 9/9 RESCUED BEFORE LANDFALL`, 42, 386, { size: 9, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.78)' });
  }

  // counts row
  const boxes = [
    { n: COUNTS.sorties, label: 'SORTIES' },
    { n: COUNTS.stages, label: 'STAGES' },
    { n: COUNTS.fronts, label: 'STORM FRONTS' },
    { n: COUNTS.refits, label: 'REFITS' },
    { n: COUNTS.feats, label: 'FEATS' },
  ];
  for (let i = 0; i < boxes.length; i += 1) {
    const bx = 42 + i * 96;
    const by = 430;
    fillRoundRect(ctx, bx, by, 86, 62, 5, 'rgba(7, 19, 31, 0.86)');
    strokeRoundRect(ctx, bx + 0.5, by + 0.5, 85, 61, 5, 'rgba(255,178,62,0.45)', 1);
    text(ctx, String(boxes[i].n), bx + 43, by + 34, { size: 30, family: FONTS.display, color: PALETTE.amber, align: 'center' });
    text(ctx, boxes[i].label, bx + 43, by + 52, { size: 7.5, family: FONTS.ui, weight: 800, color: PALETTE.cream, align: 'center' });
  }

  // controls card
  fillRoundRect(ctx, 42, 508, 470, 114, 6, 'rgba(7, 19, 31, 0.9)');
  strokeRoundRect(ctx, 42.5, 508.5, 469, 113, 6, 'rgba(255,178,62,0.35)', 1);
  text(ctx, 'CONTROLS', 56, 526, { size: 9, family: FONTS.ui, weight: 800, color: PALETTE.amber });
  const rows = [
    [['W/S', 'PITCH'], ['A/D', 'ROLL'], ['R/F', 'THROTTLE'], ['SPACE', 'THREAD / DROP / FLARE']],
    [['1/2', 'DECIDE'], ['C', 'CHASE / COCKPIT'], ['G', 'GEAR'], ['L', 'FLAPS']],
    [['N', 'CHART'], ['P', 'PAUSE'], ['M', 'MUTE'], ['ESC', 'HANGAR']],
  ];
  for (let r = 0; r < rows.length; r += 1) {
    let cx = 56;
    for (const [key, label] of rows[r]) {
      const kw = drawKeyCap(ctx, key, cx, 540 + r * 22, { size: 8, height: 14, padX: 4 });
      cx += kw + 5;
      text(ctx, label, cx, 551 + r * 22, { size: 8, family: FONTS.ui, weight: 800, color: PALETTE.cream });
      cx += label.length * 4.4 + 12;
    }
  }
  text(ctx, 'Thread rings on speed for +6000 at ON RAILS. Read the cells, bank into gusts, and keep the wall behind you.', 56, 612, {
    size: 7.8,
    family: FONTS.ui,
    weight: 700,
    color: 'rgba(242,230,201,0.72)',
    maxWidth: 440,
  });

  // right side: rule card
  fillRoundRect(ctx, 744, 508, 240, 114, 6, 'rgba(7, 19, 31, 0.86)');
  strokeRoundRect(ctx, 744.5, 508.5, 239, 113, 6, 'rgba(255,178,62,0.35)', 1);
  text(ctx, 'THE RUN', 758, 526, { size: 9, family: FONTS.ui, weight: 800, color: PALETTE.amber });
  text(ctx, 'WIN: fly every sortie before landfall and bring everyone home.', 758, 544, { size: 8.5, family: FONTS.ui, weight: 700, color: PALETTE.cream, maxWidth: 214 });
  text(ctx, 'LOSE: airframe 0%, dry tanks, or caught by the wall.', 758, 562, { size: 8.5, family: FONTS.ui, weight: 700, color: PALETTE.cream, maxWidth: 214 });
  text(ctx, 'Turnaround: pick 1 of 3 - REFUEL / REPAIR / REFIT.', 758, 580, { size: 8.5, family: FONTS.ui, weight: 700, color: PALETTE.amberPale, maxWidth: 214 });
  text(ctx, 'Every choice costs storm minutes.', 758, 598, { size: 8.5, family: FONTS.ui, weight: 700, color: PALETTE.amberPale, maxWidth: 214 });
  text(ctx, 'BEST ' + String(model.best ?? 0).padStart(6, '0') + '  -  SEED ' + model.seed, 970, 627, { size: 7, family: FONTS.mono, weight: 700, color: 'rgba(242,230,201,0.5)', align: 'right' });
}
