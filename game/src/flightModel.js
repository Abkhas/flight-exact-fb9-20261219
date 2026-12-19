// The flight model: a 2D course coordinate (s along course, lat across it) plus
// altitude, airspeed, bank, pitch and vertical speed. Control authority scales with
// airspeed; gusts change indicated speed and lift; downdraughts and stall sink the hull.

import { targetSpeedKt } from './throttleDiscipline.js';
import { turnRateDegPerSec } from './turnCoordinator.js';
import { stallSpeedKt, isStalled, buffetIntensity, overspeedShake, controlAuthority } from './stallAndBuffet.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

export function placeOnCourse(state, sortie, s, lat = state.lat ?? 0) {
  const ch = rad(sortie.courseHeading);
  const fx = Math.sin(ch);
  const fy = Math.cos(ch);
  const rx = Math.cos(ch);
  const ry = -Math.sin(ch);
  state.s = s;
  state.lat = lat;
  state.x = fx * s + rx * lat;
  state.y = fy * s + ry * lat;
  return state;
}

export function courseCoords(state, sortie) {
  const ch = rad(sortie.courseHeading);
  const fx = Math.sin(ch);
  const fy = Math.cos(ch);
  const rx = Math.cos(ch);
  const ry = -Math.sin(ch);
  return {
    s: state.x * fx + state.y * fy,
    lat: state.x * rx + state.y * ry,
  };
}

export function createFlightState(sortie, opts = {}) {
  const speed = opts.speed ?? sortie.startSpeed;
  const state = {
    sortieId: sortie.id,
    x: 0,
    y: 0,
    s: opts.s ?? 0.06,
    lat: opts.lat ?? 0,
    alt: opts.alt ?? sortie.startAlt,
    speed,
    ias: opts.ias ?? speed,
    heading: opts.heading ?? sortie.courseHeading,
    bank: opts.bank ?? 0,
    pitch: opts.pitch ?? 0,
    throttle: opts.throttle ?? 0.42,
    flaps: opts.flaps ?? 1,
    gearDown: opts.gearDown ?? sortie.surface === 'strip',
    brakes: false,
    vsFpm: opts.vsFpm ?? 0,
    vsRawFpm: opts.vsFpm ?? 0,
    stalled: false,
    overspeed: false,
    buffet: 0,
    shake: 0,
    time: 0,
    onGround: false,
    landed: false,
    crashed: false,
    missed: false,
    touchdown: null,
    crashReason: null,
    yawBias: 0,
    gustSlip: 0,
    gustKt: 0,
    downdraughtFpm: 0,
    lastRingOnSpeed: false,
    cleanTurnTimer: 0,
    flare: 0,
  };
  placeOnCourse(state, sortie, state.s, state.lat);
  return state;
}

export function stepFlight(state, input, dt, env) {
  const events = { stalled: false, overspeed: false, touchdown: null, crash: null, missed: false };
  if (state.landed || state.crashed) return events;
  const sortie = env.sortie;
  const mods = env.mods ?? {};
  const gust = env.gust ?? null;
  const authority = controlAuthority(state.ias);
  const wf = env.weightFactor ?? 1;

  state.time += dt;
  // Throttle lever.
  if (input.throttleAbs != null) {
    state.throttle = clamp(input.throttleAbs, 0, 1);
  } else {
    state.throttle = clamp(state.throttle + (input.throttleDelta ?? 0) * 0.42 * dt, 0, 1);
  }
  state.brakes = Boolean(input.brakes);

  // Bank: A/D roll input, auto-level when released. Authority falls with airspeed.
  const rollInput = clamp(input.roll ?? 0, -1, 1);
  const bankTarget = rollInput * 32 * authority;
  const bankRate = 82 * authority;
  state.bank += clamp(bankTarget - state.bank, -bankRate * dt, bankRate * dt);
  state.bank = clamp(state.bank, -48, 48);

  // Pitch: W climbs, S dives. Auto-level when released.
  const pitchInput = clamp(input.pitch ?? 0, -1, 1);
  let pitchTarget = pitchInput * 10 * authority;
  if (state.stalled) pitchTarget -= 6;
  state.pitch += clamp(pitchTarget - state.pitch, -24 * dt, 24 * dt);
  state.pitch = clamp(state.pitch, -16, 14);
  state.flare = pitchInput > 0.25 && state.alt < 80 ? 1 : 0;

  // Airspeed: throttle target, flap/gear drag, engine health, gust indicated shift.
  const thrustMult = mods.thrustMult ?? 1;
  const dragKt = (env.dragKt ?? 0) + (1 - thrustMult) * 38;
  const target = targetSpeedKt(state.throttle, state.flaps, state.gearDown, mods, dragKt) - (state.stalled ? 3 : 0);
  const spdRate = 9;
  state.speed += clamp(target - state.speed, -14 * dt, spdRate * dt);
  if (state.brakes && state.onGround) state.speed = Math.max(0, state.speed - 22 * dt);
  state.speed = Math.max(0, state.speed);
  const gustIas = gust?.iasDelta ?? 0;
  state.ias = Math.max(0, state.speed + gustIas + (state.stalled ? -5 : 0));
  state.gustKt = gust?.gustKt ?? 0;
  state.gustSlip = (gust?.gustKt ?? 0) * (gust?.side ?? 0) * 0.02;

  // Heading: bank turns the aircraft; asymmetric thrust adds a small yaw bias.
  if (state.onGround) {
    state.heading = (state.heading + rollInput * 28 * dt + 360) % 360;
  } else {
    const turn = turnRateDegPerSec(state.bank, state.ias) * authority;
    state.heading = (state.heading + (turn + state.yawBias) * dt + 360) % 360;
  }

  // Advance across the bay.
  if (!state.onGround) {
    const v = state.speed / 3600; // NM per second
    state.x += Math.sin(rad(state.heading)) * v * dt;
    state.y += Math.cos(rad(state.heading)) * v * dt;
    const c = courseCoords(state, sortie);
    state.s = c.s;
    state.lat = c.lat;
  }

  // Vertical speed: pitch, downdraught, gust lift, weight penalty, stall sink.
  const climbPenalty = env.climbPenaltyFpm ?? 0;
  const rawVs =
    state.speed * 101.27 * Math.sin(rad(state.pitch)) +
    (env.downdraughtFpm ?? 0) +
    (gust?.liftFpm ?? 0) +
    climbPenalty +
    (state.stalled ? -420 : 0);
  state.vsRawFpm = rawVs;
  let vs = rawVs;
  // Ground/water effect on flare: cushions the last 60 ft when reasonably fast and level.
  if (state.alt > 0 && state.alt < 60 && vs < 0) {
    const level = Math.abs(state.bank) < 12 ? 1 : 0.35;
    const fast = state.speed > 55 ? 1 : 0.5;
    const ge = 1 - 0.32 * (1 - state.alt / 60) * level * fast;
    vs *= state.flare ? ge * 0.82 : ge;
  }
  state.vsFpm = vs;
  state.alt += (vs / 60) * dt;

  // Stall, buffet and overspeed.
  state.stalled = isStalled(state.ias, state.flaps, wf);
  state.overspeed = state.ias > 135;
  state.buffet = buffetIntensity(state.ias, state.flaps, wf);
  state.shake = Math.max(state.buffet, overspeedShake(state.ias));
  events.stalled = state.stalled;
  events.overspeed = state.overspeed;

  // Touchdown or ditching.
  if (state.alt <= 0) {
    state.alt = 0;
    const nearLane =
      state.s >= sortie.courseLength - 0.3 &&
      state.s <= sortie.courseLength + 0.2 &&
      Math.abs(state.lat) <= 0.16;
    if (nearLane) {
      const crab = Math.abs((((state.heading - sortie.courseHeading + 540) % 360) - 180));
      state.touchdown = {
        sinkFpm: Math.abs(vs),
        speedKt: state.speed,
        iasKt: state.ias,
        offsetM: Math.abs(state.lat) * 1852,
        crabDeg: crab,
        bankDeg: state.bank,
        pitchDeg: state.pitch,
        gearDown: state.gearDown,
        flaps: state.flaps,
        surface: sortie.surface,
        s: state.s,
        lat: state.lat,
        onLane: true,
      };
      state.landed = true;
      state.onGround = true;
      state.vsFpm = 0;
      events.touchdown = state.touchdown;
    } else {
      state.crashed = true;
      state.crashReason = state.s < sortie.courseLength - 0.3 ? 'ditch' : 'overrun';
      events.crash = state.crashReason;
    }
  }
  if (!state.landed && state.s > sortie.courseLength + 0.55) {
    state.missed = true;
    events.missed = true;
  }
  return events;
}

export function applyGoAround(state, sortie) {
  state.landed = false;
  state.crashed = false;
  state.onGround = false;
  state.touchdown = null;
  state.alt = 320;
  state.speed = Math.max(80, state.speed + 8);
  state.ias = state.speed;
  state.heading = sortie.courseHeading;
  state.bank = 0;
  state.pitch = 2;
  state.vsFpm = 0;
  state.stalled = false;
  state.brakes = false;
  placeOnCourse(state, sortie, Math.max(0.05, sortie.courseLength - 0.78), 0);
  return state;
}

export function flightStatus(state) {
  if (state.crashed) return 'CRASHED';
  if (state.landed) return 'TOUCHDOWN';
  if (state.stalled) return 'STALL';
  if (state.overspeed) return 'OVERSPEED';
  return 'FLYING';
}

export function landingChecklist(state, sortie) {
  const water = sortie.surface === 'water';
  const speedLimit = 80;
  return [
    { label: water ? 'GEAR UP (HULL)' : 'GEAR DOWN', checked: water ? !state.gearDown : state.gearDown },
    { label: 'FLAPS 2', checked: state.flaps === 2 },
    { label: `SPEED UNDER ${speedLimit} KT`, checked: state.ias < speedLimit },
    { label: 'WINGS LEVEL', checked: Math.abs(state.bank) < 8 },
  ];
}

export function touchdownDistance(state, sortie) {
  return (state.s - (sortie.courseLength - 0.3)) * 1852;
}

export { stallSpeedKt };
