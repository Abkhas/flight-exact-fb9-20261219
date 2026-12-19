// Airframe damage by part. The overall percentage uses fixed weights chosen so
// the cover state (left float 38, right engine 74) reads 89% and the turnaround
// state (left float 42, hull 71, gear 83) reads 87%.

export const DAMAGE_WEIGHTS = {
  hull: 0.15,
  leftFloat: 0.1,
  rightFloat: 0.15,
  gear: 0.17,
  leftEngine: 0.25,
  rightEngine: 0.18,
};

export const DAMAGE_PARTS = [
  { id: 'hull', label: 'HULL' },
  { id: 'leftFloat', label: 'LEFT FLOAT' },
  { id: 'rightFloat', label: 'RIGHT FLOAT' },
  { id: 'gear', label: 'GEAR' },
  { id: 'leftEngine', label: 'LEFT ENGINE' },
  { id: 'rightEngine', label: 'RIGHT ENGINE' },
];

export function createDamageState(initial = {}) {
  return {
    hull: initial.hull ?? 100,
    leftFloat: initial.leftFloat ?? 100,
    rightFloat: initial.rightFloat ?? 100,
    gear: initial.gear ?? 100,
    leftEngine: initial.leftEngine ?? 100,
    rightEngine: initial.rightEngine ?? 100,
  };
}

export function overallAirframe(damage) {
  let total = 0;
  for (const [part, weight] of Object.entries(DAMAGE_WEIGHTS)) total += (damage[part] ?? 100) * weight;
  return Math.round(total);
}

export function applyDamage(damage, part, amount) {
  if (!(part in damage)) return damage;
  const before = damage[part];
  damage[part] = Math.max(0, Math.min(100, Math.round((damage[part] - amount) * 10) / 10));
  return { part, before, after: damage[part], delta: damage[part] - before };
}

export function repairPart(damage, part, amount) {
  if (!(part in damage)) return damage;
  const before = damage[part];
  damage[part] = Math.max(0, Math.min(100, Math.round((damage[part] + amount) * 10) / 10));
  return { part, before, after: damage[part], delta: damage[part] - before };
}

export function damageEffects(damage) {
  const leftThrust = (damage.leftEngine ?? 100) / 100;
  const rightThrust = (damage.rightEngine ?? 100) / 100;
  const thrustMult = (leftThrust + rightThrust) / 2;
  const rightLoss = Math.round((1 - rightThrust) * 54); // 74% -> 14% thrust down
  const leftLoss = Math.round((1 - leftThrust) * 54);
  const pullLeftDeg = (rightLoss - leftLoss) * 0.055;
  const floatBent = (damage.leftFloat ?? 100) < 60 || (damage.rightFloat ?? 100) < 60;
  const waterLandingAllowed = !floatBent && (damage.hull ?? 100) > 25;
  const dragKt = (1 - thrustMult) * 18 + ((damage.hull ?? 100) < 60 ? 5 : 0);
  return {
    thrustMult,
    rightLossPct: rightLoss,
    leftLossPct: leftLoss,
    pullLeftDeg,
    floatBent,
    waterLandingAllowed,
    dragKt,
    canFly: (damage.hull ?? 100) > 0 && (damage.leftEngine ?? 100) + (damage.rightEngine ?? 100) > 0,
  };
}

export function damageSummary(damage) {
  return DAMAGE_PARTS.map((p) => ({ ...p, value: Math.round(damage[p.id] ?? 100) }));
}

export function damageTint(part, value) {
  if (value >= 85) return '#3f9a6a';
  if (value >= 60) return '#ffb23e';
  return '#d9432f';
}
