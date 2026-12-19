// One local save slot for a run in progress. Storage failures are swallowed so
// the game still plays in private windows.

export const SAVE_KEY = 'ember-wake.save.v1';

export function saveSlot(session) {
  const slot = {
    seed: session.seed,
    sortieIndex: Math.min(8, session.sortieIndex ?? 0),
    landfallSec: session.landfallSec,
    fuelPct: session.fuelPct,
    fuelKg: session.fuelKg,
    damage: session.damage,
    refits: session.refits,
    rescued: session.rescued,
    score: session.completedScore ?? 0,
    results: session.results,
    landingResults: session.landingResults ?? [],
    stats: session.stats,
    flags: session.flags,
    turnaroundMinutes: session.turnaroundMinutes ?? 0,
    totalFlightTimeSec: session.totalFlightTimeSec ?? 0,
    decisionLog: session.decisionLog ?? [],
    turnaroundLog: session.turnaroundLog ?? [],
    best: session.best ?? 0,
    savedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(slot));
  } catch {
    // storage off: the run lasts this visit only
  }
  return slot;
}

export function loadSlot() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const slot = JSON.parse(raw);
    if (!slot || typeof slot.sortieIndex !== 'number') return null;
    return slot;
  } catch {
    return null;
  }
}

export function clearSlot() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function slotSummary(slot) {
  if (!slot) return null;
  const pct = Math.round((slot.sortieIndex / 9) * 100);
  const min = Math.floor((slot.landfallSec ?? 0) / 60);
  return {
    slot: 1,
    pct,
    landfallSec: slot.landfallSec ?? 0,
    label: `SAVE SLOT 1 - ${pct}% - ${min} MIN LEFT`,
  };
}

export function hasSlot() {
  return loadSlot() !== null;
}
