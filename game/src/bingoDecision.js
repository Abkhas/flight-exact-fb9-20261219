// BINGO FUEL: a live priced decision. Straight in keeps a reserve but drops two
// rings; press on saves the rings but spends the spare fuel at the strip.

export function evaluateBingo(state, sortie, fuelState) {
  const fuelKg = Math.round(fuelState?.fuelKg ?? 0);
  const bingoKg = Math.round(fuelState?.bingoKg ?? 0);
  const active = fuelKg < bingoKg;
  const spareKg = Math.max(0, Math.round(fuelKg - (bingoKg - 20)));
  return {
    active,
    kind: 'bingo',
    title: 'BINGO FUEL',
    detail: `${fuelKg} kg aboard: bingo for RWY ${sortie.runway} at ${bingoKg} kg`,
    fuelKg,
    bingoKg,
    spareKg,
    options: [
      {
        key: 1,
        label: 'STRAIGHT IN',
        text: 'lands with reserve, drops 2 rings',
        effect: { forfeitRings: 2, reserve: true, score: 0 },
      },
      {
        key: 2,
        label: 'PRESS ON',
        text: `about ${spareKg} kg spare at the strip`,
        effect: { forfeitRings: 0, reserve: false, score: 0, risk: spareKg < 20 },
      },
    ],
  };
}

/** Staged cover decision built through the same shape as evaluateBingo(). */
export function stagedBingoDecision(opts = {}) {
  const fuelKg = opts.fuelKg ?? 44;
  const bingoKg = opts.bingoKg ?? 124;
  const spareKg = opts.spareKg ?? 99;
  return {
    active: true,
    kind: 'bingo',
    title: 'BINGO FUEL',
    detail: `${fuelKg} kg aboard: bingo for RWY 27 at ${bingoKg} kg`,
    fuelKg,
    bingoKg,
    spareKg,
    options: [
      { key: 1, label: 'STRAIGHT IN', text: 'lands with reserve, drops 2 rings', effect: { forfeitRings: 2, reserve: true, score: 0 } },
      { key: 2, label: 'PRESS ON', text: `about ${spareKg} kg spare at the strip`, effect: { forfeitRings: 0, reserve: false, score: 0, risk: false } },
    ],
  };
}

/** Apply a BINGO choice to the live flight/session. */
export function applyBingoChoice(session, flight, choice) {
  const decision = session.decision;
  if (!decision) return null;
  const opt = decision.options.find((o) => o.key === choice) ?? decision.options[0];
  const log = {
    kind: 'bingo',
    choice,
    label: opt.label,
    detail: opt.text,
    time: flight?.time ?? 0,
  };
  if (choice === 1) {
    session.flags.forfeitRings = (session.flags.forfeitRings ?? 0) + 2;
    session.flags.bingoLanded = true;
    session.stats.decisionPoints = (session.stats.decisionPoints ?? 0) + 500;
    if (flight) flight.fuelReserve = true;
  } else {
    const spare = decision.spareKg ?? 0;
    if (spare < 20) {
      session.stats.decisionPoints = (session.stats.decisionPoints ?? 0) - 1500;
      session.flags.fuelEmergency = true;
      if (flight) flight.fuelEmergency = true;
    } else {
      session.stats.decisionPoints = (session.stats.decisionPoints ?? 0) + 1000;
      session.flags.pressedOn = true;
    }
  }
  session.decisionLog.push(log);
  session.decision = null;
  return log;
}
