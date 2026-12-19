// LEAP A: downdraught columns under gust-cell cores. The sink shown on the HUD is
// computed from column strength, distance to the core and the aircraft's own sink state.

import { cellDistanceNm } from './gustCells.js';

export function columnStrength(cell, state) {
  const dist = cellDistanceNm(cell, state);
  const reach = cell.radius * 1.55;
  if (dist >= reach) return 0;
  const x = dist / (cell.radius * 0.82);
  return Math.exp(-x * x);
}

/** Negative feet per minute from all columns under the aircraft. */
export function downdraughtFpmAt(cells, state, front) {
  let total = 0;
  const sinkState = 1 + Math.max(0, Math.min(0.35, -state.vsFpm / 1200));
  for (const cell of cells) {
    const strength = columnStrength(cell, state);
    if (strength > 0.001) total += cell.downdraughtFpm * strength;
  }
  // The front's own downdraught field adds a light background sink.
  const background = -(front?.downdraught ?? 0) * 0.08;
  // Overlapping columns add, but cap the total so a stack of cells stays recoverable.
  return Math.round(Math.max(-680, (total + background) * sinkState));
}

export function downdraughtAt(cells, state, front) {
  const fpm = downdraughtFpmAt(cells, state, front);
  return {
    fpm,
    active: fpm <= -70,
    label: `DOWNDRAUGHT ${fpm} FPM`,
    severity: Math.min(1, Math.abs(fpm) / 500),
  };
}

/** Screen-space column curtains for the scene: x fraction, width, depth. */
export function columnVisuals(cells, state) {
  return cells
    .map((cell) => {
      const ds = cell.s - state.s;
      const dist = cellDistanceNm(cell, state);
      if (ds < -0.05 || ds > 0.75) return null;
      return {
        cell,
        ds,
        dist,
        depth: Math.max(0.05, Math.min(1, ds / 0.75)),
        strength: columnStrength(cell, state),
      };
    })
    .filter(Boolean);
}
