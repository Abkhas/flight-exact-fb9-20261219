// Crash and incident investigation: turns a failed flight or a hard landing into
// a plain-language cause and the incident log line shown on the debrief.

export function investigateCrash(state, sortie, reason) {
  const r = reason ?? state.crashReason ?? 'ditch';
  const map = {
    ditch: {
      title: 'DITCHED OFF THE LANE',
      reason: 'The hull touched the sea outside the lit lane.',
      detail: `Lane ${sortie.runway} threshold is at ${sortie.courseLength.toFixed(1)} NM. Touch down inside the lane markers.`,
    },
    overrun: {
      title: 'OVER RAN THE LANE',
      reason: 'The aircraft crossed the end of the lane still flying.',
      detail: 'Cut the throttle, set flaps 2 and flare before the threshold.',
    },
    wall: {
      title: 'CAUGHT BY THE WALL',
      reason: 'The storm wall reached the aircraft before touchdown.',
      detail: 'Turnarounds and slow approaches spend storm minutes. Keep the wall behind you.',
    },
    fuel: {
      title: 'DRY TANKS',
      reason: 'Both engines stopped with no fuel aboard.',
      detail: 'Watch the bingo call and take the straight-in option when the numbers say so.',
    },
    stall: {
      title: 'STALLED ON APPROACH',
      reason: 'Airspeed fell below the stall speed with the nose high.',
      detail: 'Keep the speed above 60 kt until the flare.',
    },
    hard: {
      title: 'HARD LANDING',
      reason: 'The aircraft arrived above the hard-landing limit.',
      detail: 'Go around when the sink rate is over 650 fpm.',
    },
  };
  const item = map[r] ?? map.ditch;
  return {
    ...item,
    reasonCode: r,
    sortieId: sortie.id,
    logLine: `${sortie.name}: ${item.title} - ${item.reason}`,
  };
}

export function incidentLogLine(opts) {
  const {
    sortieName,
    grade = 'A',
    sinkFpm = 640,
    gearBefore = 100,
    gearAfter = 83,
    hullBefore = 100,
    hullAfter = 71,
  } = opts ?? {};
  if (grade === 'CRASH') return `${sortieName}: CRASH at ${sinkFpm} fpm, hull ${hullBefore}%->${hullAfter}%`;
  if (grade === 'S') return `${sortieName}: GREASER at ${sinkFpm} fpm, hull ${hullBefore}%->${hullAfter}%`;
  if (sinkFpm > 500) return `${sortieName}: HARD landing at ${sinkFpm} fpm, gear ${gearBefore}%->${gearAfter}%, hull ${hullBefore}%->${hullAfter}%`;
  return `${sortieName}: ${grade} landing at ${sinkFpm} fpm, gear ${gearBefore}%->${gearAfter}%, hull ${hullBefore}%->${hullAfter}%`;
}

export function buildIncidentLog(results, sortieNameById) {
  const hard = results.find((r) => r.hardLanding || (r.sinkFpm ?? 0) > 500);
  if (!hard) {
    const last = results[results.length - 1];
    if (!last) return '';
    return incidentLogLine({
      sortieName: sortieNameById(last.sortieId),
      grade: last.grade,
      sinkFpm: last.sinkFpm ?? 0,
      gearBefore: last.gearBefore ?? 100,
      gearAfter: last.gearAfter ?? 100,
      hullBefore: last.hullBefore ?? 100,
      hullAfter: last.hullAfter ?? 100,
    });
  }
  return incidentLogLine({
    sortieName: sortieNameById(hard.sortieId),
    grade: hard.grade,
    sinkFpm: hard.sinkFpm,
    gearBefore: hard.gearBefore ?? 100,
    gearAfter: hard.gearAfter ?? 100,
    hullBefore: hard.hullBefore ?? 100,
    hullAfter: hard.hullAfter ?? 100,
  });
}
