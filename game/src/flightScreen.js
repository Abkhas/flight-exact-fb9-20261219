// Flight screen compositor: chase or cockpit view, side panels, tapes, radio,
// instrument panel, key strip, chart overlay and pause card.

import { PALETTE, FONTS, LAYOUT, COCKPIT_LAYOUT } from './config.js';
import { text, fillRoundRect, strokeRoundRect } from './drawing.js';
import {
  drawTopBar,
  drawFrontBar,
  drawHeadingTape,
  drawAltTape,
  drawRadioStrip,
  drawKeyStrip,
  drawReadoutBand,
} from './hudChrome.js';
import {
  drawGoalsCard,
  drawSpeedTape,
  drawAirframeCard,
  drawFuelBlock,
  drawDecisionCard,
  drawRefitsCard,
  drawChecklistCard,
} from './panels.js';
import { drawChartCard, drawChartOverlay } from './chartPlotter.js';
import { drawChaseScene } from './posterScene.js';
import { drawCockpitScene, drawCockpitOverlays } from './cockpitView.js';
import { drawInstrumentPanel } from './instrumentPanel.js';

function drawChaseLayout(ctx, model, t) {
  drawChaseScene(ctx, LAYOUT.scene, model, t);
  drawTopBar(ctx, model);
  drawFrontBar(ctx, model);
  drawHeadingTape(ctx, model);
  drawAltTape(ctx, LAYOUT.altTape, model);
  drawGoalsCard(ctx, LAYOUT.goals, model);
  drawSpeedTape(ctx, LAYOUT.speed, model);
  drawChartCard(ctx, LAYOUT.chart, model);
  drawAirframeCard(ctx, LAYOUT.airframe, model);
  drawFuelBlock(ctx, LAYOUT.fuel, model);
  drawDecisionCard(ctx, LAYOUT.decision, model);
  drawRefitsCard(ctx, LAYOUT.refits, model);
  drawRadioStrip(ctx, LAYOUT.radio, model.radio);
  drawInstrumentPanel(ctx, model.instrument, {});
  drawKeyStrip(ctx, 'flight');
}

function drawCockpitLayout(ctx, model, t) {
  drawCockpitScene(ctx, COCKPIT_LAYOUT.scene, model, t);
  drawCockpitOverlays(ctx, COCKPIT_LAYOUT.scene, model, t);
  drawTopBar(ctx, model);
  drawFrontBar(ctx, model);
  drawReadoutBand(ctx, COCKPIT_LAYOUT.readout, model);
  drawAltTape(ctx, COCKPIT_LAYOUT.altTape, model);
  drawGoalsCard(ctx, COCKPIT_LAYOUT.goals, model);
  drawSpeedTape(ctx, COCKPIT_LAYOUT.speed, model);
  drawChartCard(ctx, COCKPIT_LAYOUT.chart, model);
  drawDecisionCard(ctx, COCKPIT_LAYOUT.decision, model);
  drawAirframeCard(ctx, COCKPIT_LAYOUT.airframe, model);
  drawFuelBlock(ctx, COCKPIT_LAYOUT.fuel, model);
  drawRefitsCard(ctx, COCKPIT_LAYOUT.refits, model);
  drawChecklistCard(ctx, COCKPIT_LAYOUT.checklist, model);
  drawRadioStrip(ctx, COCKPIT_LAYOUT.radio, model.radio);
  drawInstrumentPanel(ctx, model.instrument, {});
  drawKeyStrip(ctx, 'flight');
}

export function drawPauseOverlay(ctx, model) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 20, 0.72)';
  ctx.fillRect(0, 0, 1024, 640);
  fillRoundRect(ctx, 312, 214, 400, 212, 10, 'rgba(8, 21, 33, 0.98)');
  strokeRoundRect(ctx, 312.5, 214.5, 399, 211, 10, PALETTE.amber, 1.5);
  text(ctx, 'PAUSED', 512, 272, { size: 46, family: FONTS.display, color: PALETTE.amber, align: 'center' });
  text(ctx, 'P RESUME  -  ESC HANGAR  -  M MUTE', 512, 304, { size: 10, family: FONTS.ui, weight: 800, color: PALETTE.cream, align: 'center' });
  text(ctx, 'W/S pitch  -  A/D roll  -  R/F throttle  -  SPACE thread/drop/flare', 512, 334, { size: 9, family: FONTS.ui, weight: 600, color: 'rgba(242,230,201,0.8)', align: 'center' });
  text(ctx, '1/2 decide  -  C view  -  G gear  -  L flaps  -  N chart', 512, 352, { size: 9, family: FONTS.ui, weight: 600, color: 'rgba(242,230,201,0.8)', align: 'center' });
  text(ctx, 'Thread rings on speed to climb STEADY / SMOOTH / IN THE GROOVE / ON RAILS.', 512, 382, { size: 9, family: FONTS.ui, weight: 700, color: PALETTE.amber, align: 'center', maxWidth: 360 });
  ctx.restore();
}

export function drawFlightScreen(ctx, model, t) {
  // background behind all panels
  const bg = ctx.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, '#07131f');
  bg.addColorStop(0.55, '#0a1b2b');
  bg.addColorStop(1, '#050b10');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 640);

  if (model.view === 'cockpit') drawCockpitLayout(ctx, model, t);
  else drawChaseLayout(ctx, model, t);

  if (model.showChart) {
    drawChartOverlay(ctx, { x: 232, y: 150, w: 560, h: 320 }, model);
  }
  if (model.paused) {
    drawPauseOverlay(ctx, model);
  }
}
