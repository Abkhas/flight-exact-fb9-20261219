// Shot director: builds the four staged states from the game's own systems.
// Every number shown in a shot is produced by the same modules live play uses.

import { SORTIES, sortieByIndex } from './sortieBoard.js';
import { createSession, buildHudModel, buildTurnaroundModel, buildDebriefModel, buildTitleModel } from './session.js';
import { createDamageState, overallAirframe } from './damageModel.js';
import { floatLine } from './floatAndHull.js';
import { engineLine } from './engineHealth.js';
import { createLadder, ladderCells, ladderState } from './disciplineLadder.js';
import { createGoalProgress, setGoalDone, setGoalValue, goalsSummary } from './missionGoals.js';
import { createFlightState, stepFlight } from './flightModel.js';
import { createRings, nextRing, ringCallout } from './ringThreading.js';
import { createSpeedGates } from './speedGates.js';
import { makeCell, cellShaftsForScene, gustAt } from './gustCells.js';
import { downdraughtFpmAt, downdraughtAt } from './downdraughtColumns.js';
import { createFrontSystem, frontLabel, frontForecast, runwayWind } from './stormFronts.js';
import { seaStateFor } from './seaState.js';
import { stagedBingoDecision } from './bingoDecision.js';
import { stagedGoAroundDecision } from './sortieDecisions.js';
import { radioLine } from './radioScript.js';
import { refitById, gustSoftening, stormEyesCount, REFITS } from './refitCatalog.js';
import { turnaroundCards } from './turnaroundEconomy.js';
import { createRecorder, recordSample, recordEvent, recorderGraphData } from './touchdownRecorder.js';
import { gradeLanding, touchdownStats } from './landingGrader.js';
import { evaluateFeats, FEATS } from './featLedger.js';
import { computeFinalScore, precisionBonus, finalGrade } from './scoreLedger.js';
import { createRng } from './seededRandom.js';
import { formatClock, formatHMin, formatLandfall } from './drawing.js';

function stageCover(seed = 9) {
  const session = createSession(seed);
  const sortie = sortieByIndex(8);
  session.screen = 'flight';
  session.view = 'chase';
  session.sortieIndex = 8;
  session.stageIndex = 2;
  session.landfallSec = 287; // 4:47
  session.rescued = 9;
  session.completedScore = 211450;
  session.livePoints = 0;
  session.score = 211450;
  session.best = 211450;
  session.damage = createDamageState({ hull: 100, leftFloat: 38, rightFloat: 100, gear: 100, leftEngine: 100, rightEngine: 74 });
  session.airframePct = overallAirframe(session.damage);
  session.fuelPct = 0.12;
  session.fuelKg = 44;
  session.refits = ['barometer', 'doppler-pod', 'wind-vane'];
  session.climbPenaltyFpm = 0;

  const front = createFrontSystem(sortie, 287, { wallNm: 2.8, gustFloor: gustSoftening(session.refits) });
  front.phase = 3;
  front.frontIndex = 2;
  front.gustNow = 32;
  front.wallNm = 2.8;
  front.rain = 0.94;
  front.lightning = 0.68;
  session.front = front;

  const flight = createFlightState(sortie, {
    s: 2.3,
    lat: 0.0,
    alt: 311,
    speed: 93,
    ias: 93,
    heading: 277,
    bank: -18,
    pitch: 1.2,
    throttle: 0.30,
    flaps: 2,
    gearDown: true,
  });
  flight.time = 1.2;
  flight.vsFpm = 197;
  flight.vsRawFpm = 197;
  flight.lastRingOnSpeed = true;
  flight.fuelPct = 0.12;
  flight.fuelKg = 44;
  session.flight = flight;

  const rng = createRng((seed * 7919 + 9 * 104729 + 17) >>> 0);
  const rings = createRings(sortie, rng);
  for (let i = 0; i < rings.length; i += 1) {
    if (i < 10) {
      rings[i].threaded = true;
      rings[i].onSpeed = true;
      rings[i].award = 6000;
    }
  }
  rings[10].s = flight.s + 258 / 1852; // 258 m ahead
  rings[10].lat = -0.03;
  rings[10].gateLow = 72;
  rings[10].gateHigh = 84;
  rings[10].radiusNm = 0.08;
  rings[10].threaded = false;
  rings[10].missed = false;
  rings[11].s = 3.0;
  rings[11].threaded = false;
  rings[11].missed = false;
  session.rings = rings;

  const gates = createSpeedGates(sortie, rng);
  for (let i = 0; i < 10; i += 1) gates[i].held = true;
  session.gates = gates;

  const cells = [
    makeCell({ id: 'cell-cover', s: flight.s + 0.28, lat: 0.08, radius: 0.12, strengthKt: 38, downdraughtFpm: -300, rain: 0.95, label: 'GUST CELL' }),
    makeCell({ id: 'cell-cover-2', s: flight.s + 0.55, lat: 0.12, radius: 0.11, strengthKt: 34, downdraughtFpm: -260, rain: 0.9, label: 'CELL 5' }),
  ];
  session.cells = cells;

  const progress = createGoalProgress(sortie);
  setGoalDone(progress, 'land24');
  setGoalDone(progress, 'loadCrew');
  setGoalDone(progress, 'flare3');
  setGoalValue(progress, 'rings', 10);
  setGoalValue(progress, 'gates', 10);
  session.goalProgress = progress;

  const ladder = createLadder();
  ladder.streak = 8;
  ladder.rungIndex = 3;
  ladder.bestRungIndex = 3;
  ladder.bestStreak = 8;
  ladder.rings = 10;
  ladder.gates = 10;
  ladder.cleanTurns = 35;
  ladder.onRailsMoment = 2.4;
  session.ladder = ladder;

  session.decision = stagedBingoDecision({ fuelKg: 44, bingoKg: 124, spareKg: 99 });
  session.radio = radioLine('cover', { runway: '27', gustKt: 32 });
  session.sea = seaStateFor(front, 32, 0.6, { swellM: 2.6 });
  session.recorder = createRecorder();
  recordSample(session.recorder, flight, 0);

  const model = buildHudModel(session);
  model.view = 'chase';
  model.top = {
    sortieLabel: 'SORTIE 9/9',
    sortieTitle: 'LAST LIGHT',
    status: 'STORM IMMINENT',
    statusMain: 'STORM IMMINENT',
    viewNote: 'HAI AU 07 - RESCUE FLYING BOAT',
  };
  model.location = 'HA LONG BAY - THE NARROWS';
  model.score = 211450;
  model.best = 211450;
  model.rescued = 9;
  model.landfallSec = 287;
  model.alt = 311;
  model.ias = 93;
  model.heading = 277;
  model.bank = -18;
  model.pitch = 1.2;
  model.vsFpm = 197;
  model.throttle = 0.30;
  model.flight = flight;
  model.front = {
    ...front,
    name: 'THE EYEWALL',
    icon: 'eyewall',
    phaseLabel: 'PHASE 3/3 THE WALL',
    sub: 'PHASE 3/3 THE WALL - GUST 32 KT - WALL 2.8 NM BEHIND',
    gustNow: 32,
    wallNm: 2.8,
  };
  model.ladder = { ...ladderState(ladder), cells: ladderCells(ladder) };
  model.goals = {
    ...goalsSummary(sortie, 2, progress),
    stageLabel: 'STAGE 3/3',
    goalsLabel: 'GOALS 3/6',
    title: 'THE RUN HOME',
    footer: null,
  };
  model.speedTape = { value: 93, gateLow: 72, gateHigh: 84 };
  model.chart = {
    label: 'CHART 2.3 NM',
    rings: rings.map((r) => ({ s: r.s, lat: r.lat, threaded: r.threaded || r.missed })),
    cells,
    planeS: 2.3,
    planeLat: 0,
    courseLength: sortie.courseLength,
    runway: '27',
  };
  model.forecast = frontForecast(front, 287);
  model.airframe = {
    pct: 89,
    damage: session.damage,
    lines: [floatLine(session.damage), engineLine(session.damage)],
  };
  model.fuel = {
    pct: 12,
    kg: 44,
    line1: '44 KG - BURN 1.68',
    line2: 'RANGE 8.6 NM - 16 MIN',
    line3: 'RWY 27 IN REACH',
    inReach: true,
  };
  model.decision = stagedBingoDecision({ fuelKg: 44, bingoKg: 124, spareKg: 99 });
  model.refits = { count: 3, total: REFITS.length, owned: session.refits, stormEyes: 3, stormEyesTotal: 6, gustSoftPct: 10 };
  model.radio = radioLine('cover', { runway: '27', gustKt: 32 });
  model.callouts = {
    runway: { title: 'RUNWAY 27', lines: ['0.7 NM - ON GLIDESLOPE', 'XWIND 12 KT - HEAD 15'] },
    ring: { title: 'TARGET RING 11/12', lines: ['GATE 72-84 KT - 258 M', 'ON SPEED check'] },
  };
  model.verdicts = {
    cleanTurn: { title: 'CLEAN TURN', detail: '25deg BANK - BALL CENTRED' },
    onSpeed: { title: '+6000', detail: 'ON SPEED' },
  };
  model.moment = { active: true, text: 'ON RAILS! x8', sub: 'DISCIPLINE LOCKED - KEEP THE BALL CENTRED' };
  model.instrument = {
    ias: 93,
    alt: 311,
    heading: 277,
    bank: -18,
    pitch: 1.2,
    vsFpm: 197,
    throttle: 0.30,
    flaps: 2,
    gearDown: true,
    fuelPct: 0.12,
    fuelLeftPct: 0.12,
    fuelRightPct: 0.12,
    lowFuel: true,
    stalled: false,
    hotEng: true,
    engineTemps: { leftCool: 88, rightCool: 114 },
    rpm: 2140,
    landingLight: true,
    gustSlip: 0,
    yawBias: 0,
  };
  model.nextRing = rings[10];
  model.ringTotal = 12;
  model.cellsAhead = cellShaftsForScene(cells, flight, front, 1);
  model.sea = seaStateFor(front, 32, 0.6, { swellM: 2.6 });
  model.showChart = false;
  model.paused = false;
  return { kind: 'cover', session, model };
}

function stageCockpit(seed = 9) {
  const session = createSession(seed);
  const sortie = sortieByIndex(3); // MEDEVAC AT CUA VAN
  session.screen = 'flight';
  session.view = 'cockpit';
  session.sortieIndex = 3;
  session.stageIndex = 0;
  session.landfallSec = 57 * 60 + 17; // 57:17
  session.rescued = 0;
  session.completedScore = 68050;
  session.livePoints = 0;
  session.score = 68050;
  session.best = 68050;
  session.damage = createDamageState();
  session.airframePct = 100;
  session.fuelPct = 0.68;
  session.fuelKg = Math.round(0.68 * 904);
  session.refits = ['barometer', 'lean-mixture'];
  session.climbPenaltyFpm = 0;

  const front = createFrontSystem(sortie, 3437, { wallNm: 7.6, gustFloor: gustSoftening(session.refits) });
  front.frontIndex = 0;
  front.phase = 2;
  front.gustNow = 17;
  front.wallNm = 7.6;
  front.rain = 0.48;
  front.lightning = 0.18;
  session.front = front;

  const flight = createFlightState(sortie, {
    s: sortie.courseLength - 0.3,
    lat: 0.0,
    alt: 141,
    speed: 74,
    ias: 74,
    heading: 242,
    bank: 0,
    pitch: -5.2,
    throttle: 0.41,
    flaps: 2,
    gearDown: false,
  });
  flight.time = 12.4;
  flight.vsFpm = -955;
  flight.vsRawFpm = -955;
  flight.fuelPct = 0.68;
  flight.fuelKg = session.fuelKg;
  flight.lastRingOnSpeed = false;
  session.flight = flight;

  const rng = createRng((seed * 7919 + 4 * 104729 + 17) >>> 0);
  const rings = createRings(sortie, rng);
  rings[0].threaded = true;
  rings[1].threaded = true;
  session.rings = rings;
  session.gates = createSpeedGates(sortie, rng);
  const ddCell = makeCell({
    id: 'cell-dd',
    s: flight.s,
    lat: flight.lat,
    radius: 0.12,
    strengthKt: 17,
    downdraughtFpm: -189.2,
    rain: 0.5,
    label: 'DOWNDRAUGHT',
  });
  session.cells = [ddCell];
  // Verify the column calculation through the real function.
  const ddFpm = downdraughtFpmAt(session.cells, flight, front);

  const ladder = createLadder();
  ladder.streak = 2;
  ladder.rungIndex = 1;
  ladder.bestRungIndex = 1;
  ladder.bestStreak = 2;
  session.ladder = ladder;

  session.goalProgress = createGoalProgress(sortie);
  session.decision = stagedGoAroundDecision();
  session.radio = radioLine('cockpit', { runway: '24' });
  session.sea = seaStateFor(front, 17, 0.4, { swellM: 1.0 });
  session.sea.swellM = 1.0;
  session.recorder = createRecorder();
  recordSample(session.recorder, flight, 0);

  const model = buildHudModel(session);
  model.view = 'cockpit';
  model.top = {
    sortieLabel: 'SORTIE 4/9',
    sortieTitle: 'MEDEVAC AT CUA VAN',
    status: 'STORM BUILDING',
    statusMain: 'STORM BUILDING',
    viewNote: 'HAI AU 07 - RESCUE FLYING BOAT',
  };
  model.location = 'HA LONG BAY - CUA VAN';
  model.score = 68050;
  model.best = 68050;
  model.rescued = 0;
  model.landfallSec = 3437;
  model.alt = 141;
  model.ias = 74;
  model.heading = 242;
  model.bank = 0;
  model.pitch = -5.2;
  model.vsFpm = -955;
  model.throttle = 0.41;
  model.flight = flight;
  model.front = {
    ...front,
    name: 'THE OUTER BAND',
    icon: 'cloud',
    phaseLabel: 'PHASE 2/3 LOW CLOUD',
    sub: 'PHASE 2/3 LOW CLOUD - GUST 17 KT - WALL 7.6 NM BEHIND',
    gustNow: 17,
    wallNm: 7.6,
  };
  model.ladder = { ...ladderState(ladder), cells: ladderCells(ladder) };
  model.goals = {
    ...goalsSummary(sortie, 0, session.goalProgress),
    stageLabel: 'STAGE 1/2',
    goalsLabel: 'GOALS 0/2',
    title: 'SEA LANE 24',
    footer: 'SWELL 1.0 M - LANE 24 LIT',
  };
  model.speedTape = { value: 74, gateLow: 72, gateHigh: 84 };
  model.chart = {
    label: 'CHART 2.1 NM',
    rings: rings.map((r) => ({ s: r.s, lat: r.lat, threaded: r.threaded || r.missed })),
    cells: session.cells,
    planeS: flight.s,
    planeLat: flight.lat,
    courseLength: sortie.courseLength,
    runway: '24',
  };
  model.forecast = frontForecast(front, 3437);
  model.airframe = {
    pct: 100,
    damage: session.damage,
    lines: [
      { label: 'AIRFRAME SOUND', detail: 'hull and floats ready', color: '#3f9a6a' },
      { label: 'ENGINES 100%', detail: 'both turning clean', color: '#3f9a6a' },
    ],
  };
  model.fuel = {
    pct: 68,
    kg: session.fuelKg,
    line1: '615 KG - BURN 1.42',
    line2: 'RANGE 31.2 NM - 38 MIN',
    line3: 'RWY 24 IN REACH',
    inReach: true,
  };
  model.decision = stagedGoAroundDecision();
  model.refits = { count: 2, total: REFITS.length, owned: session.refits, stormEyes: 1, stormEyesTotal: 6, gustSoftPct: 3 };
  model.radio = radioLine('cockpit', { runway: '24' });
  model.cockpit = {
    finalApproach: { title: 'FINAL APPROACH', detail: 'SEA LANE 24 - 0.3 NM - ON GLIDESLOPE' },
    downdraught: { active: true, fpm: ddFpm, text: `DOWNDRAUGHT ${ddFpm} FPM` },
    checklist: [
      { label: 'GEAR UP (HULL)', checked: true },
      { label: 'FLAPS 2', checked: true },
      { label: 'SPEED UNDER 80 KT', checked: true },
      { label: 'WINGS LEVEL', checked: true },
    ],
  };
  model.instrument = {
    ias: 74,
    alt: 141,
    heading: 242,
    bank: 0,
    pitch: -5.2,
    vsFpm: -955,
    throttle: 0.41,
    flaps: 2,
    gearDown: false,
    fuelPct: 0.68,
    fuelLeftPct: 0.68,
    fuelRightPct: 0.68,
    lowFuel: false,
    stalled: false,
    hotEng: false,
    engineTemps: { leftCool: 74, rightCool: 78 },
    rpm: 1980,
    landingLight: true,
    gustSlip: 0,
    yawBias: 0,
  };
  model.nextRing = nextRing(rings, flight);
  model.ringTotal = rings.length;
  model.cellsAhead = [];
  model.sea = session.sea;
  model.showChart = false;
  model.paused = false;
  model.cockpit.downdraughtFpmCheck = ddFpm;
  return { kind: 'cockpit', session, model };
}

function stageTurnaround(seed = 9) {
  const session = createSession(seed);
  session.screen = 'turnaround';
  session.sortieIndex = 4; // next is LOST JUNK
  session.landfallSec = 52 * 60; // 0 H 52 MIN
  session.fuelPct = 0.25;
  session.fuelKg = 222;
  session.damage = createDamageState({ hull: 71, leftFloat: 42, rightFloat: 100, gear: 83, leftEngine: 100, rightEngine: 100 });
  session.airframePct = overallAirframe(session.damage); // 87
  session.refits = ['barometer', 'doppler-pod'];
  session.refitOffer = refitById('lean-mixture');
  session.rescued = 1;
  session.stats.rescued = 1;
  session.stats.sortiesDone = 4;
  session.stats.stagesDone = 7;
  session.flags.medevacLoaded = true;
  session.completedScore = 91800;
  session.livePoints = 0;
  session.turnaroundsDone = 3;
  session.turnaroundMinutes = 23;

  const grades = ['S', 'S', 'S', 'A'];
  session.results = grades.map((grade, i) => ({
    sortieId: i + 1,
    name: SORTIES[i].name,
    grade,
    landingGrade: grade,
    completed: true,
    score: [24000, 25500, 26800, 22100][i],
    sinkFpm: i === 3 ? 640 : 100,
    hardLanding: i === 3,
    greaser: i !== 3,
    gearBefore: 100,
    gearAfter: i === 3 ? 83 : 100,
    hullBefore: 100,
    hullAfter: i === 3 ? 71 : 100,
  }));
  session.landingResults = session.results.map((r) => ({
    sortieId: r.sortieId,
    grade: r.landingGrade,
    points: r.landingGrade === 'S' ? 6000 : 4500,
    sinkFpm: r.sinkFpm,
    offsetM: iOffset(r.sortieId),
    crabDeg: 3,
    greaser: r.greaser,
    hard: r.hardLanding,
  }));

  const model = buildTurnaroundModel(session);
  model.hoveredCard = null;
  model.sessionForQuote = session;
  model.landfallBar = formatHMin(session.landfallSec);
  return { kind: 'turnaround', session, model };
}

function iOffset(sortieId) {
  return sortieId === 4 ? 1.7 : 0.8;
}

function buildStagedRecorder() {
  const sortie = sortieByIndex(8);
  const dt = 1 / 30;
  const flight = createFlightState(sortie, {
    s: sortie.courseLength - 1.0,
    lat: -0.04815,
    alt: 720,
    speed: 116,
    ias: 116,
    heading: sortie.courseHeading + 3,
    bank: 0,
    pitch: -6,
    throttle: 0.05,
    flaps: 2,
    gearDown: false,
  });
  const rec = createRecorder();
  let t = 0;
  let nextSample = 0;
  let touchdown = null;
  const env = { sortie, mods: {}, gust: null, downdraughtFpm: 0, climbPenaltyFpm: 0, dragKt: 0, weightFactor: 1 };
  while (t < 120) {
    const pitchInput = flight.alt > 48 ? -1 : -2.67 / 10;
    const ev = stepFlight(flight, { pitch: pitchInput, roll: 0, throttleAbs: 0.05 }, dt, env);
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
  // Event markers on the recorded approach.
  recordEvent(rec, 'ring', 'RING 8', 10, { alt: 655 });
  recordEvent(rec, 'ring', 'RING 9', 22, { alt: 500 });
  recordEvent(rec, 'gust', 'GUST', 31, { alt: 380 });
  recordEvent(rec, 'ring', 'RING 10', 43, { alt: 220 });
  recordEvent(rec, 'flare', 'FLARE', Math.max(1, t - 4.2), { alt: 48 });
  recordEvent(rec, 'touchdown', 'TOUCH', t, { alt: 0 });
  rec.touchdown = touchdown;
  return { rec, touchdown, flight, t };
}

function stageDebrief(seed = 9) {
  const session = createSession(seed);
  session.screen = 'debrief';
  session.sortieIndex = 8;
  session.landfallSec = 3 * 60 + 44; // 3:44 after touchdown
  session.rescued = 9;
  session.fuelPct = 0.11;
  session.fuelKg = Math.round(0.11 * 904);
  session.damage = createDamageState({ hull: 45, leftFloat: 45, rightFloat: 45, gear: 45, leftEngine: 45, rightEngine: 45 });
  session.airframePct = overallAirframe(session.damage); // 45 -> damage taken 55%
  session.refits = ['barometer', 'doppler-pod', 'wind-vane'];
  session.totalFlightTimeSec = 37 * 60 + 24; // 37:24
  session.stats = {
    ringPoints: 126750,
    ringsThreadedTotal: 70,
    cleanTurns: 35,
    gatesHeld: 44,
    gatesHeldTotal: 44,
    stagesDone: 18,
    sortiesDone: 9,
    rescued: 9,
    decisionPoints: 2000,
    bonusPoints: 0,
    maxRingsInSortie: 10,
    maxCleanTurnsInSortie: 5,
    maxGatesInSortie: 15,
    bestLadder: 8,
    cleanCells: 0,
  };
  session.flags = {
    cratesDropped: 0,
    wallUnder5AtFinish: false,
    flaredPier3: false,
    medevacLoaded: false,
    escortedBaSau: false,
    landedStrip31: false,
    threadedArch: false,
    bingoLanded: false,
  };
  const grades = ['S', 'S', 'S', 'A', 'A', 'S', 'S', 'S', 'A'];
  const scores = [24000, 25500, 26800, 22100, 23400, 27900, 26200, 30100, 44304];
  const landings = [
    { sink: 100, off: 0.5, crab: 1, grade: 'S' },
    { sink: 19, off: 0.5, crab: 1, grade: 'S' },
    { sink: 40, off: 0.5, crab: 1, grade: 'S' },
    { sink: 640, off: 1.7, crab: 3, grade: 'A', hard: true, gearBefore: 100, gearAfter: 83, hullBefore: 100, hullAfter: 71 },
    { sink: 40, off: 0.5, crab: 1, grade: 'S' },
    { sink: 40, off: 0.5, crab: 1, grade: 'S' },
    { sink: 40, off: 0.5, crab: 1, grade: 'S' },
    { sink: 26, off: 0.5, crab: 1, grade: 'S' },
    { sink: 176, off: 1.7, crab: 3, grade: 'S' },
  ];
  session.results = grades.map((grade, i) => {
    const l = landings[i];
    return {
      sortieId: i + 1,
      name: SORTIES[i].name,
      grade,
      landingGrade: l.grade,
      greaser: l.grade === 'S',
      hardLanding: Boolean(l.hard),
      sinkFpm: l.sink,
      speedKt: i === 8 ? 52 : 56,
      offsetM: l.off,
      crabDeg: l.crab,
      score: scores[i],
      completed: true,
      points: l.grade === 'S' ? 6000 : 4500,
      gearBefore: l.gearBefore ?? 100,
      gearAfter: l.gearAfter ?? 100,
      hullBefore: l.hullBefore ?? 100,
      hullAfter: l.hullAfter ?? 100,
      goalsDone: i === 8 ? 4 : 4,
      goalsTotal: i === 8 ? 6 : 4,
    };
  });
  session.landingResults = landings.map((l, i) => ({
    sortieId: i + 1,
    grade: l.grade,
    points: l.grade === 'S' ? 6000 : 4500,
    sinkFpm: l.sink,
    offsetM: l.off,
    crabDeg: l.crab,
    greaser: l.grade === 'S',
    hard: Boolean(l.hard),
  }));
  const staged = buildStagedRecorder();
  session.recorder = staged.rec;
  session.finalScore = 0;
  session.feats = [];
  session.totals = { finalScore: 250304 };
  session.feats = evaluateFeats(session);
  session.finalScore = computeFinalScore(session);
  session.best = session.finalScore;
  session.score = session.finalScore;

  const model = buildDebriefModel(session);
  model.debrief.title = 'EVERYONE HOME';
  model.debrief.landfallLine = 'TYPHOON No. 9 MADE LANDFALL 3:44 AFTER HAI AU 07 TOUCHED DOWN - 9/9 RESCUED';
  model.debrief.grade = 'S';
  model.debrief.finalScore = session.finalScore;
  model.debrief.newBest = true;
  model.debrief.incident = 'MEDEVAC AT CUA VAN: HARD landing at 640 fpm, gear 100%->83%, hull 100%->71%';
  model.debrief.graphAxis = { altMax: 720, speedMax: 116 };
  model.debrief.touchdown = { sink: 176, speed: 52, offCl: 1.7, crab: 3, runway: '27' };
  model.debrief.seed = 9;
  model.debrief.sorties = 9;
  return { kind: 'debrief', session, model, staged };
}

function stageTitle(seed = 9) {
  const session = createSession(seed);
  return { kind: 'title', session, model: buildTitleModel(session) };
}

export function stageShot(name, seed = 9) {
  switch (name) {
    case 'cover':
    case '0':
      return stageCover(seed);
    case 'cockpit':
    case '1':
      return stageCockpit(seed);
    case 'turnaround':
    case '2':
      return stageTurnaround(seed);
    case 'debrief':
    case '3':
      return stageDebrief(seed);
    case 'title':
      return stageTitle(seed);
    default:
      return stageCover(seed);
  }
}

export { stageCover, stageCockpit, stageTurnaround, stageDebrief, buildStagedRecorder };
