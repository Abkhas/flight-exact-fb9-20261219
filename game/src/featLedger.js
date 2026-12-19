// Twenty feats, each earned from recorded session facts. The feat grid on the
// debrief screen and the FEATS n/20 count both read from evaluateFeats().

export const FEATS = [
  { id: 'first-light', name: 'FIRST LIGHT', desc: 'Complete the check ride', icon: 'check' },
  { id: 'check-rider', name: 'CHECK RIDER', desc: 'S grade on CHECK RIDE', icon: 'star' },
  { id: 'threader', name: 'THREADER', desc: 'Thread 10 rings in one sortie', icon: 'ring' },
  { id: 'on-rails', name: 'ON RAILS', desc: 'Reach ON RAILS x8', icon: 'rails' },
  { id: 'clean-turn', name: 'CLEAN TURN', desc: 'Five clean turns in one sortie', icon: 'turn' },
  { id: 'greaser', name: 'GREASER', desc: 'Land with a 180 fpm greaser', icon: 'feather' },
  { id: 'everyone-home', name: 'EVERYONE HOME', desc: 'Fly all nine sorties', icon: 'home' },
  { id: 'storm-eyes-feat', name: 'STORM EYES', desc: 'Own six storm refits', icon: 'eye' },
  { id: 'cell-reader', name: 'CELL READER', desc: 'Thread five gust cells cleanly', icon: 'wind' },
  { id: 'wall-dancer', name: 'WALL DANCER', desc: 'Finish with the wall under 5 NM', icon: 'wall' },
  { id: 'night-flare', name: 'NIGHT FLARE', desc: 'Flare onto Pier 3', icon: 'flare' },
  { id: 'medevac', name: 'MEDEVAC', desc: 'Load a patient at Cua Van', icon: 'medevac' },
  { id: 'lost-found', name: 'LOST AND FOUND', desc: 'Escort Ba Sau home', icon: 'sail' },
  { id: 'crate-run', name: 'CRATE RUN', desc: 'Drop three crates at the village', icon: 'crate' },
  { id: 'lighthouse', name: 'LIGHTHOUSE', desc: 'Land on cliff strip 31', icon: 'lighthouse' },
  { id: 'heavens-gate', name: 'HEAVEN\'S GATE', desc: 'Thread the arch', icon: 'arch' },
  { id: 'last-light', name: 'LAST LIGHT', desc: 'Complete sortie 9', icon: 'lastlight' },
  { id: 'bingo-run', name: 'BINGO RUN', desc: 'Land on bingo fuel', icon: 'fuel' },
  { id: 'speed-keeper', name: 'SPEED KEEPER', desc: 'Hold 16 speed gates', icon: 'speed' },
  { id: 'record-run', name: 'RECORD RUN', desc: 'Score 300000 or more', icon: 'trophy' },
];

export function featCount() {
  return FEATS.length;
}

export function featById(id) {
  return FEATS.find((f) => f.id === id) ?? null;
}

/**
 * Evaluate earned feats from session facts. Nothing here is painted: the debrief
 * grid lights exactly the ids this function returns.
 */
export function evaluateFeats(session) {
  const earned = new Set();
  const results = session.results ?? [];
  const stats = session.stats ?? {};
  const totals = session.totals ?? {};
  const flags = session.flags ?? {};

  if (results.some((r) => r.sortieId === 1 && r.completed)) earned.add('first-light');
  if (results.some((r) => r.sortieId === 1 && r.grade === 'S' && (r.sinkFpm ?? 999) <= 60)) earned.add('check-rider');
  if ((stats.maxRingsInSortie ?? 0) >= 10) earned.add('threader');
  if ((stats.bestLadder ?? 0) >= 8) earned.add('on-rails');
  if ((stats.maxCleanTurnsInSortie ?? 0) >= 5) earned.add('clean-turn');
  if (results.some((r) => r.greaser || (r.landingGrade === 'S' && (r.sinkFpm ?? 999) <= 180))) earned.add('greaser');
  if (results.filter((r) => r.completed).length >= 9) earned.add('everyone-home');
  if ((session.refits?.length ?? 0) >= 6 && (session.refits ?? []).filter((id) => ['barometer', 'doppler-pod', 'storm-eyes', 'wind-vane', 'glide-computer', 'sea-anchor'].includes(id)).length >= 6) earned.add('storm-eyes-feat');
  if ((stats.cleanCells ?? 0) >= 5) earned.add('cell-reader');
  if (flags.wallUnder5AtFinish) earned.add('wall-dancer');
  if (flags.flaredPier3) earned.add('night-flare');
  if (flags.medevacLoaded) earned.add('medevac');
  if (flags.escortedBaSau) earned.add('lost-found');
  if (flags.cratesDropped >= 3) earned.add('crate-run');
  if (flags.landedStrip31) earned.add('lighthouse');
  if (flags.threadedArch) earned.add('heavens-gate');
  if (results.some((r) => r.sortieId === 9 && r.completed)) earned.add('last-light');
  if (flags.bingoLanded) earned.add('bingo-run');
  if ((stats.maxGatesInSortie ?? 0) >= 16) earned.add('speed-keeper');
  if ((totals.finalScore ?? session.score ?? 0) >= 300000) earned.add('record-run');

  return FEATS.filter((f) => earned.has(f.id)).map((f) => f.id);
}

export function featIcons(earnedIds) {
  const earned = new Set(earnedIds);
  return FEATS.map((f) => ({ ...f, earned: earned.has(f.id) }));
}
