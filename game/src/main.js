// Boot and the one loop. ?shot=cover|cockpit|turnaround|debrief stages a real
// game state for screenshots and sets window.__shotReady after three frames.
// Without ?shot, the full game runs from the title screen.

import { W, H, PALETTE, FONTS, LAYOUT } from './config.js';
import {
  createSession,
  startSortie,
  stepSession,
  handleContextAction,
  applyDecision,
  applyTurnaroundChoice,
  rerollTurnaround,
  retrySortie,
  sameSeed,
  goHangar,
  buildHudModel,
  buildTurnaroundModel,
  buildDebriefModel,
  buildTitleModel,
} from './session.js';
import { stageShot } from './shotDirector.js';
import { drawFlightScreen } from './flightScreen.js';
import { drawCoverScreen } from './coverScreen.js';
import { drawTurnaroundScreen, turnaroundCardAt } from './turnaroundScreen.js';
import { drawDebriefScreen, debriefButtonAt } from './debriefScreen.js';
import { drawTitleScreen } from './titleScreen.js';
import { createInput } from './inputMap.js';
import { createSoundEngine } from './soundEngine.js';
import { throttleForLeverY } from './throttleDiscipline.js';
import { investigateCrash } from './crashInvestigator.js';
import { loadSlot, clearSlot } from './saveSlots.js';
import { SORTIES } from './sortieBoard.js';
import { text, fillRoundRect, strokeRoundRect, drawKeyCap } from './drawing.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d', { alpha: false });
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 9;

function drawStaged(staged, t) {
  ctx.clearRect(0, 0, W, H);
  if (staged.kind === 'cover') drawCoverScreen(ctx, staged.model, t);
  else if (staged.kind === 'cockpit') drawFlightScreen(ctx, staged.model, t);
  else if (staged.kind === 'turnaround') drawTurnaroundScreen(ctx, staged.model, t);
  else if (staged.kind === 'debrief') drawDebriefScreen(ctx, staged.model, t);
  else drawTitleScreen(ctx, staged.model, t);
}

if (shot) {
  const staged = stageShot(shot, seed);
  let frame = 0;
  const paint = () => {
    const t = 0.72 + frame * 0.016;
    drawStaged(staged, t);
    frame += 1;
    if (frame < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  paint();
  window.__staged = staged;
} else {
  runGame();
}

function drawFailOverlay(ctx, session) {
  const sortie = SORTIES[session.sortieIndex] ?? SORTIES[0];
  const info = investigateCrash(session.flight ?? {}, sortie, session.failReason);
  ctx.fillStyle = 'rgba(4, 12, 20, 0.80)';
  ctx.fillRect(0, 0, W, H);
  fillRoundRect(ctx, 252, 176, 520, 288, 10, 'rgba(8, 21, 33, 0.98)');
  strokeRoundRect(ctx, 252.5, 176.5, 519, 287, 10, PALETTE.red, 2);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(252, 176, 520, 6);
  text(ctx, info.title, 512, 238, { size: 40, family: FONTS.display, color: PALETTE.redBright, align: 'center', shadow: 'rgba(0,0,0,0.5)' });
  text(ctx, `SORTIE ${session.sortieIndex + 1}/9 - ${sortie.name}`, 512, 264, { size: 10, family: FONTS.ui, weight: 800, color: PALETTE.amber, align: 'center' });
  text(ctx, info.reason, 512, 300, { size: 13, family: FONTS.ui, weight: 700, color: PALETTE.cream, align: 'center', maxWidth: 460 });
  text(ctx, info.detail, 512, 326, { size: 10, family: FONTS.ui, weight: 600, color: 'rgba(242,230,201,0.8)', align: 'center', maxWidth: 450 });
  text(ctx, `LANDFALL ${Math.floor(session.landfallSec / 60)}:${String(Math.floor(session.landfallSec % 60)).padStart(2, '0')}  -  RESCUED ${session.rescued}/9  -  SCORE ${session.score}`, 512, 360, {
    size: 9,
    family: FONTS.mono,
    weight: 700,
    color: PALETTE.amberPale,
    align: 'center',
  });
  const bw = 190;
  const bx = 512 - bw / 2;
  fillRoundRect(ctx, bx, 392, bw, 40, 5, PALETTE.amber);
  strokeRoundRect(ctx, bx + 0.5, 392.5, bw - 1, 39, 5, '#7a4a12', 1.2);
  const kw = drawKeyCap(ctx, 'R', bx + 14, 405, { size: 9, height: 15, padX: 5, bg: 'rgba(26,36,48,0.18)', color: PALETTE.ink, border: 'rgba(26,36,48,0.4)' });
  text(ctx, 'RETRY SORTIE', bx + 20 + kw, 418, { size: 13, family: FONTS.ui, weight: 800, color: PALETTE.ink });
  text(ctx, 'ESC - HANGAR', 512, 450, { size: 8, family: FONTS.ui, weight: 800, color: 'rgba(242,230,201,0.65)', align: 'center' });
}

function continueFromSlot(session, slot) {
  session.seed = slot.seed ?? session.seed;
  session.sortieIndex = slot.sortieIndex ?? 0;
  session.landfallSec = slot.landfallSec ?? session.landfallSec;
  session.fuelPct = slot.fuelPct ?? session.fuelPct;
  session.fuelKg = slot.fuelKg ?? session.fuelKg;
  session.damage = slot.damage ?? session.damage;
  session.refits = slot.refits ?? [];
  session.rescued = slot.rescued ?? 0;
  session.completedScore = slot.score ?? 0;
  session.results = slot.results ?? [];
  session.landingResults = slot.landingResults ?? [];
  session.stats = { ...session.stats, ...(slot.stats ?? {}) };
  session.flags = { ...session.flags, ...(slot.flags ?? {}) };
  session.turnaroundMinutes = slot.turnaroundMinutes ?? 0;
  session.totalFlightTimeSec = slot.totalFlightTimeSec ?? 0;
  session.decisionLog = slot.decisionLog ?? [];
  session.turnaroundLog = slot.turnaroundLog ?? [];
  session.best = slot.best ?? session.best;
  startSortie(session, session.sortieIndex);
}

function runGame() {
  const session = createSession(seed);
  const input = createInput(canvas);
  const sound = createSoundEngine();
  let last = performance.now();
  let accumulator = 0;
  let lastScreen = session.screen;

  function announce(msg) {
    status.textContent = msg;
  }

  function newRun(randomSeed = false) {
    const s = randomSeed ? Math.floor(Math.random() * 1e9) : session.seed;
    const fresh = createSession(s);
    Object.assign(session, fresh);
    clearSlot();
    startSortie(session, 0);
    sound.click();
  }

  function handleTitle(pressed, click) {
    const hasSlot = loadSlot() !== null;
    if (pressed.includes('KeyN')) {
      newRun(false);
      return;
    }
    if (pressed.includes('Enter') || pressed.includes('Space') || click) {
      sound.ensure();
      if (hasSlot && !pressed.includes('Enter')) {
        const slot = loadSlot();
        if (slot) {
          continueFromSlot(session, slot);
          sound.click();
          return;
        }
      }
      if (hasSlot) {
        const slot = loadSlot();
        if (slot) {
          continueFromSlot(session, slot);
          sound.click();
          return;
        }
      }
      newRun(false);
    }
  }

  function handleFlight(pressed, click) {
    if (session.paused) {
      if (pressed.includes('KeyP')) session.paused = false;
      if (pressed.includes('Escape')) goHangar(session);
      return;
    }
    if (session.decision) {
      if (pressed.includes('Digit1') || pressed.includes('Numpad1')) {
        applyDecision(session, 1);
        sound.click();
        return;
      }
      if (pressed.includes('Digit2') || pressed.includes('Numpad2')) {
        applyDecision(session, 2);
        sound.click();
        return;
      }
      if (click) {
        const d = LAYOUT.decision;
        if (click.x >= d.x && click.x <= d.x + d.w && click.y >= d.y && click.y <= d.y + d.h) {
          applyDecision(session, click.y > d.y + d.h * 0.55 ? 2 : 1);
          sound.click();
        }
      }
      return;
    }
    if (pressed.includes('Escape')) {
      goHangar(session);
      return;
    }
    if (pressed.includes('KeyP')) {
      session.paused = true;
      return;
    }
    if (pressed.includes('KeyC') || pressed.includes('KeyV')) {
      session.view = session.view === 'chase' ? 'cockpit' : 'chase';
      sound.click();
    }
    if (pressed.includes('KeyN')) session.showChart = !session.showChart;
    const flight = session.flight;
    if (!flight) return;
    if (pressed.includes('KeyG')) flight.gearDown = !flight.gearDown;
    if (pressed.includes('KeyL')) flight.flaps = (flight.flaps + 1) % 4;
    if (pressed.includes('Space') || pressed.includes('Enter')) {
      const res = handleContextAction(session);
      if (res?.type === 'ring') {
        if (res.good) sound.ring();
        else sound.warn();
      } else if (res) {
        sound.click();
      }
    }
  }

  function handleTurnaround(pressed, click) {
    session.hoveredCard = turnaroundCardAt(input.mouse.x, input.mouse.y) || null;
    let pick = 0;
    if (pressed.includes('Digit1') || pressed.includes('Numpad1')) pick = 1;
    if (pressed.includes('Digit2') || pressed.includes('Numpad2')) pick = 2;
    if (pressed.includes('Digit3') || pressed.includes('Numpad3')) pick = 3;
    if (!pick && click) pick = turnaroundCardAt(click.x, click.y);
    if (pick) {
      applyTurnaroundChoice(session, pick, session.refitOffer);
      sound.click();
      return;
    }
    if (pressed.includes('KeyR')) {
      rerollTurnaround(session);
      sound.click();
      return;
    }
    if (pressed.includes('Escape')) goHangar(session);
  }

  function handleDebrief(pressed, click) {
    let action = null;
    if (pressed.includes('KeyR')) action = 'again';
    if (pressed.includes('KeyS')) action = 'same';
    if (pressed.includes('Escape')) action = 'hangar';
    if (!action && click) action = debriefButtonAt(click.x, click.y);
    if (action === 'again') newRun(true);
    else if (action === 'same') {
      sameSeed(session);
      sound.click();
    } else if (action === 'hangar') goHangar(session);
  }

  function handleFailed(pressed, click) {
    if (pressed.includes('KeyR') || click) {
      retrySortie(session);
      sound.click();
      return;
    }
    if (pressed.includes('Escape')) goHangar(session);
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const pressed = input.takePressed();
    const click = input.takeClick();

    if (pressed.includes('KeyM')) {
      sound.ensure();
      session.muted = sound.toggleMute();
    }

    if (session.screen === 'title') handleTitle(pressed, click);
    else if (session.screen === 'flight') handleFlight(pressed, click);
    else if (session.screen === 'turnaround') handleTurnaround(pressed, click);
    else if (session.screen === 'debrief') handleDebrief(pressed, click);
    else if (session.screen === 'failed') handleFailed(pressed, click);

    if (session.screen === 'flight' && !session.paused && !session.decision) {
      accumulator += dt;
      let steps = 0;
      const flightInput = {
        pitch: input.pitchAxis(),
        roll: input.rollAxis(),
        throttleDelta: input.throttleAxis(),
        brakes: input.isHeld('KeyB'),
      };
      // Mouse drag on the throttle lever slot.
      if (input.mouse.down && input.mouse.x >= 928 && input.mouse.x <= 968 && input.mouse.y >= 526 && input.mouse.y <= 614) {
        flightInput.throttleAbs = throttleForLeverY({ x: 936, y: 530, w: 20, h: 78 }, input.mouse.y);
      }
      while (accumulator >= STEP && steps < 8) {
        stepSession(session, flightInput, STEP);
        accumulator -= STEP;
        steps += 1;
        if (session.screen !== 'flight') break;
      }
      if (session.flight) {
        const rough = (100 - (session.damage.rightEngine ?? 100)) * 0.02;
        sound.setEngine(session.flight.throttle, session.flight.ias, rough);
      }
    } else {
      accumulator = 0;
      sound.stop();
    }

    // draw
    ctx.clearRect(0, 0, W, H);
    if (session.screen === 'title') drawTitleScreen(ctx, buildTitleModel(session), t);
    else if (session.screen === 'flight') drawFlightScreen(ctx, buildHudModel(session), t);
    else if (session.screen === 'turnaround') drawTurnaroundScreen(ctx, buildTurnaroundModel(session), t);
    else if (session.screen === 'debrief') drawDebriefScreen(ctx, buildDebriefModel(session), t);
    else if (session.screen === 'failed') {
      drawFlightScreen(ctx, buildHudModel(session), t);
      drawFailOverlay(ctx, session);
    }

    if (session.screen !== lastScreen) {
      lastScreen = session.screen;
      if (session.screen === 'title') announce('Ember Wake title screen. Press Enter to fly.');
      else if (session.screen === 'flight') announce(`Sortie ${session.sortieIndex + 1}, ${SORTIES[session.sortieIndex].name}.`);
      else if (session.screen === 'turnaround') announce('Turnaround. Pick 1 of 3: refuel, repair or refit.');
      else if (session.screen === 'debrief') announce('Everyone home. Debrief.');
      else if (session.screen === 'failed') announce('Sortie failed.');
    }
    requestAnimationFrame(frame);
  }

  window.__emberWake = {
    getSession: () => session,
    input,
    sound,
    startSortie: (i) => startSortie(session, i),
    stepSession: (inp, dt) => stepSession(session, inp, dt),
    handleContextAction: () => handleContextAction(session),
    applyDecision: (c) => applyDecision(session, c),
    applyTurnaroundChoice: (c) => applyTurnaroundChoice(session, c, session.refitOffer),
    retrySortie: () => retrySortie(session),
    sameSeed: () => sameSeed(session),
    goHangar: () => goHangar(session),
  };

  requestAnimationFrame(frame);
}
