// Stall speed, buffet intensity and overspeed shake. Authority scales with airspeed.

export function stallSpeedKt(flaps = 0, weightFactor = 1) {
  return 52 - flaps * 2 + (weightFactor - 1) * 4;
}

export function isStalled(ias, flaps = 0, weightFactor = 1) {
  return ias < stallSpeedKt(flaps, weightFactor);
}

export function buffetIntensity(ias, flaps = 0, weightFactor = 1) {
  const stall = stallSpeedKt(flaps, weightFactor);
  if (ias >= stall) return 0;
  return Math.max(0, Math.min(1, (stall - ias) / 9));
}

export function overspeedShake(ias) {
  if (ias <= 135) return 0;
  return Math.max(0, Math.min(1, (ias - 135) / 22));
}

export function controlAuthority(ias) {
  // 1.0 at cruise; falls off below 60 kt and above 150 kt.
  if (ias < 60) return Math.max(0.25, ias / 60);
  if (ias > 150) return Math.max(0.45, 1 - (ias - 150) / 120);
  return 1;
}

export function stallWarningText(ias, flaps = 0) {
  const stall = stallSpeedKt(flaps);
  if (ias >= stall) return null;
  return `STALL - ${Math.round(ias)} KT BELOW ${Math.round(stall)} KT`;
}
