// LEAP A: gust cells are moving rain shafts ahead of the aircraft. Each cell has a
// position on the course, a core radius, a gust strength, a downdraught column and
// a clean-threading test: bank into the gust with the ball centred and it pays.

import { createRng } from './seededRandom.js';

export function createGustCells(sortie, rng, front) {
  const cells = [];
  const count = Math.max(3, Math.round(sortie.courseLength * 1.3));
  for (let i = 0; i < count; i += 1) {
    const s = sortie.courseLength * (0.16 + (i / count) * 0.72) + rng.range(-0.08, 0.08);
    const lat = rng.range(-0.1, 0.1);
    const radius = rng.range(0.09, 0.15);
    const strengthKt = front.gustDelta * rng.range(0.85, 1.35) + 6;
    cells.push({
      id: `cell-${i + 1}`,
      s: Math.max(0.15, Math.min(sortie.courseLength - 0.55, s)),
      lat,
      radius,
      strengthKt,
      downdraughtFpm: -Math.round(front.downdraught * rng.range(0.65, 1.15)),
      rain: Math.min(1, front.rain + rng.range(-0.08, 0.12)),
      label: `CELL ${i + 1}`,
      cleanThreaded: false,
      warned: false,
      seen: false,
    });
  }
  return cells;
}

export function spawnCellAhead(cells, state, sortie, rng, front) {
  if (state.s > sortie.courseLength - 0.75 || cells.length >= 10) return null;
  const ahead = cells.filter((c) => c.s > state.s + 0.15 && c.s < sortie.courseLength - 0.5);
  if (ahead.length >= 2) return null;
  const s = Math.min(sortie.courseLength - 0.55, state.s + rng.range(0.55, 0.95));
  if (cells.some((c) => Math.abs(c.s - s) < 0.22)) return null;
  const cell = {
    id: `cell-${cells.length + 1}`,
    s,
    lat: rng.range(-0.11, 0.11),
    radius: rng.range(0.09, 0.15),
    strengthKt: front.gustDelta * rng.range(0.85, 1.35) + 6,
    downdraughtFpm: -Math.round(front.downdraught * rng.range(0.65, 1.15)),
    rain: Math.min(1, front.rain + rng.range(-0.08, 0.12)),
    label: `CELL ${cells.length + 1}`,
    cleanThreaded: false,
    warned: false,
    seen: false,
  };
  cells.push(cell);
  return cell;
}

export function cellDistanceNm(cell, state) {
  const ds = cell.s - state.s;
  const dl = (cell.lat - state.lat) * 1.35;
  return Math.hypot(ds, dl);
}

/** Gust force at the aircraft, in knots, and its effect on indicated speed and lift. */
export function gustAt(cells, state, front, mods = {}) {
  let best = null;
  let bestCore = 0;
  for (const cell of cells) {
    const dist = cellDistanceNm(cell, state);
    if (dist < cell.radius) {
      const core = Math.max(0, 1 - dist / cell.radius);
      if (core > bestCore) {
        bestCore = core;
        best = cell;
      }
    }
  }
  if (!best) {
    return {
      gustKt: 0,
      iasDelta: 0,
      inCore: false,
      core: 0,
      cell: null,
      side: 0,
      clean: false,
      liftFpm: 0,
      penaltyFpm: 0,
      label: '',
    };
  }
  const gustMult = mods.gustMult ?? 1;
  const gustKt = best.strengthKt * bestCore * gustMult;
  const side = Math.sign(best.lat - state.lat) || 1;
  const bankInto = state.bank * side > 0 && Math.abs(state.bank) >= 8;
  const onSpeed = state.ias >= 68 && state.ias <= 100;
  const clean = bestCore > 0.22 && bankInto && onSpeed;
  const lowSpeedLevel = Math.abs(state.bank) < 6 && state.ias < 78;
  const liftFpm = clean ? Math.round(gustKt * 3.2) : lowSpeedLevel ? -Math.round(gustKt * 10) : -Math.round(gustKt * 4.5);
  const iasDelta = gustKt * 0.32 * (clean ? 0.55 : 1);
  return {
    gustKt,
    iasDelta,
    inCore: true,
    core: bestCore,
    cell: best,
    side,
    clean,
    liftFpm,
    penaltyFpm: clean ? 0 : lowSpeedLevel ? Math.round(gustKt * 10) : Math.round(gustKt * 4.5),
    label: best.label,
  };
}

/** The next cell ahead, with ETA in seconds at current ground speed. */
export function nextCellAhead(cells, state) {
  let best = null;
  let bestDs = Infinity;
  for (const cell of cells) {
    const ds = cell.s - state.s;
    if (ds > -0.02 && ds < bestDs) {
      bestDs = ds;
      best = cell;
    }
  }
  if (!best) return null;
  const speedNmPerSec = Math.max(0.012, state.speed / 3600);
  return { cell: best, ds: bestDs, etaSec: Math.max(0, bestDs / speedNmPerSec) };
}

/** Radio warning when a cell will arrive inside leadSec seconds. */
export function gustWarning(cells, state, leadSec = 20) {
  const next = nextCellAhead(cells, state);
  if (!next || next.ds < 0.02 || next.etaSec > leadSec) return null;
  if (next.cell.warned) return null;
  next.cell.warned = true;
  const gust = Math.round(next.cell.strengthKt);
  return {
    cell: next.cell,
    etaSec: next.etaSec,
    gustKt: gust,
    text: `Cell over the Narrows, gusting ${gust}. Bank into it or go around.`,
  };
}

/** Cells ahead of the aircraft for the scene, ordered far to near. */
export function cellShaftsForScene(cells, state, front, sightMult = 1) {
  return cells
    .filter((c) => c.s > state.s - 0.05 && c.s < state.s + 0.9 * sightMult)
    .map((c) => ({
      ...c,
      ds: c.s - state.s,
      relLat: c.lat - state.lat,
      depth: Math.max(0.05, Math.min(1, (c.s - state.s) / 0.9)),
    }))
    .sort((a, b) => b.ds - a.ds);
}

/** A gust cell created for a staged shot, still evaluated by the same functions. */
export function makeCell(spec) {
  return {
    id: spec.id ?? 'cell-shot',
    s: spec.s,
    lat: spec.lat ?? 0,
    radius: spec.radius ?? 0.12,
    strengthKt: spec.strengthKt ?? 38,
    downdraughtFpm: spec.downdraughtFpm ?? -260,
    rain: spec.rain ?? 0.9,
    label: spec.label ?? 'CELL',
    cleanThreaded: spec.cleanThreaded ?? false,
    warned: spec.warned ?? false,
    seen: spec.seen ?? true,
  };
}

export { createRng };
