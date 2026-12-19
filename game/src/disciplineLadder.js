// The discipline ladder: STEADY x1, SMOOTH x2, IN THE GROOVE x4, ON RAILS x8.
// Clean turns, on-speed rings and held speed gates extend the streak; sloppy
// flying breaks it.

export const LADDER_RUNGS = [
  { name: 'STEADY', mult: 1, streak: 1 },
  { name: 'SMOOTH', mult: 2, streak: 2 },
  { name: 'IN THE GROOVE', mult: 4, streak: 4 },
  { name: 'ON RAILS', mult: 8, streak: 8 },
];

export function createLadder() {
  return {
    streak: 0,
    rungIndex: -1,
    bestRungIndex: -1,
    bestStreak: 0,
    rings: 0,
    gates: 0,
    cleanTurns: 0,
    lastBreak: null,
    onRailsMoment: 0,
  };
}

export function rungForStreak(streak) {
  if (streak >= 8) return 3;
  if (streak >= 4) return 2;
  if (streak >= 2) return 1;
  if (streak >= 1) return 0;
  return -1;
}

export function ladderState(ladder) {
  const rungIndex = ladder.rungIndex;
  if (rungIndex < 0) {
    return {
      rungIndex: -1,
      name: 'NO LADDER',
      short: 'STREAK BROKEN',
      mult: 1,
      streak: ladder.streak,
      next: LADDER_RUNGS[0],
      best: ladder.bestRungIndex >= 0 ? LADDER_RUNGS[ladder.bestRungIndex] : null,
      label: 'STREAK BROKEN',
    };
  }
  const rung = LADDER_RUNGS[rungIndex];
  return {
    rungIndex,
    name: rung.name,
    short: `${rung.name} x${rung.mult}`,
    mult: rung.mult,
    streak: ladder.streak,
    next: LADDER_RUNGS[rungIndex + 1] ?? null,
    best: ladder.bestRungIndex >= 0 ? LADDER_RUNGS[ladder.bestRungIndex] : null,
    label: `${rung.name}! x${rung.mult}`,
  };
}

export function registerGood(ladder, opts = {}) {
  const step = opts.step ?? 1;
  ladder.streak += step;
  if (opts.ring) ladder.rings += 1;
  if (opts.gate) ladder.gates += 1;
  if (opts.cleanTurn) ladder.cleanTurns += 1;
  const nextRung = rungForStreak(ladder.streak);
  if (nextRung > ladder.rungIndex) {
    ladder.rungIndex = nextRung;
    if (nextRung > ladder.bestRungIndex) ladder.bestRungIndex = nextRung;
    if (nextRung === 3) ladder.onRailsMoment = 2.4;
  }
  if (ladder.streak > ladder.bestStreak) ladder.bestStreak = ladder.streak;
  return ladderState(ladder);
}

export function breakStreak(ladder, reason = 'sloppy flying') {
  if (ladder.streak > 0) ladder.lastBreak = reason;
  ladder.streak = 0;
  ladder.rungIndex = -1;
  return ladderState(ladder);
}

export function ladderCells(ladder) {
  return LADDER_RUNGS.map((rung, i) => ({
    ...rung,
    lit: ladder.rungIndex >= i,
    current: ladder.rungIndex === i,
  }));
}

export function ladderMoment(ladder) {
  if (ladder.onRailsMoment > 0) return { active: true, text: 'ON RAILS! x8', sub: 'DISCIPLINE LOCKED - KEEP THE BALL CENTRED' };
  const s = ladderState(ladder);
  if (s.rungIndex >= 2) return { active: true, text: `${s.name}! x${s.mult}`, sub: 'DISCIPLINE LOCKED' };
  return { active: false, text: '', sub: '' };
}

export function tickLadder(ladder, dt) {
  if (ladder.onRailsMoment > 0) ladder.onRailsMoment = Math.max(0, ladder.onRailsMoment - dt);
}
