// Chase camera: lags bank and pitch smoothly, carries a little shake from stall,
// overspeed and gust, and returns the screen transform for the flying boat.

const rad = (d) => (d * Math.PI) / 180;

export function chaseCameraState(flight, t = 0) {
  const bank = flight.bank ?? 0;
  const pitch = flight.pitch ?? 0;
  const shake = (flight.shake ?? 0) * 3 + Math.min(1.2, (flight.gustKt ?? 0) * 0.025);
  return {
    bankLag: bank * 0.28,
    pitchLag: pitch * 0.22,
    horizonRoll: -bank * 0.16,
    horizonShift: pitch * 2.2 + (flight.vsFpm ?? 0) * 0.006,
    shake,
    zoom: 1 + Math.min(0.08, (flight.speed ?? 90) / 1400),
    t,
  };
}

export function cameraShakeOffset(camera, t) {
  const s = camera.shake;
  if (s <= 0.01) return { x: 0, y: 0 };
  return {
    x: Math.sin(t * 47.3) * s * 1.5 + Math.sin(t * 31.1) * s * 0.8,
    y: Math.cos(t * 39.7) * s * 1.2 + Math.sin(t * 23.9) * s * 0.7,
  };
}

export function planeScreenTransform(flight, camera, rect, opts = {}) {
  const shake = cameraShakeOffset(camera, opts.t ?? 0);
  const x = rect.x + rect.w * (opts.xFrac ?? 0.52) + shake.x;
  const y = rect.y + rect.h * (opts.yFrac ?? 0.5) + shake.y - Math.min(26, Math.max(-18, (flight.alt ?? 300) - 300) * 0.04);
  const scale = (opts.scale ?? 1) * camera.zoom;
  // Camera lags the bank: the aircraft rolls a little more than the horizon.
  const rotation = rad((flight.bank ?? 0) - camera.bankLag * 0.35);
  return { x, y, scale, rotation, shake };
}

export function horizonTransform(camera) {
  return { roll: rad(camera.horizonRoll), shiftY: camera.horizonShift };
}
