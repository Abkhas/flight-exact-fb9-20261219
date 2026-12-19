// Sea state driven by the front's gust spectrum: swell height, chop, whitecap
// density and wind direction all feed the sea renderer, spray and landing grader.

export function seaStateFor(front, gustKt, time = 0, opts = {}) {
  const gust = Math.max(0, gustKt ?? front?.gustNow ?? 0);
  const baseSwell = opts.swellM ?? front?.swellM ?? 1;
  const swellM = Math.max(0.3, baseSwell * (0.72 + gust / 46) + Math.sin(time * 0.13) * 0.08);
  return {
    swellM,
    waveHeightM: swellM * 0.62,
    whitecapDensity: Math.min(0.95, 0.12 + gust / 48 + (front?.rain ?? 0.3) * 0.25),
    chop: Math.min(1, 0.25 + gust / 42),
    windKt: Math.round(gust),
    windDirDeg: opts.windDirDeg ?? 310,
    gustKt: Math.round(gust),
    rain: front?.rain ?? 0.4,
    seaMix: Math.min(1, 0.25 + gust / 44),
  };
}

/** Animated wave height at a horizontal position, used by the sea renderer. */
export function waveOffset(x, t, state, layer = 0) {
  const amp = 1.2 + state.chop * 4.2 + layer * 1.4;
  return (
    Math.sin(x * 0.055 + t * (1.4 + layer * 0.35)) * amp +
    Math.sin(x * 0.021 - t * 0.8 + layer) * amp * 0.55
  );
}

export function seaStateLabel(state) {
  if (state.swellM >= 2.2) return 'HEAVY SWELL';
  if (state.swellM >= 1.5) return 'ROUGH';
  if (state.swellM >= 0.9) return 'MODERATE';
  return 'CALM';
}
