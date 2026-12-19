// Touchdown grading from sink rate, speed, centreline offset and crab. S grades
// under 180 fpm are GREASERs; hard landings above 500 fpm bend gear and hull;
// wrong gear or a 950+ fpm arrival is a crash.

export const LANDING_POINTS = { S: 6000, A: 4500, B: 3000, C: 1000, CRASH: 0 };

export function gradeLanding(touchdown, sortie, opts = {}) {
  const sink = Math.abs(touchdown.sinkFpm ?? 0);
  const speed = touchdown.speedKt ?? 0;
  const offset = touchdown.offsetM ?? 0;
  const crab = touchdown.crabDeg ?? 0;
  const bank = Math.abs(touchdown.bankDeg ?? 0);
  const surface = touchdown.surface ?? sortie.surface;
  const gearDown = Boolean(touchdown.gearDown);
  const notes = [];

  const gearWrong = (surface === 'water' && gearDown) || (surface === 'strip' && !gearDown);
  if (gearWrong) notes.push(surface === 'water' ? 'gear down on water' : 'gear up on strip');
  if (sink > 950) notes.push('sink rate above 950 fpm');
  if (speed > 115) notes.push('arrival speed above 115 kt');
  if (bank > 20) notes.push('wing low on touchdown');

  let grade;
  if (gearWrong || sink > 950 || speed > 115 || bank > 20) {
    grade = 'CRASH';
  } else if (sink <= 180 && speed >= 45 && speed <= 65 && offset <= 2.5 && crab <= 5 && bank <= 6) {
    grade = 'S';
  } else if (sink <= 700 && speed <= 90 && offset <= 8 && crab <= 14 && bank <= 15) {
    grade = 'A';
  } else if (sink <= 850 && speed <= 100 && offset <= 12 && crab <= 20) {
    grade = 'B';
  } else {
    grade = 'C';
  }

  const hard = sink > 500;
  let damage = {};
  if (hard) {
    const gearDmg = Math.round((sink - 500) / 8.2);
    const hullDmg = Math.round((sink - 500) / 4.8);
    damage = { gear: gearDmg, hull: hullDmg };
    notes.push(`hard landing at ${Math.round(sink)} fpm`);
  }
  if (grade === 'CRASH') {
    damage = { hull: 100, gear: Math.max(damage.gear ?? 0, 40), leftFloat: 35 };
  }
  if (surface === 'water' && opts.swellM > 2.0 && grade !== 'CRASH') {
    notes.push(`swell ${opts.swellM.toFixed(1)} m - hull strain`);
    damage.hull = (damage.hull ?? 0) + 4;
  }

  const greaser = grade === 'S' && sink <= 180;
  const label =
    grade === 'CRASH'
      ? 'CRASH'
      : greaser
        ? 'GREASER'
        : grade === 'S'
          ? 'SMOOTH'
          : hard
            ? 'HARD LANDING'
            : grade === 'A'
              ? 'GOOD LANDING'
              : grade === 'B'
                ? 'FIRM LANDING'
                : 'ROUGH LANDING';

  return {
    grade,
    label,
    points: LANDING_POINTS[grade] ?? 0,
    greaser,
    hard,
    sinkFpm: Math.round(sink),
    speedKt: Math.round(speed),
    offsetM: Math.round(offset * 10) / 10,
    crabDeg: Math.round(crab),
    bankDeg: Math.round(bank),
    surface,
    gearDown,
    damage,
    notes,
    sortieId: sortie.id,
  };
}

export function touchdownStats(touchdown) {
  return {
    sink: Math.round(touchdown.sinkFpm ?? 0),
    speed: Math.round(touchdown.speedKt ?? 0),
    offCl: Math.round((touchdown.offsetM ?? 0) * 10) / 10,
    crab: Math.round(touchdown.crabDeg ?? 0),
  };
}

export function isOnGlideslope(state, sortie) {
  const remaining = sortie.courseLength - state.s;
  if (remaining <= 0 || remaining > 0.9) return false;
  const idealAlt = remaining * 320; // 3-degree-ish visual glide path for this bay
  return Math.abs(state.alt - idealAlt) < 90 && state.vsFpm > -650 && state.vsFpm < -80;
}

export function glideslopeDeviation(state, sortie) {
  const remaining = Math.max(0, sortie.courseLength - state.s);
  const idealAlt = remaining * 320;
  return Math.round(state.alt - idealAlt);
}

export function landingGradeColor(grade) {
  if (grade === 'S') return '#3f9a6a';
  if (grade === 'A') return '#ffb23e';
  if (grade === 'B') return '#ff8a1f';
  return '#d9432f';
}
