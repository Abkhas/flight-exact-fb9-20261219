// LEAP A: the three storm fronts are simulated moving systems, not a backdrop.
// Each front carries a wall distance behind the aircraft, a closing speed, a gust
// spectrum, rain density, lightning rate, downdraught field and boundary wind shear.

export const FRONTS = [
  {
    id: 'outer',
    name: 'THE OUTER BAND',
    icon: 'cloud',
    color: '#5b9fb0',
    phases: [
      { name: 'LOW CLOUD', gustMean: 12, gustDelta: 5, wallNm: 9.5, rain: 0.34, lightning: 0.10, downdraught: 110, shearKt: 6, swellM: 0.8 },
      { name: 'LOW CLOUD', gustMean: 17, gustDelta: 7, wallNm: 7.6, rain: 0.48, lightning: 0.18, downdraught: 190, shearKt: 8, swellM: 1.0 },
      { name: 'RAIN BAND', gustMean: 22, gustDelta: 9, wallNm: 5.8, rain: 0.64, lightning: 0.32, downdraught: 260, shearKt: 11, swellM: 1.4 },
    ],
  },
  {
    id: 'gust',
    name: 'THE GUST FRONT',
    icon: 'gust',
    color: '#e0a24a',
    phases: [
      { name: 'SHELF CLOUD', gustMean: 20, gustDelta: 9, wallNm: 5.4, rain: 0.58, lightning: 0.28, downdraught: 240, shearKt: 12, swellM: 1.5 },
      { name: 'GUST FRONT', gustMean: 25, gustDelta: 11, wallNm: 4.2, rain: 0.70, lightning: 0.38, downdraught: 310, shearKt: 15, swellM: 1.9 },
      { name: 'GUST FRONT', gustMean: 28, gustDelta: 12, wallNm: 3.4, rain: 0.78, lightning: 0.46, downdraught: 360, shearKt: 18, swellM: 2.2 },
    ],
  },
  {
    id: 'eyewall',
    name: 'THE EYEWALL',
    icon: 'eyewall',
    color: '#ff8a3d',
    phases: [
      { name: 'RAIN CURTAIN', gustMean: 26, gustDelta: 10, wallNm: 5.0, rain: 0.76, lightning: 0.42, downdraught: 330, shearKt: 16, swellM: 2.0 },
      { name: 'THE WALL', gustMean: 30, gustDelta: 12, wallNm: 3.6, rain: 0.86, lightning: 0.56, downdraught: 390, shearKt: 19, swellM: 2.3 },
      { name: 'THE WALL', gustMean: 32, gustDelta: 13, wallNm: 2.8, rain: 0.94, lightning: 0.68, downdraught: 440, shearKt: 22, swellM: 2.6 },
    ],
  },
];

export function frontByIndex(index) {
  return FRONTS[Math.max(0, Math.min(FRONTS.length - 1, index))];
}

export function frontCount() {
  return FRONTS.length;
}

export function frontPhaseData(frontIndex, phase) {
  const front = frontByIndex(frontIndex);
  return front.phases[Math.max(0, Math.min(2, phase - 1))];
}

export function frontLabel(frontIndex, phase) {
  const front = frontByIndex(frontIndex);
  const p = frontPhaseData(frontIndex, phase);
  return {
    frontName: front.name,
    frontIcon: front.icon,
    phaseLabel: `PHASE ${phase}/3 ${p.name}`,
    gustMean: p.gustMean,
    gustDelta: p.gustDelta,
    wallNm: p.wallNm,
    rain: p.rain,
    lightning: p.lightning,
    downdraught: p.downdraught,
    shearKt: p.shearKt,
    swellM: p.swellM,
  };
}

/** Build the live front system for a sortie. wallNm is the distance of the wall behind. */
export function createFrontSystem(sortie, landfallSec, opts = {}) {
  const phase = frontPhaseData(sortie.frontIndex, sortie.phase);
  const wallNm = opts.wallNm ?? phase.wallNm;
  const clock = Math.max(30, landfallSec);
  const closureRate = wallNm / clock; // NM per second: the wall reaches zero at landfall
  return {
    frontIndex: sortie.frontIndex,
    phase: sortie.phase,
    wallNm,
    initialWallNm: wallNm,
    closureRate,
    closingKt: closureRate * 3600,
    gustMean: phase.gustMean,
    gustDelta: phase.gustDelta,
    rain: phase.rain,
    lightning: phase.lightning,
    downdraught: phase.downdraught,
    shearKt: phase.shearKt,
    swellM: phase.swellM,
    time: 0,
    gustNow: phase.gustMean,
    shearSign: 1,
    gustFloor: opts.gustFloor ?? 1,
    warnings: [],
  };
}

/** Distance of the wall behind the aircraft, in nautical miles. */
export function frontPositionNm(system) {
  return Math.max(0, system.wallNm);
}

/** NM per second at which the wall closes on the aircraft. */
export function wallClosureRate(system) {
  return system.closureRate * (system.gustFloor ?? 1);
}

/** Advance the moving boundary and gust spectrum by dt seconds. */
export function advanceFront(system, dt) {
  system.time += dt;
  system.wallNm = Math.max(0, system.wallNm - wallClosureRate(system) * dt);
  const wobble = Math.sin(system.time * 0.31) * 0.5 + Math.sin(system.time * 0.77 + 1.3) * 0.3;
  system.gustNow = Math.max(4, system.gustMean + system.gustDelta * wobble);
  // The shear sign flips as the boundary passes the aircraft.
  const boundary = system.wallNm - 1.2;
  system.shearSign = boundary > 0 ? 1 : -1;
  return system;
}

/** Wind shear across the front boundary: returns crosswind component in knots. */
export function shearAcrossBoundary(system, runwayHeadingDeg = 0, windDirDeg = 310) {
  const delta = ((windDirDeg - runwayHeadingDeg + 540) % 360) - 180;
  const base = Math.sin((delta * Math.PI) / 180) * system.gustNow * 0.62;
  const boundaryDistance = Math.abs(system.wallNm - 1.2);
  const boundaryBoost = Math.exp(-boundaryDistance * 1.8) * system.shearKt * system.shearSign;
  return base + boundaryBoost;
}

/** Runway wind callout: crosswind and headwind components in knots. */
export function runwayWind(system, runwayHeadingDeg, windDirDeg = 310) {
  const delta = ((windDirDeg - runwayHeadingDeg + 540) % 360) - 180;
  const rad = (delta * Math.PI) / 180;
  const xwind = Math.round(Math.sin(rad) * system.gustNow);
  const head = Math.round(Math.cos(rad) * system.gustNow);
  return { xwindKt: xwind, headKt: head, windDirDeg, gustKt: Math.round(system.gustNow) };
}

/** Three-front ETA forecast for the chart card: arrival times in minutes/seconds. */
export function frontForecast(system, landfallSec) {
  const current = frontByIndex(system.frontIndex);
  const rows = [];
  for (let i = 0; i < FRONTS.length; i += 1) {
    const f = FRONTS[i];
    let etaSec;
    if (i < system.frontIndex) etaSec = 0;
    else if (i === system.frontIndex) etaSec = Math.max(0, landfallSec);
    else etaSec = Math.max(0, landfallSec + (i - system.frontIndex) * 14 * 60);
    rows.push({
      id: f.id,
      name: f.name,
      short: i === 0 ? 'OUTER' : i === 1 ? 'GUST' : 'EYEWALL',
      icon: f.icon,
      color: f.color,
      etaSec,
      current: i === system.frontIndex,
      passed: i < system.frontIndex,
    });
  }
  return rows;
}

/** Front progress track: three front icons and the anchor (landfall) marker. */
export function frontTrack(system) {
  return FRONTS.map((f, i) => ({
    id: f.id,
    icon: f.icon,
    name: f.name,
    reached: i <= system.frontIndex,
    current: i === system.frontIndex,
  }));
}

export function formatEta(sec) {
  const s = Math.max(0, Math.ceil(sec));
  if (s >= 60) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return `0:${String(s).padStart(2, '0')}`;
}
