// Coordinated turn maths, slip-ball position and clean-turn streaks.

export function turnRateDegPerSec(bankDeg, speedKt) {
  const v = Math.max(35, speedKt);
  return (1091 * Math.tan((bankDeg * Math.PI) / 180)) / v;
}

export function slipBall(state) {
  const asym = state.yawBias ?? 0;
  const gustSlip = (state.gustSlip ?? 0) * 0.02;
  return Math.max(-1, Math.min(1, asym * 0.06 + gustSlip));
}

export function createTurnTracker() {
  return { timer: 0, awarded: false, cleanTurns: 0, lastVerdict: null };
}

export function resetTurnTracker(tracker) {
  tracker.timer = 0;
  tracker.awarded = false;
}

export function cleanTurnVerdict(state) {
  const ball = slipBall(state);
  const bank = state.bank;
  const clean = Math.abs(bank) >= 15 && Math.abs(bank) <= 30 && Math.abs(ball) < 0.25 && state.ias >= 65 && state.ias <= 110;
  const deg = Math.round(Math.abs(bank));
  return {
    clean,
    label: 'CLEAN TURN',
    detail: `${deg}deg BANK - ${Math.abs(ball) < 0.12 ? 'BALL CENTRED' : 'BALL OFF CENTRE'}`,
    bankDeg: bank,
    ball,
  };
}

/** Accumulate a clean turn; returns true on the frame the turn is awarded. */
export function updateCleanTurn(state, tracker, dt) {
  const verdict = cleanTurnVerdict(state);
  tracker.lastVerdict = verdict;
  if (verdict.clean && !tracker.awarded) {
    tracker.timer += dt;
    if (tracker.timer >= 0.8) {
      tracker.awarded = true;
      tracker.cleanTurns += 1;
      return true;
    }
  } else if (!verdict.clean) {
    tracker.timer = Math.max(0, tracker.timer - dt * 2);
    if (Math.abs(state.bank) < 5 || Math.abs(state.bank) > 40) tracker.awarded = false;
  }
  return false;
}

export function turnCoordinatorNeedle(state) {
  // Mini aircraft bank in the turn coordinator, in degrees.
  return Math.max(-30, Math.min(30, state.bank));
}
