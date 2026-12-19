// Float, hull and water-landing rules. A bent float pulls the nose left and
// forbids a safe water landing until Chu Tu patches it.

import { damageEffects } from './damageModel.js';

export function floatStatus(damage) {
  const effects = damageEffects(damage);
  const left = damage.leftFloat ?? 100;
  const right = damage.rightFloat ?? 100;
  const hull = damage.hull ?? 100;
  const notes = [];
  if (left < 60) notes.push('floats bent: pulls left, no water landing');
  if (right < 60) notes.push('right float bent: drag and spray');
  if (hull < 50) notes.push('hull leaking: take the strip');
  return {
    left,
    right,
    hull,
    canWaterLand: effects.waterLandingAllowed,
    pullLeftDeg: effects.pullLeftDeg,
    notes,
  };
}

export function floatLine(damage) {
  const left = Math.round(damage.leftFloat ?? 100);
  if (left < 60) return { label: `LEFT FLOAT ${left}%`, detail: 'floats bent: pulls left, no water landing', color: '#d9432f' };
  if ((damage.hull ?? 100) < 70) return { label: `HULL ${Math.round(damage.hull)}%`, detail: 'hull weeping at the chine', color: '#ffb23e' };
  return { label: `LEFT FLOAT ${left}%`, detail: 'floats sound: water landings cleared', color: '#3f9a6a' };
}

export function hullLine(damage) {
  const hull = Math.round(damage.hull ?? 100);
  if (hull < 70) return { label: `HULL ${hull}%`, detail: 'hull weeping at the chine', color: '#ffb23e' };
  return { label: `HULL ${hull}%`, detail: 'hull sound', color: '#3f9a6a' };
}

export function waterLandingAllowed(damage, surface) {
  if (surface !== 'water') return true;
  const effects = damageEffects(damage);
  return effects.waterLandingAllowed;
}

export function floatDamageOnTouchdown(damage, touchdown, grade) {
  // Hard water touchdowns bend floats and strain the hull.
  const sink = touchdown.sinkFpm ?? 0;
  if (sink > 500) {
    const amount = Math.min(25, Math.round((sink - 500) / 18));
    return { leftFloat: amount, hull: Math.round(amount * 0.7) };
  }
  if (touchdown.surface === 'water' && touchdown.gearDown) {
    return { leftFloat: 12, hull: 8, gear: 6 };
  }
  return {};
}
