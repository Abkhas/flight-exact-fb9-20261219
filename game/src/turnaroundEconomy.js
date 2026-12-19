// Turnaround economy: pick 1 of 3 cards (REFUEL / REPAIR / REFIT), each priced
// in storm minutes that move the wall closer. Rerolling the refit costs 2 minutes.

import { fuelKgFor, refuelGainKg } from './fuelPlanner.js';
import { repairPart, overallAirframe } from './damageModel.js';
import { refitCardLines, rollRefitOffer } from './refitCatalog.js';
import { mechanicQuote } from './mechanicCrew.js';

export const TURNAROUND_COSTS = { refuel: 9, repair: 11, refit: 5 };
export const REROLL_COST_MIN = 2;
export const REFUEL_TARGET_PCT = 0.95;
export const REPAIR_AMOUNT = 45;

export function refuelClimbPenalty(gainKg) {
  return -Math.round(gainKg / 3.3);
}

export function repairTarget(session) {
  const d = session.damage ?? {};
  const candidates = [
    { part: 'leftFloat', value: d.leftFloat ?? 100, label: 'LEFT FLOAT' },
    { part: 'hull', value: d.hull ?? 100, label: 'HULL' },
    { part: 'gear', value: d.gear ?? 100, label: 'GEAR' },
  ];
  candidates.sort((a, b) => a.value - b.value);
  return candidates[0];
}

export function turnaroundCards(session, refitOffer) {
  const fuelPct = session.fuelPct ?? 0.25;
  const fuelFrom = Math.round(fuelPct * 100);
  const fuelTo = Math.round(REFUEL_TARGET_PCT * 100);
  const gainKg = refuelGainKg(fuelPct);
  const climb = refuelClimbPenalty(gainKg);

  const target = repairTarget(session);
  const fromPct = Math.round(target.value);
  const toPct = Math.min(100, fromPct + REPAIR_AMOUNT);
  const repairLines =
    target.part === 'leftFloat'
      ? [`LEFT FLOAT ${fromPct}->${toPct}%`, 'Safe water landings again', 'Chu Tu and two hands']
      : target.part === 'hull'
        ? [`HULL ${fromPct}->${toPct}%`, 'Hull sealed for the next leg', 'Chu Tu and two hands']
        : [`GEAR ${fromPct}->${toPct}%`, 'Gear rigged for the cliff strip', 'Chu Tu and two hands'];

  const refit = refitOffer ?? rollRefitOffer(session.refits ?? [], { next: () => 0.5 });
  const refitLines = refit ? refitCardLines(refit) : null;

  return [
    {
      key: 1,
      kind: 'refuel',
      title: 'REFUEL',
      take: '1 TAKE IT',
      lines: [`Tanks ${fuelFrom}->${fuelTo}%, +${gainKg} kg fuel`, `Climb ${climb} fpm with the weight`],
      costMin: TURNAROUND_COSTS.refuel,
      costLabel: `-${TURNAROUND_COSTS.refuel} MIN OF STORM`,
      icon: 'fuel',
      delta: { fuelFrom, fuelTo, gainKg, climb },
    },
    {
      key: 2,
      kind: 'repair',
      title: 'REPAIR',
      take: '2 TAKE IT',
      lines: repairLines,
      costMin: TURNAROUND_COSTS.repair,
      costLabel: `-${TURNAROUND_COSTS.repair} MIN OF STORM`,
      icon: 'wrench',
      delta: { part: target.part, fromPct, toPct },
    },
    {
      key: 3,
      kind: 'refit',
      title: 'REFIT',
      take: '3 TAKE IT',
      lines: refitLines ? [refitLines.name, refitLines.desc, `${refitLines.familyStep}, ${refitLines.rarity}`] : ['NO REFITS LEFT', 'All 18 cards installed', 'COMMON'],
      costMin: TURNAROUND_COSTS.refit,
      costLabel: `-${TURNAROUND_COSTS.refit} MIN OF STORM`,
      icon: 'refit',
      refit,
      delta: refit ? { refitId: refit.id } : {},
    },
  ];
}

export function applyTurnaround(session, choice, refitOffer) {
  const cards = turnaroundCards(session, refitOffer);
  const card = cards.find((c) => c.key === choice) ?? cards[0];
  const costSec = card.costMin * 60;
  session.landfallSec = Math.max(0, (session.landfallSec ?? 0) - costSec);
  session.turnaroundMinutes = (session.turnaroundMinutes ?? 0) + card.costMin;
  session.turnaroundsDone = (session.turnaroundsDone ?? 0) + 1;
  session.turnaroundLog = session.turnaroundLog ?? [];
  session.turnaroundLog.push({ key: card.key, kind: card.kind, costMin: card.costMin, sortieIndex: session.sortieIndex });

  if (card.kind === 'refuel') {
    session.fuelPct = REFUEL_TARGET_PCT;
    session.fuelKg = fuelKgFor(REFUEL_TARGET_PCT);
    session.climbPenaltyFpm = card.delta.climb;
    session.flags.refuels = (session.flags.refuels ?? 0) + 1;
  } else if (card.kind === 'repair') {
    const part = card.delta.part;
    repairPart(session.damage, part, REPAIR_AMOUNT);
    session.climbPenaltyFpm = 0;
    session.flags.repairs = (session.flags.repairs ?? 0) + 1;
    if (part === 'leftFloat') session.flags.repairedFloat = true;
  } else if (card.kind === 'refit' && card.refit) {
    if (!session.refits.includes(card.refit.id)) session.refits.push(card.refit.id);
    session.climbPenaltyFpm = 0;
    session.flags.refitPicks = (session.flags.refitPicks ?? 0) + 1;
  }
  session.airframePct = overallAirframe(session.damage);
  return { card, log: session.turnaroundLog[session.turnaroundLog.length - 1] };
}

export function rerollRefit(session, rng) {
  const costSec = REROLL_COST_MIN * 60;
  session.landfallSec = Math.max(0, (session.landfallSec ?? 0) - costSec);
  session.turnaroundMinutes = (session.turnaroundMinutes ?? 0) + REROLL_COST_MIN;
  session.refitRerolls = (session.refitRerolls ?? 0) + 1;
  return rollRefitOffer(session.refits ?? [], rng, { preferStorm: true });
}

export function turnaroundQuote(session) {
  return mechanicQuote(session);
}
