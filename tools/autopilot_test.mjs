// Node autopilot smoke test: flies all nine sorties through the real session and
// flight model, picks a turnaround card, and reports the final debrief state.

const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
};

const { createSession, startSortie, stepSession, applyDecision, applyTurnaroundChoice, buildDebriefModel } = await import('../game/src/session.js');
const { SORTIES } = await import('../game/src/sortieBoard.js');

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function flySortie(session) {
  const sortie = SORTIES[session.sortieIndex];
  const startS = 0.06;
  const endS = sortie.courseLength - 0.12;
  const slope = sortie.startAlt / Math.max(0.2, endS - startS);
  session.flight.flaps = 2;
  session.flight.gearDown = sortie.surface === 'strip';
  let steps = 0;
  let decisions = 0;
  while (session.screen === 'flight' && steps < 60 * 500) {
    if (session.decision) {
      decisions += 1;
      const kind = session.decision.kind;
      // Go around only if very high sink, otherwise continue; bingo press on.
      const choice = kind === 'goAround' && session.flight.vsFpm < -700 ? 1 : 2;
      applyDecision(session, choice);
      continue;
    }
    const f = session.flight;
    const remaining = sortie.courseLength - f.s;
    const targetAlt = Math.max(0, (endS - f.s) * slope);
    const feedForward = -slope * (f.speed / 3600) * 60;
    const desiredVs = clamp(feedForward + (targetAlt - f.alt) * 3.2, -620, 520);
    let pitch = clamp((desiredVs - f.vsFpm) / 260, -1, 1);

    const headingErr = ((f.heading - sortie.courseHeading + 540) % 360) - 180;
    const roll = clamp(-f.lat * 34 - headingErr * 0.1, -1, 1);
    // Keep 74-78 kt: flaps 2, throttle around 0.25.
    const throttleAbs = clamp(0.12 + (58 - f.ias) * 0.015, 0.03, 0.5);
    stepSession(session, { pitch, roll, throttleAbs }, 1 / 60);
    steps += 1;
  }
  return { steps, decisions, screen: session.screen, failReason: session.failReason };
}

const session = createSession(9);
startSortie(session, 0);
for (let i = 0; i < SORTIES.length; i += 1) {
  const res = flySortie(session);
  const last = session.results[session.results.length - 1];
  console.log(
    `sortie ${i + 1} ${SORTIES[i].name}: screen=${res.screen} steps=${res.steps} decisions=${res.decisions} fail=${res.failReason ?? '-'} ` +
      (last ? `grade=${last.grade} sink=${last.sinkFpm} speed=${last.speedKt} score=${last.score} goals=${last.goalsDone}/${last.goalsTotal}` : `alt=${session.flight?.alt?.toFixed(0)} s=${session.flight?.s?.toFixed(2)} wall=${session.front?.wallNm?.toFixed(1)} fuel=${(session.fuelPct * 100).toFixed(0)}% dmg=${JSON.stringify(session.damage)}`),
  );
  if (session.screen === 'failed') {
    console.log('FAILED', session.failReason, 'flight', session.flight && { alt: session.flight.alt, s: session.flight.s, ias: session.flight.ias, vs: session.flight.vsFpm, lat: session.flight.lat });
    break;
  }
  if (session.screen === 'turnaround') {
    // Choose repair if float/hull/gear below 55, refuel if fuel below 30%, else refit.
    const d = session.damage;
    let choice = 3;
    if (Math.min(d.leftFloat, d.hull, d.gear) < 55) choice = 2;
    else if (session.fuelPct < 0.3) choice = 1;
    console.log(`  turnaround: fuel=${(session.fuelPct * 100).toFixed(0)}% dmg=${JSON.stringify(d)} landfall=${(session.landfallSec / 60).toFixed(1)}min cards=${session.refitOffer?.name} -> pick ${choice}`);
    applyTurnaroundChoice(session, choice, session.refitOffer);
  }
}
if (session.screen === 'debrief') {
  const model = buildDebriefModel(session);
  console.log('DEBRIEF', JSON.stringify({ finalScore: session.finalScore, grade: model.debrief.grade, feats: session.feats, stats: model.debrief.stats, bars: model.debrief.bars, incident: model.debrief.incident, landfall: session.landfallSec, rescued: session.rescued }, null, 2));
}
