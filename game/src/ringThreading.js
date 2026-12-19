// Target rings along the course. A ring threaded inside its speed band pays
// 750 x ladder multiplier (6000 at ON RAILS x8) and climbs the discipline ladder.

import { registerGood, breakStreak, ladderState } from './disciplineLadder.js';

export const RING_BASE_POINTS = 750;

export function createRings(sortie, rng) {
  const rings = [];
  const n = sortie.ringCount;
  for (let i = 0; i < n; i += 1) {
    const s = sortie.courseLength * (0.1 + (i / Math.max(1, n)) * 0.84) + rng.range(-0.035, 0.035);
    rings.push({
      id: `ring-${i + 1}`,
      index: i + 1,
      s: Math.max(0.08, Math.min(sortie.courseLength - 0.1, s)),
      lat: rng.range(-0.075, 0.075),
      radiusNm: 0.08,
      gateLow: 72,
      gateHigh: 84,
      threaded: false,
      missed: false,
      award: 0,
      onSpeed: false,
    });
  }
  return rings.sort((a, b) => a.s - b.s).map((r, i) => ({ ...r, index: i + 1, id: `ring-${i + 1}` }));
}

export function ringDistanceM(ring, state) {
  return Math.max(0, Math.round((ring.s - state.s) * 1852));
}

function resolveRing(ring, state, ladder, forced = false) {
  const dist = Math.abs(state.lat - ring.lat);
  const onSpeed = state.ias >= ring.gateLow && state.ias <= ring.gateHigh;
  const aligned = dist <= ring.radiusNm;
  if (onSpeed && (aligned || forced)) {
    const mult = ladderState(ladder).mult;
    const award = RING_BASE_POINTS * mult;
    ring.threaded = true;
    ring.onSpeed = true;
    ring.award = award;
    registerGood(ladder, { ring: true });
    return {
      type: 'ring',
      good: true,
      ring,
      points: award,
      label: `+${award}`,
      detail: 'ON SPEED',
      ladder: ladderState(ladder),
    };
  }
  ring.missed = true;
  ring.onSpeed = onSpeed;
  breakStreak(ladder, onSpeed ? 'ring off line' : 'ring off speed');
  return {
    type: 'ring',
    good: false,
    ring,
    points: 0,
    label: onSpeed ? 'RING OFF LINE' : 'RING OFF SPEED',
    detail: onSpeed ? `OFF LINE ${Math.round(dist * 1852)} M` : `${Math.round(state.ias)} KT - GATE ${ring.gateLow}-${ring.gateHigh}`,
    ladder: ladderState(ladder),
  };
}

/** Resolve every ring whose plane the aircraft has just crossed. */
export function checkRings(state, rings, ladder) {
  const events = [];
  for (const ring of rings) {
    if (ring.threaded || ring.missed) continue;
    if (state.s >= ring.s) events.push(resolveRing(ring, state, ladder));
  }
  return events;
}

/** SPACE context action: thread the nearest ring if it is close and on speed. */
export function threadNearestRing(state, rings, ladder) {
  let best = null;
  let bestDs = Infinity;
  for (const ring of rings) {
    if (ring.threaded || ring.missed) continue;
    const ds = ring.s - state.s;
    if (ds > -0.05 && ds < 0.18 && ds < bestDs) {
      best = ring;
      bestDs = ds;
    }
  }
  if (!best) return null;
  const onSpeed = state.ias >= best.gateLow && state.ias <= best.gateHigh;
  const aligned = Math.abs(state.lat - best.lat) <= best.radiusNm * 1.6;
  if (!onSpeed || !aligned) {
    return {
      type: 'ring',
      good: false,
      ring: best,
      points: 0,
      label: !onSpeed ? 'RING OFF SPEED' : 'RING OFF LINE',
      detail: !onSpeed ? `${Math.round(state.ias)} KT - GATE ${best.gateLow}-${best.gateHigh}` : 'LINE UP FIRST',
      ladder: ladderState(ladder),
    };
  }
  return resolveRing(best, state, ladder, true);
}

export function nextRing(rings, state) {
  return rings.find((r) => !r.threaded && !r.missed && r.s >= state.s - 0.015) ?? null;
}

export function ringCallout(ring, state, total = null) {
  if (!ring) return null;
  const meters = ringDistanceM(ring, state);
  const onSpeed = state.lastRingOnSpeed || (state.ias >= ring.gateLow && state.ias <= ring.gateHigh);
  return {
    title: `TARGET RING ${ring.index}/${total ?? ring.index}`,
    detail: `GATE ${ring.gateLow}-${ring.gateHigh} KT - ${meters} M`,
    status: onSpeed ? 'ON SPEED check' : `OFF SPEED - ${Math.round(state.ias)} KT`,
    onSpeed,
    meters,
  };
}

export function ringProgress(rings) {
  return { threaded: rings.filter((r) => r.threaded).length, total: rings.length };
}
