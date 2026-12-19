// Throttle discipline: thrust, drag, cruise band and fuel burn all come from the
// lever position, flap setting, hull/gear drag and engine health.

export const THROTTLE_BANDS = [
  { id: 'low', name: 'LOW', from: 0, to: 0.18, color: '#d9432f' },
  { id: 'best', name: 'BEST RANGE', from: 0.18, to: 0.36, color: '#3f9a6a' },
  { id: 'cruise', name: 'CRUISE', from: 0.36, to: 0.62, color: '#ffb23e' },
  { id: 'high', name: 'HIGH', from: 0.62, to: 1.01, color: '#ff7a2f' },
];

export function targetSpeedKt(throttle, flaps = 0, gearDown = false, mods = {}, dragKt = 0) {
  return 56 + throttle * 112 + (mods.speedAdd ?? 0) - flaps * 5 - (gearDown ? 2 : 0) - dragKt;
}

export function throttleBand(throttle) {
  const t = Math.max(0, Math.min(1, throttle));
  return THROTTLE_BANDS.find((b) => t >= b.from && t < b.to) ?? THROTTLE_BANDS[THROTTLE_BANDS.length - 1];
}

export function throttlePct(throttle) {
  return Math.round(Math.max(0, Math.min(1, throttle)) * 100);
}

export function burnKgPerMin(throttle, mods = {}) {
  const t = Math.max(0, Math.min(1, throttle));
  return 2.35 * (0.35 + t * 1.32) * (mods.fuelBurnMult ?? 1);
}

export function throttleEfficiency(throttle) {
  const band = throttleBand(throttle);
  if (band.id === 'best') return 1;
  if (band.id === 'cruise') return 0.86;
  if (band.id === 'low') return 0.72;
  return 0.64;
}

export function throttleAdvice(state) {
  const band = throttleBand(state.throttle);
  if (band.id === 'best') return 'BEST RANGE - hold this lever';
  if (band.id === 'low') return 'TOO SLOW - ease the lever forward';
  if (band.id === 'high') return 'HIGH BURN - you are drinking the tanks';
  return 'CRUISE - fine for now, lean it back for range';
}

export function leverYForThrottle(rect, throttle) {
  const top = rect.y + 6;
  const bottom = rect.y + rect.h - 6;
  return bottom - Math.max(0, Math.min(1, throttle)) * (bottom - top);
}

export function throttleForLeverY(rect, y) {
  const top = rect.y + 6;
  const bottom = rect.y + rect.h - 6;
  return Math.max(0, Math.min(1, (bottom - y) / (bottom - top)));
}
