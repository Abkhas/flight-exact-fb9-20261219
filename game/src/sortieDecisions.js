// Mid-flight priced decisions: GO AROUND? on an unstable approach, and the BINGO
// FUEL call from bingoDecision.js. Every choice changes state and is logged.

import { applyGoAround } from './flightModel.js';

export function createGoAroundDecision(state, sortie, opts = {}) {
  const sink = Math.round(Math.abs(opts.sinkFpm ?? state.vsFpm ?? 0));
  const fuelCost = opts.fuelCostKg ?? 25;
  const timeCost = opts.timeCostSec ?? 90;
  return {
    active: true,
    kind: 'goAround',
    title: 'GO AROUND?',
    detail: `Unstable: sinking ${sink} fpm`,
    sinkFpm: sink,
    options: [
      {
        key: 1,
        label: 'GO AROUND',
        text: `about ${fuelCost} kg and ${timeCost} s`,
        effect: { fuelKg: -fuelCost, timeSec: timeCost, score: 500 },
      },
      {
        key: 2,
        label: 'CONTINUE',
        text: `arriving ${sink} fpm: hard landing risk`,
        effect: { score: -500 },
      },
    ],
  };
}

export function stagedGoAroundDecision() {
  return createGoAroundDecision({ vsFpm: -955 }, { runway: '24' }, { sinkFpm: 955, fuelCostKg: 25, timeCostSec: 90 });
}

export function shouldOfferGoAround(state, sortie, alreadyOffered = false) {
  if (alreadyOffered) return false;
  const remaining = sortie.courseLength - state.s;
  return remaining > 0 && remaining < 0.55 && state.alt < 300 && state.vsFpm < -650 && !state.landed && !state.crashed;
}

export function shouldOfferBingo(fuelState, alreadyOffered = false) {
  if (alreadyOffered) return false;
  return fuelState.fuelKg < fuelState.bingoKg;
}

export function applyGoAroundChoice(session, flight, choice, sortie) {
  const decision = session.decision;
  if (!decision || decision.kind !== 'goAround') return null;
  const opt = decision.options.find((o) => o.key === choice) ?? decision.options[0];
  const log = { kind: 'goAround', choice, label: opt.label, detail: opt.text, time: flight?.time ?? 0 };
  if (choice === 1) {
    applyGoAround(flight, sortie);
    if (session.fuelKg != null) session.fuelKg = Math.max(0, session.fuelKg - 25);
    else session.fuelPct = Math.max(0, (session.fuelPct ?? 0.5) - 25 / 904);
    session.landfallSec = Math.max(0, (session.landfallSec ?? 0) - 90);
    session.stats.decisionPoints = (session.stats.decisionPoints ?? 0) + 500;
    session.flags.wentAround = (session.flags.wentAround ?? 0) + 1;
    session.goAroundOffered = true;
    if (flight) flight.goAroundCount = (flight.goAroundCount ?? 0) + 1;
  } else {
    session.stats.decisionPoints = (session.stats.decisionPoints ?? 0) - 500;
    session.flags.continuedUnstable = true;
  }
  session.decisionLog.push(log);
  session.decision = null;
  return log;
}
