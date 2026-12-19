// Score ledger: rings, clean turns, gates, stages, sorties, rescues, landings,
// decisions, feats and a touchdown precision bonus. The debrief bars and the
// final score are computed from recorded results.

export const SCORE_TABLE = {
  ringBase: 750,
  cleanTurn: 250,
  gate: 400,
  stage: 500,
  sortie: 1000,
  rescue: 2000,
  feat: 500,
  decisionGood: 500,
  decisionBad: -500,
  landing: { S: 6000, A: 4500, B: 3000, C: 1000, CRASH: 0 },
};

export function createScoreState() {
  return {
    completedScore: 0,
    livePoints: 0,
    sortieScores: [],
    events: [],
  };
}

export function precisionBonus(landing) {
  const sink = landing.sinkFpm ?? 0;
  const off = landing.offsetM ?? 0;
  const crab = landing.crabDeg ?? 0;
  return Math.round((200 - sink) * 2 + (3 - off) * 60 + (5 - crab) * 20);
}

export function computeFinalScore(session) {
  const stats = session.stats ?? {};
  const results = session.results ?? [];
  const ringPoints = stats.ringPoints ?? 0;
  const cleanTurnPoints = (stats.cleanTurns ?? 0) * SCORE_TABLE.cleanTurn;
  const gatePoints = (stats.gatesHeld ?? 0) * SCORE_TABLE.gate;
  const stagePoints = (stats.stagesDone ?? 0) * SCORE_TABLE.stage;
  const sortiePoints = (stats.sortiesDone ?? 0) * SCORE_TABLE.sortie;
  const rescuePoints = (stats.rescued ?? 0) * SCORE_TABLE.rescue;
  const bonusPoints = stats.bonusPoints ?? 0;
  const landingPoints = (session.landingResults ?? []).reduce((sum, l) => sum + (l.points ?? SCORE_TABLE.landing[l.grade] ?? 0), 0);
  const precision = (session.landingResults ?? []).reduce((sum, l) => sum + precisionBonus(l), 0);
  const decisionPoints = stats.decisionPoints ?? 0;
  const featPoints = (session.feats?.length ?? 0) * SCORE_TABLE.feat;
  return ringPoints + cleanTurnPoints + gatePoints + stagePoints + sortiePoints + rescuePoints + bonusPoints + landingPoints + precision + decisionPoints + featPoints;
}

export function computeFinalBreakdown(session) {
  const stats = session.stats ?? {};
  const results = session.results ?? [];
  const ringPoints = stats.ringPoints ?? 0;
  const cleanTurnPoints = (stats.cleanTurns ?? 0) * SCORE_TABLE.cleanTurn;
  const gatePoints = (stats.gatesHeld ?? 0) * SCORE_TABLE.gate;
  const stagePoints = (stats.stagesDone ?? 0) * SCORE_TABLE.stage;
  const sortiePoints = (stats.sortiesDone ?? 0) * SCORE_TABLE.sortie;
  const rescuePoints = (stats.rescued ?? 0) * SCORE_TABLE.rescue;
  const bonusPoints = stats.bonusPoints ?? 0;
  const landingPoints = (session.landingResults ?? []).reduce((sum, l) => sum + (l.points ?? SCORE_TABLE.landing[l.grade] ?? 0), 0);
  const precision = (session.landingResults ?? []).reduce((sum, l) => sum + precisionBonus(l), 0);
  const decisionPoints = stats.decisionPoints ?? 0;
  const featPoints = (session.feats?.length ?? 0) * SCORE_TABLE.feat;
  return {
    ringPoints,
    cleanTurnPoints,
    gatePoints,
    stagePoints,
    sortiePoints,
    rescuePoints,
    bonusPoints,
    landingPoints,
    precision,
    decisionPoints,
    featPoints,
    total: ringPoints + cleanTurnPoints + gatePoints + stagePoints + sortiePoints + rescuePoints + bonusPoints + landingPoints + precision + decisionPoints + featPoints,
  };
}

export function finalGrade(score) {
  if (score >= 240000) return 'S';
  if (score >= 200000) return 'A';
  if (score >= 160000) return 'B';
  return 'C';
}

export function liveScore(session) {
  return (session.completedScore ?? 0) + (session.livePoints ?? 0);
}

export function addLivePoints(session, points, code = 'event', detail = '') {
  session.livePoints = (session.livePoints ?? 0) + points;
  session.scoreEvents = session.scoreEvents ?? [];
  session.scoreEvents.push({ code, points, detail });
  return session.livePoints;
}

export function addCompletedScore(session, points) {
  session.completedScore = (session.completedScore ?? 0) + points;
  return session.completedScore;
}

export function scoreBySortie(session) {
  return (session.results ?? []).map((r) => ({
    sortieId: r.sortieId,
    grade: r.grade,
    score: r.score,
    label: `${r.sortieId}${r.grade}`,
  }));
}

export function bestSortieScore(session) {
  return (session.results ?? []).reduce((m, r) => Math.max(m, r.score ?? 0), 0);
}

export function scoreForSortie(session, extra = {}) {
  // The per-sortie score is the sum of the points earned during that sortie.
  return Math.round(extra.points ?? 0);
}

export function formatScore(n) {
  return String(Math.max(0, Math.round(n))).padStart(6, '0');
}

export function ringAwardForRung(rungIndex) {
  const mult = [1, 2, 4, 8][Math.max(0, Math.min(3, rungIndex))] ?? 1;
  return SCORE_TABLE.ringBase * mult;
}

export function ringPointsFromDistribution(distribution) {
  // distribution: { rungIndex: count }
  return Object.entries(distribution).reduce((sum, [rung, count]) => sum + ringAwardForRung(Number(rung)) * count, 0);
}
