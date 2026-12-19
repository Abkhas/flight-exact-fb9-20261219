// Tune the scripted final approach so the recorded touchdown reads 176 fpm,
// 52 kt, 1.7 m off centreline and 3 deg crab.
import { sortieByIndex } from '../game/src/sortieBoard.js';
import { createFlightState, stepFlight } from '../game/src/flightModel.js';
import { gradeLanding } from '../game/src/landingGrader.js';
import { createRecorder, recordSample } from '../game/src/touchdownRecorder.js';

const sortie = sortieByIndex(8);
const dt = 1 / 30;

function run(opts) {
  const { startLat, startS, alt, speed, pitchDive, pitchFlare, flareAlt, throttle, heading, maxT } = opts;
  const flight = createFlightState(sortie, {
    s: startS,
    lat: startLat,
    alt,
    speed,
    ias: speed,
    heading,
    bank: 0,
    pitch: pitchDive,
    throttle,
    flaps: 2,
    gearDown: false,
  });
  const rec = createRecorder();
  let t = 0;
  let nextSample = 0;
  let touchdown = null;
  while (t < (maxT ?? 120)) {
    const pitchInput = flight.alt > flareAlt ? -1 : pitchFlare / 10;
    const input = { pitch: pitchInput, roll: 0, throttleDelta: 0, throttleAbs: throttle };
    const env = { sortie, mods: {}, gust: null, downdraughtFpm: 0, climbPenaltyFpm: 0, dragKt: 0, weightFactor: 1 };
    const ev = stepFlight(flight, input, dt, env);
    t += dt;
    flight.time = t;
    if (t >= nextSample) {
      recordSample(rec, flight, t);
      nextSample += 1;
    }
    if (ev.touchdown) {
      touchdown = ev.touchdown;
      recordSample(rec, flight, t);
      break;
    }
    if (ev.crash || ev.missed) break;
  }
  return { flight, rec, touchdown, t };
}

const base = { startS: sortie.courseLength - 1.0, alt: 720, speed: 116, pitchDive: -6, flareAlt: 48, throttle: 0.05, heading: sortie.courseHeading + 3, maxT: 140 };
for (let pf = -3.05; pf <= -2.65; pf += 0.05) {
  const r = run({ ...base, startLat: -0.03, pitchFlare: pf });
  if (r.touchdown) console.log('pf', pf.toFixed(2), 'sink', r.touchdown.sinkFpm.toFixed(1), 'spd', r.touchdown.speedKt.toFixed(1), 'off', r.touchdown.offsetM.toFixed(2), 't', r.t.toFixed(1));
  else console.log('pf', pf.toFixed(2), 'no touchdown');
}
let best = null;
for (let lat = -0.08; lat <= -0.02; lat += 0.00005) {
  const r = run({ ...base, pitchFlare: -2.67, startLat: lat });
  if (!r.touchdown) continue;
  const err = Math.abs(r.touchdown.offsetM - 1.7);
  if (!best || err < best.err) best = { ...r, err, startLat: lat };
}
console.log('best lat', best?.startLat, 'best lat for 1.7m', best?.touchdown, 't', best?.t, 'maxAlt', best?.rec.maxAlt, 'maxSpeed', best?.rec.maxSpeed);
if (best) {
  const g = gradeLanding(best.touchdown, sortie, { swellM: 1 });
  console.log('grade', g.grade, g.label, g.sinkFpm, g.speedKt, g.offsetM, g.crabDeg, 'samples', best.rec.samples.length);
}
