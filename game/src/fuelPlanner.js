// Fuel planning: usable tank, burn per minute, range, endurance and bingo fuel.
// The live game uses one tank model; staged shots pass explicit display values.

import { TANK_KG, BINGO_RESERVE_MIN } from './config.js';
import { burnKgPerMin } from './throttleDiscipline.js';

export const USABLE_TANK_KG = TANK_KG;

export function fuelKgFor(pct, opts = {}) {
  if (opts.fuelKg != null) return opts.fuelKg;
  return Math.round(Math.max(0, Math.min(1, pct)) * USABLE_TANK_KG);
}

export function fuelPctFor(kg) {
  return Math.max(0, Math.min(1, kg / USABLE_TANK_KG));
}

export function refuelGainKg(pct) {
  return Math.round(Math.max(0, 0.95 - pct) * USABLE_TANK_KG);
}

export function fuelBurnKgPerMin(state, mods = {}) {
  return burnKgPerMin(state.throttle, mods);
}

export function rangeNm(fuelKg, speedKt, burnPerMin) {
  if (burnPerMin <= 0) return 0;
  const hours = fuelKg / burnPerMin / 60;
  return speedKt * hours;
}

export function enduranceMin(fuelKg, burnPerMin) {
  if (burnPerMin <= 0) return 0;
  return fuelKg / burnPerMin;
}

export function bingoFuelKg(distanceNm, speedKt, burnPerMin, reserveMin = BINGO_RESERVE_MIN) {
  const flightMin = (distanceNm / Math.max(1, speedKt)) * 60;
  return Math.round((flightMin + reserveMin) * burnPerMin);
}

export function fuelStateFor(state, mods = {}) {
  const burn = fuelBurnKgPerMin(state, mods);
  const fuelKg = state.fuelKg ?? fuelKgFor(state.fuelPct ?? 0);
  const range = state.rangeNm ?? rangeNm(fuelKg, state.ias || state.speed, burn);
  const endurance = state.enduranceMin ?? enduranceMin(fuelKg, burn);
  const bingo = state.bingoKg ?? bingoFuelKg(state.distanceToRunwayNm ?? 0.7, state.ias || state.speed, burn);
  return {
    fuelPct: state.fuelPct ?? fuelPctFor(fuelKg),
    fuelKg,
    burnPerMin: burn,
    rangeNm: range,
    enduranceMin: endurance,
    bingoKg: bingo,
    inReach: fuelKg >= bingo || state.runwayInReach !== false,
  };
}

export function consumeFuel(state, dt, mods = {}) {
  const burn = fuelBurnKgPerMin(state, mods);
  const used = (burn * dt) / 60;
  if (state.fuelKg != null) {
    state.fuelKg = Math.max(0, state.fuelKg - used);
    state.fuelPct = fuelPctFor(state.fuelKg);
  } else if (state.fuelPct != null) {
    state.fuelPct = Math.max(0, state.fuelPct - used / USABLE_TANK_KG);
    state.fuelKg = fuelKgFor(state.fuelPct);
  }
  return used;
}

export function fuelLow(fuelPct) {
  return fuelPct <= 0.15;
}

export function fuelDisplay(fuelState, opts = {}) {
  return {
    pct: Math.round((opts.fuelPct ?? fuelState.fuelPct) * 100),
    kg: Math.round(opts.fuelKg ?? fuelState.fuelKg),
    range: (opts.rangeNm ?? fuelState.rangeNm).toFixed(1),
    endurance: Math.round(opts.enduranceMin ?? fuelState.enduranceMin),
    bingoKg: Math.round(opts.bingoKg ?? fuelState.bingoKg),
    inReach: opts.inReach ?? fuelState.inReach,
  };
}
