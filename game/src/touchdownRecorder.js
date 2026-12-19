// Flight recorder: samples altitude, speed, heading, bank, vertical speed and
// position every tick, plus named event markers. The debrief graph plots these
// samples directly; nothing on the graph is decorative.

export function createRecorder() {
  return {
    samples: [],
    events: [],
    maxAlt: 0,
    maxSpeed: 0,
    startedAt: 0,
    touchdown: null,
  };
}

export function recordSample(rec, state, t) {
  const sample = {
    t,
    alt: Math.max(0, Math.round(state.alt)),
    speed: Math.round(state.ias ?? state.speed),
    heading: Math.round(state.heading),
    bank: Math.round(state.bank),
    vsFpm: Math.round(state.vsFpm ?? 0),
    s: state.s,
    lat: state.lat,
    throttle: state.throttle,
    fuelPct: state.fuelPct,
  };
  rec.samples.push(sample);
  if (sample.alt > rec.maxAlt) rec.maxAlt = sample.alt;
  if (sample.speed > rec.maxSpeed) rec.maxSpeed = sample.speed;
  return sample;
}

export function recordEvent(rec, type, label, t, data = {}) {
  const event = { type, label, t, ...data };
  rec.events.push(event);
  return event;
}

export function recorderGraphData(rec, width, height, opts = {}) {
  const samples = rec.samples;
  const axisMaxAlt = opts.axisMaxAlt ?? Math.max(720, Math.ceil((rec.maxAlt + 20) / 100) * 100);
  const axisMaxSpeed = opts.axisMaxSpeed ?? Math.max(116, Math.ceil((rec.maxSpeed + 10) / 10) * 10);
  if (samples.length === 0) {
    return { altPoints: [], speedPoints: [], events: [], axisMaxAlt, axisMaxSpeed, tMin: 0, tMax: 1 };
  }
  const tMin = samples[0].t;
  const tMax = samples[samples.length - 1].t || tMin + 1;
  const span = Math.max(0.001, tMax - tMin);
  const mapX = (t) => ((t - tMin) / span) * width;
  const mapAlt = (alt) => height - Math.max(0, Math.min(1, alt / axisMaxAlt)) * height;
  const mapSpeed = (speed) => height - Math.max(0, Math.min(1, speed / axisMaxSpeed)) * height;
  return {
    altPoints: samples.map((s) => ({ x: mapX(s.t), y: mapAlt(s.alt), t: s.t, value: s.alt })),
    speedPoints: samples.map((s) => ({ x: mapX(s.t), y: mapSpeed(s.speed), t: s.t, value: s.speed })),
    events: rec.events.map((e) => ({ ...e, x: mapX(e.t), y: e.alt != null ? mapAlt(e.alt) : null })),
    axisMaxAlt,
    axisMaxSpeed,
    tMin,
    tMax,
  };
}

export function lastTouchdownEvent(rec) {
  for (let i = rec.events.length - 1; i >= 0; i -= 1) {
    if (rec.events[i].type === 'touchdown') return rec.events[i];
  }
  return rec.touchdown;
}

export function recorderSummary(rec) {
  return {
    samples: rec.samples.length,
    events: rec.events.length,
    maxAlt: rec.maxAlt,
    maxSpeed: rec.maxSpeed,
    duration: rec.samples.length ? rec.samples[rec.samples.length - 1].t - rec.samples[0].t : 0,
  };
}

export function sampleAt(rec, t) {
  if (!rec.samples.length) return null;
  let best = rec.samples[0];
  for (const s of rec.samples) {
    if (Math.abs(s.t - t) < Math.abs(best.t - t)) best = s;
  }
  return best;
}
