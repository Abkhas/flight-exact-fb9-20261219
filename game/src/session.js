// Session orchestration: sortie start, live flight step, goals, decisions,
// touchdown, turnaround, debrief, retry and the view models the renderers read.

import { INITIAL_LANDFALL_SEC, TANK_KG, FONTS } from './config.js';
import { SORTIES, sortieByIndex, sortieStage } from './sortieBoard.js';
import { createRng, hashSeed } from './seededRandom.js';
import { createFrontSystem, advanceFront, frontLabel, frontForecast, runwayWind, frontByIndex } from './stormFronts.js';
import { createGustCells, spawnCellAhead, gustAt, gustWarning, cellShaftsForScene } from './gustCells.js';
import { downdraughtFpmAt, downdraughtAt } from './downdraughtColumns.js';
import { seaStateFor } from './seaState.js';
import { createFlightState, stepFlight, applyGoAround, landingChecklist } from './flightModel.js';
import { updateCleanTurn, createTurnTracker, cleanTurnVerdict } from './turnCoordinator.js';
import { createRings, checkRings, threadNearestRing, nextRing, ringCallout, ringProgress } from './ringThreading.js';
import { createSpeedGates, checkSpeedGates, gateProgress } from './speedGates.js';
import { createLadder, ladderCells, ladderState, ladderMoment, registerGood, breakStreak, tickLadder } from './disciplineLadder.js';
import { fuelKgFor, fuelStateFor, consumeFuel, fuelDisplay, refuelGainKg } from './fuelPlanner.js';
import { evaluateBingo, stagedBingoDecision, applyBingoChoice } from './bingoDecision.js';
import { createDamageState, overallAirframe, applyDamage, damageEffects } from './damageModel.js';
import { floatLine, floatStatus } from './floatAndHull.js';
import { engineLine, engineTemps, engineNote } from './engineHealth.js';
import { gradeLanding, touchdownStats, isOnGlideslope, glideslopeDeviation } from './landingGrader.js';
import { createRecorder, recordSample, recordEvent } from './touchdownRecorder.js';
import { buildIncidentLog } from './crashInvestigator.js';
import { createGoalProgress, setGoalValue, bumpGoal, setGoalDone, goalsSummary, advanceStage, stageIndexForBoundary, stageComplete, goalsDoneCount } from './missionGoals.js';
import { createGoAroundDecision, stagedGoAroundDecision, shouldOfferGoAround, applyGoAroundChoice } from './sortieDecisions.js';
import { turnaroundCards, applyTurnaround, rerollRefit } from './turnaroundEconomy.js';
import { refitModifiers, rollRefitOffer, stormEyesCount, gustSoftening, REFITS } from './refitCatalog.js';
import { evaluateFeats, FEATS } from './featLedger.js';
import { radioLine } from './radioScript.js';
import { saveSlot, loadSlot, slotSummary } from './saveSlots.js';
import { computeFinalScore, addLivePoints, liveScore, finalGrade, precisionBonus, scoreBySortie, SCORE_TABLE } from './scoreLedger.js';
import { COUNTS } from './counts.js';
import { formatClock, formatHMin, formatLandfall, formatScore, clamp } from './drawing.js';

const clone = (v) => JSON.parse(JSON.stringify(v));

function sortieNameById(id) {
  return SORTIES.find((s) => s.id === id)?.name ?? `SORTIE ${id}`;
}

export function createSession(seed = 9) {
  const s = {
    seed: Number.isFinite(seed) ? seed : 9,
    screen: 'title',
    view: 'chase',
    sortieIndex: 0,
    stageIndex: 0,
    sortieCount: SORTIES.length,
    rescuedTotal: COUNTS.rescues,
    landfallSec: INITIAL_LANDFALL_SEC,
    rescued: 0,
    score: 0,
    best: 0,
    completedScore: 0,
    livePoints: 0,
    sortiePoints: 0,
    results: [],
    landingResults: [],
    damage: createDamageState(),
    airframePct: 100,
    fuelPct: 0.86,
    fuelKg: fuelKgFor(0.86),
    refits: [],
    refitOffer: null,
    refitRerolls: 0,
    turnaroundMinutes: 0,
    turnaroundsDone: 0,
    climbPenaltyFpm: 0,
    stats: {
      ringPoints: 0,
      cleanTurns: 0,
      gatesHeld: 0,
      stagesDone: 0,
      sortiesDone: 0,
      rescued: 0,
      decisionPoints: 0,
      bonusPoints: 0,
      maxRingsInSortie: 0,
      maxCleanTurnsInSortie: 0,
      maxGatesInSortie: 0,
      bestLadder: 0,
      cleanCells: 0,
      ringsThreadedTotal: 0,
      gatesHeldTotal: 0,
    },
    flags: {
      cratesDropped: 0,
      wallUnder5AtFinish: false,
      flaredPier3: false,
      medevacLoaded: false,
      escortedBaSau: false,
      landedStrip31: false,
      threadedArch: false,
      bingoLanded: false,
    },
    decisionLog: [],
    turnaroundLog: [],
    scoreEvents: [],
    ladder: createLadder(),
    turnTracker: createTurnTracker(),
    goals: null,
    goalProgress: null,
    flight: null,
    front: null,
    cells: [],
    rings: [],
    gates: [],
    recorder: createRecorder(),
    decision: null,
    radio: null,
    bingoOffered: false,
    goAroundOffered: false,
    showChart: false,
    paused: false,
    muted: false,
    failReason: null,
    verdict: null,
    lastWarning: null,
    recAccum: 0,
    elapsedFlightSec: 0,
    totalFlightTimeSec: 0,
    sortieSnapshot: null,
    sortieMarks: {},
    sortieStats: { rings: 0, cleanTurns: 0, gates: 0, cells: 0 },
    hoveredCard: null,
    finalScore: null,
    feats: [],
  };
  return s;
}

function snapshotSession(session) {
  session.sortieSnapshot = clone({
    landfallSec: session.landfallSec,
    rescued: session.rescued,
    fuelPct: session.fuelPct,
    fuelKg: session.fuelKg,
    damage: session.damage,
    airframePct: session.airframePct,
    refits: session.refits,
    stats: session.stats,
    flags: session.flags,
    results: session.results,
    landingResults: session.landingResults,
    completedScore: session.completedScore,
    livePoints: session.livePoints,
    climbPenaltyFpm: session.climbPenaltyFpm,
    turnaroundMinutes: session.turnaroundMinutes,
    turnaroundsDone: session.turnaroundsDone,
    decisionLog: session.decisionLog,
    turnaroundLog: session.turnaroundLog,
    scoreEvents: session.scoreEvents,
    totalFlightTimeSec: session.totalFlightTimeSec,
  });
}

export function startSortie(session, sortieIndex = session.sortieIndex, opts = {}) {
  const idx = Math.max(0, Math.min(SORTIES.length - 1, sortieIndex));
  session.sortieIndex = idx;
  const sortie = sortieByIndex(idx);
  if (!opts.fromRetry) snapshotSession(session);
  session.stageIndex = 0;
  session.goalProgress = createGoalProgress(sortie);
  session.ladder = createLadder();
  session.turnTracker = createTurnTracker();
  session.recorder = createRecorder();
  session.decision = null;
  session.bingoOffered = false;
  session.goAroundOffered = false;
  session.failReason = null;
  session.verdict = null;
  session.lastWarning = null;
  session.recAccum = 0;
  session.elapsedFlightSec = 0;
  session.sortiePoints = 0;
  session.livePoints = 0;
  session.sortieMarks = {};
  session.sortieStats = { rings: 0, cleanTurns: 0, gates: 0, cells: 0 };
  session.showChart = false;
  session.paused = false;
  session.screen = 'flight';
  session.view = opts.view ?? 'chase';

  const mods = refitModifiers(session.refits);
  const front = createFrontSystem(sortie, session.landfallSec, { gustFloor: gustSoftening(session.refits) });
  session.front = front;
  const rng = createRng((session.seed * 7919 + (idx + 1) * 104729 + 17) >>> 0);
  session.cells = createGustCells(sortie, rng, front);
  session.rings = createRings(sortie, rng);
  session.gates = createSpeedGates(sortie, rng);
  session.rng = createRng((session.seed * 31337 + (idx + 1) * 97) >>> 0);

  const flight = createFlightState(sortie, {
    alt: sortie.startAlt,
    speed: sortie.startSpeed,
    throttle: 0.42,
    flaps: 1,
    gearDown: false,
  });
  flight.fuelPct = session.fuelPct;
  flight.fuelKg = session.fuelKg;
  flight.yawBias = damageEffects(session.damage).pullLeftDeg;
  session.flight = flight;
  session.sea = seaStateFor(front, front.gustNow, 0, { swellM: front.swellM });

  session.radio = radioLine('intro', {
    frontName: frontByIndex(front.frontIndex).name,
    runway: sortie.runway,
    gustKt: Math.round(front.gustNow),
    wallNm: front.wallNm.toFixed(1),
  });
  recordSample(session.recorder, flight, 0);
  recordEvent(session.recorder, 'start', 'START', 0, { alt: flight.alt });
  return session;
}

export function retrySortie(session) {
  if (session.sortieSnapshot) {
    const snap = clone(session.sortieSnapshot);
    Object.assign(session, snap);
  }
  startSortie(session, session.sortieIndex, { fromRetry: true });
  return session;
}

export function sameSeed(session) {
  const seed = session.seed;
  const fresh = createSession(seed);
  Object.assign(session, fresh);
  startSortie(session, 0);
  return session;
}

export function goHangar(session) {
  session.screen = 'title';
  session.paused = false;
  return session;
}

function updateSortieMarks(session, flight, sortie) {
  const L = sortie.courseLength;
  const frac = flight.s / L;
  const marks = session.sortieMarks;
  const progress = session.goalProgress;
  const addPoints = (pts, detail) => {
    session.sortiePoints += pts;
    session.stats.bonusPoints = (session.stats.bonusPoints ?? 0) + pts;
    addLivePoints(session, pts, 'goal', detail);
  };
  const markOnce = (key, fn) => {
    if (!marks[key] && frac >= 0) {
      marks[key] = true;
      fn();
    }
  };
  // rings / gates progress
  if (progress.rings) setGoalValue(progress, 'rings', session.rings.filter((r) => r.threaded).length);
  if (progress.gates) setGoalValue(progress, 'gates', session.gates.filter((g) => g.held).length);

  // sortie-specific auto goals
  if (sortie.id === 3) {
    for (let i = 0; i < 5; i += 1) {
      const at = 0.18 + i * 0.13;
      if (frac >= at && !marks[`flare${i}`]) {
        marks[`flare${i}`] = true;
        bumpGoal(progress, 'flare5', 1);
        addPoints(800, 'FLARE');
        recordEvent(session.recorder, 'flare', `FLARE ${i + 1}`, flight.time, { alt: flight.alt });
      }
    }
  }
  if (sortie.id === 5 && frac >= 0.65 && !marks.escort) {
    marks.escort = true;
    setGoalDone(progress, 'escort');
    session.flags.escortedBaSau = true;
    addPoints(1200, 'ESCORT');
    recordEvent(session.recorder, 'escort', 'BA SAU ESCORTED', flight.time, { alt: flight.alt });
  }
  if (sortie.id === 6) {
    for (let i = 0; i < 3; i += 1) {
      const at = 0.26 + i * 0.14;
      if (frac >= at && !marks[`drop${i}`]) {
        marks[`drop${i}`] = true;
        bumpGoal(progress, 'drop3', 1);
        session.flags.cratesDropped = (session.flags.cratesDropped ?? 0) + 1;
        addPoints(800, 'CRATE DROP');
        recordEvent(session.recorder, 'drop', `CRATE ${i + 1}`, flight.time, { alt: flight.alt });
      }
    }
  }
  if (sortie.id === 2 && frac >= 0.8 && !marks.karst) {
    marks.karst = true;
    setGoalDone(progress, 'karst');
    addPoints(1000, 'KARST GATE');
    recordEvent(session.recorder, 'arch', 'KARST GATE', flight.time, { alt: flight.alt });
  }
  if (sortie.id === 8 && frac >= 0.55 && !marks.arch) {
    marks.arch = true;
    setGoalDone(progress, 'arch');
    session.flags.threadedArch = true;
    addPoints(1500, 'HEAVENS GATE');
    recordEvent(session.recorder, 'arch', "HEAVEN'S GATE", flight.time, { alt: flight.alt });
  }
  if (sortie.id === 9) {
    if (frac >= 0.22 && !marks.loadCrew) {
      marks.loadCrew = true;
      setGoalDone(progress, 'loadCrew');
      session.flags.lastCrewLoaded = true;
      addPoints(1500, 'LAST CREW');
      recordEvent(session.recorder, 'load', 'LAST CREW ABOARD', flight.time, { alt: flight.alt });
    }
    if (frac >= 0.3 && !marks.flare3) {
      marks.flare3 = true;
      setGoalDone(progress, 'flare3');
      session.flags.flaredPier3 = true;
      addPoints(1000, 'PIER 3 FLARE');
      recordEvent(session.recorder, 'flare', 'FLARE PIER 3', flight.time, { alt: flight.alt });
    }
  }
}

function processRingEvent(session, flight, event) {
  if (!event) return null;
  const ring = event.ring;
  if (event.good) {
    flight.lastRingOnSpeed = true;
    session.stats.ringPoints += event.points;
    session.sortiePoints += event.points;
    addLivePoints(session, event.points, 'ring', event.detail);
    session.sortieStats.rings += 1;
    session.stats.ringsThreadedTotal = (session.stats.ringsThreadedTotal ?? 0) + 1;
    session.stats.maxRingsInSortie = Math.max(session.stats.maxRingsInSortie ?? 0, session.sortieStats.rings);
    session.verdict = { title: `+${event.points}`, detail: 'ON SPEED', until: flight.time + 2.4 };
    recordEvent(session.recorder, 'ring', `RING ${ring.index} +${event.points}`, flight.time, { alt: flight.alt });
    if (event.ladder?.rungIndex >= 3) {
      session.ladder.onRailsMoment = Math.max(session.ladder.onRailsMoment ?? 0, 2.4);
    }
  } else {
    flight.lastRingOnSpeed = false;
    session.verdict = null;
    recordEvent(session.recorder, 'ring-miss', `RING ${ring.index} MISSED`, flight.time, { alt: flight.alt });
  }
  session.stats.bestLadder = Math.max(session.stats.bestLadder ?? 0, session.ladder.streak);
  return event;
}

function processGateEvent(session, flight, event) {
  if (!event) return null;
  if (event.good) {
    registerGood(session.ladder, { gate: true });
    session.stats.gatesHeld = (session.stats.gatesHeld ?? 0) + 1;
    session.stats.gatesHeldTotal = (session.stats.gatesHeldTotal ?? 0) + 1;
    session.sortieStats.gates += 1;
    session.stats.maxGatesInSortie = Math.max(session.stats.maxGatesInSortie ?? 0, session.sortieStats.gates);
    session.sortiePoints += event.points;
    addLivePoints(session, event.points, 'gate', event.label);
    recordEvent(session.recorder, 'gate', `GATE ${event.gate.index} HELD`, flight.time, { alt: flight.alt });
  } else {
    breakStreak(session.ladder, 'speed gate off speed');
    recordEvent(session.recorder, 'gate-miss', `GATE ${event.gate.index} OFF SPEED`, flight.time, { alt: flight.alt });
  }
  session.stats.bestLadder = Math.max(session.stats.bestLadder ?? 0, session.ladder.streak);
  return event;
}

export function handleContextAction(session) {
  if (session.screen !== 'flight' || session.decision) return null;
  const flight = session.flight;
  const sortie = sortieByIndex(session.sortieIndex);
  if (!flight || flight.landed || flight.crashed) return null;
  // 1. nearest ring
  const ringEvent = threadNearestRing(flight, session.rings, session.ladder);
  if (ringEvent) {
    return processRingEvent(session, flight, ringEvent);
  }
  // 2. flare / drop goal near the right part of the course
  const frac = flight.s / sortie.courseLength;
  if (sortie.id === 9 && frac > 0.25 && frac < 0.36 && !session.goalProgress.flare3?.done) {
    setGoalDone(session.goalProgress, 'flare3');
    session.flags.flaredPier3 = true;
    session.sortiePoints += 800;
    session.stats.bonusPoints = (session.stats.bonusPoints ?? 0) + 800;
    addLivePoints(session, 800, 'flare', 'PIER 3 FLARE');
    recordEvent(session.recorder, 'flare', 'FLARE PIER 3', flight.time, { alt: flight.alt });
    return { type: 'flare' };
  }
  if (sortie.id === 6 && frac > 0.2 && frac < 0.7) {
    bumpGoal(session.goalProgress, 'drop3', 1);
    session.flags.cratesDropped = (session.flags.cratesDropped ?? 0) + 1;
    session.sortiePoints += 800;
    session.stats.bonusPoints = (session.stats.bonusPoints ?? 0) + 800;
    addLivePoints(session, 800, 'drop', 'CRATE DROP');
    recordEvent(session.recorder, 'drop', 'CRATE DROP', flight.time, { alt: flight.alt });
    return { type: 'drop' };
  }
  // 3. flare near the water
  if (flight.alt < 140) {
    flight.pitch = Math.min(10, flight.pitch + 3.5);
    flight.flare = 1;
    return { type: 'flare' };
  }
  return null;
}

export function applyDecision(session, choice) {
  if (!session.decision) return null;
  const sortie = sortieByIndex(session.sortieIndex);
  let log = null;
  if (session.decision.kind === 'bingo') {
    log = applyBingoChoice(session, session.flight, choice);
    if (session.flight) {
      // straight-in forfeits the next two rings by marking them missed with no streak break
      if (choice === 1) {
        let n = 0;
        for (const ring of session.rings) {
          if (!ring.threaded && !ring.missed && n < 2) {
            ring.missed = true;
            ring.forfeited = true;
            n += 1;
          }
        }
      }
    }
    session.radio = radioLine('finalApproach', {
      frontName: frontByIndex(session.front.frontIndex).name,
      runway: sortie.runway,
      lane: sortie.runway,
      gustKt: Math.round(session.front.gustNow),
      wallNm: session.front.wallNm.toFixed(1),
      windDir: 310,
      windKt: 19,
    });
  } else if (session.decision.kind === 'goAround') {
    log = applyGoAroundChoice(session, session.flight, choice, sortie);
  }
  return log;
}

function processTouchdown(session, flight, sortie, touchdown) {
  const progress = session.goalProgress;
  const mods = refitModifiers(session.refits);
  const td = touchdown;
  const grade = gradeLanding(td, sortie, { swellM: session.sea?.swellM ?? 1 });
  const gearBefore = session.damage.gear;
  const hullBefore = session.damage.hull;
  const floatBefore = session.damage.leftFloat;

  // sortie 4: patient loaded at Cua Van, then the sortie completes
  let rescuedThisSortie = sortie.rescues;
  if (sortie.id === 4) {
    if (!progress.load?.done) {
      setGoalDone(progress, 'load');
      session.flags.medevacLoaded = true;
      session.rescued += sortie.rescues;
      session.stats.rescued = session.rescued;
      recordEvent(session.recorder, 'load', 'PATIENT LOADED', flight.time, { alt: 0 });
      rescuedThisSortie = 0;
    }
  }
  // landing goals
  const landGoal = sortie.goals.find((g) => g.type === 'land');
  if (landGoal) setGoalDone(progress, landGoal.id);
  if (sortie.id === 9) {
    setGoalDone(progress, 'land24');
    setGoalDone(progress, 'loadCrew');
    setGoalDone(progress, 'flare3');
  }
  if (sortie.id === 7 && session.front.wallNm > 0.5) {
    setGoalDone(progress, 'swell');
    session.flags.landedStrip31 = true;
  }
  if (sortie.id === 6 && (session.flags.cratesDropped ?? 0) >= 3) setGoalDone(progress, 'drop3');
  if (sortie.id === 5) setGoalDone(progress, 'escort');
  if (sortie.id === 2) setGoalDone(progress, 'karst');
  if (sortie.id === 8) setGoalDone(progress, 'arch');
  // stage advance at touchdown
  let stage = session.stageIndex;
  while (stage < sortie.stages.length - 1 && stageComplete(sortie, stage, progress)) stage += 1;
  session.stageIndex = stage;

  // apply damage
  const damageApplied = {};
  for (const [part, amount] of Object.entries(grade.damage ?? {})) {
    if (amount > 0) {
      let amt = amount;
      if (part === 'hull') amt *= mods.hullDamageMult;
      if (part === 'leftFloat' || part === 'rightFloat') amt *= mods.floatDamageMult;
      applyDamage(session.damage, part, amt);
      damageApplied[part] = Math.round(amt);
    }
  }
  session.airframePct = overallAirframe(session.damage);
  recordEvent(session.recorder, 'touchdown', `TOUCHDOWN ${grade.label}`, flight.time, { alt: 0, sink: grade.sinkFpm });
  session.recorder.touchdown = { ...td, grade: grade.grade };

  if (grade.grade === 'CRASH') {
    session.screen = 'failed';
    session.failReason = 'hard';
    session.radio = radioLine('landing', { text: `Hai Au 07 is down hard at ${sortie.name}. We are sending help.` });
    return { grade, failed: true };
  }

  // rescues for all other sorties
  if (sortie.id !== 4) {
    session.rescued += rescuedThisSortie;
    session.stats.rescued = session.rescued;
  }
  if (sortie.id === 6 && (session.flags.cratesDropped ?? 0) >= 3) session.flags.cratesDropped = session.flags.cratesDropped;
  if (sortie.id === 9) {
    session.flags.lastCrewLoaded = true;
    session.flags.flaredPier3 = true;
  }
  if (session.front.wallNm < 5 && sortie.id === 9) session.flags.wallUnder5AtFinish = true;
  if (session.flags.forfeitRings > 0) session.flags.forfeitRings = 0;

  // score
  const landingPoints = grade.points;
  const rescueBonus = sortie.rescues * SCORE_TABLE.rescue + sortie.rescues * (mods.rescueBonus ?? 0);
  const stageBonus = sortie.stages.length * SCORE_TABLE.stage;
  const sortieBonus = SCORE_TABLE.sortie;
  const precision = precisionBonus({ sinkFpm: grade.sinkFpm, offsetM: grade.offsetM, crabDeg: grade.crabDeg });
  const sortieScore = Math.round(session.sortiePoints + landingPoints + rescueBonus + stageBonus + sortieBonus + precision);
  session.completedScore += sortieScore;
  session.livePoints = 0;
  session.sortiePoints = 0;
  session.stats.stagesDone = (session.stats.stagesDone ?? 0) + sortie.stages.length;
  session.stats.sortiesDone = (session.stats.sortiesDone ?? 0) + 1;

  const goalsDone = goalsDoneCount(sortie, progress);
  const goalsTotal = sortie.goals.length;
  let sortieGrade = grade.grade;
  if (grade.grade === 'S' && goalsDone < goalsTotal) sortieGrade = 'A';
  if (grade.grade === 'S' && sortie.id === 4 && grade.hard) sortieGrade = 'A';

  const result = {
    sortieId: sortie.id,
    name: sortie.name,
    grade: sortieGrade,
    landingGrade: grade.grade,
    greaser: grade.greaser,
    hardLanding: grade.hard,
    sinkFpm: grade.sinkFpm,
    speedKt: grade.speedKt,
    offsetM: grade.offsetM,
    crabDeg: grade.crabDeg,
    score: sortieScore,
    completed: true,
    points: landingPoints,
    gearBefore: Math.round(gearBefore),
    gearAfter: Math.round(session.damage.gear),
    hullBefore: Math.round(hullBefore),
    hullAfter: Math.round(session.damage.hull),
    floatBefore: Math.round(floatBefore),
    floatAfter: Math.round(session.damage.leftFloat),
    goalsDone,
    goalsTotal,
  };
  session.results.push(result);
  session.landingResults.push({
    sortieId: sortie.id,
    grade: grade.grade,
    points: landingPoints,
    sinkFpm: grade.sinkFpm,
    offsetM: grade.offsetM,
    crabDeg: grade.crabDeg,
    greaser: grade.greaser,
    hard: grade.hard,
  });
  session.totalFlightTimeSec += flight.time;
  session.score = liveScore(session);
  session.best = Math.max(session.best, session.score);
  session.radio = radioLine('landing', { text: `Hai Au 07 is down on ${sortie.surface === 'strip' ? 'strip' : 'lane'} ${sortie.runway}. ${grade.label} at ${grade.sinkFpm} fpm.` });

  if (session.sortieIndex >= SORTIES.length - 1) {
    finishRun(session);
  } else {
    // During turnaround sortieIndex is the NEXT sortie to fly.
    session.sortieIndex += 1;
    session.screen = 'turnaround';
    session.refitOffer = rollRefitOffer(session.refits, session.rng ?? createRng(session.seed + 5), { maxTier: session.sortieIndex <= 3 ? 2 : 3, preferStorm: session.sortieIndex >= 4 });
    saveSlot(session);
  }
  return { grade, result, failed: false };
}

function finishRun(session) {
  session.screen = 'debrief';
  // First pass: score without feat points, then evaluate feats, then final score.
  const base = computeFinalScore(session);
  session.totals = { finalScore: base };
  session.feats = evaluateFeats(session);
  const withFeats = computeFinalScore(session);
  session.totals.finalScore = withFeats;
  session.finalScore = withFeats;
  session.score = withFeats;
  session.best = Math.max(session.best, withFeats);
  session.radio = radioLine('debrief', {});
}

export function stepSession(session, input, dt) {
  if (session.screen !== 'flight' || session.paused) return { events: [] };
  if (session.decision) return { events: [], waitingDecision: true };
  const sortie = sortieByIndex(session.sortieIndex);
  const flight = session.flight;
  if (!flight) return { events: [] };
  if (flight.landed || flight.crashed) return { events: [] };

  const mods = refitModifiers(session.refits);
  const front = session.front;
  advanceFront(front, dt);
  session.landfallSec = Math.max(0, session.landfallSec - dt);
  if (session.landfallSec <= 0 || front.wallNm <= 0) {
    session.screen = 'failed';
    session.failReason = 'wall';
    recordEvent(session.recorder, 'fail', 'CAUGHT BY THE WALL', flight.time, { alt: flight.alt });
    session.radio = radioLine('landing', { text: 'The wall is on top of you. Hai Au 07 is lost.' });
    return { events: [{ type: 'wall' }] };
  }

  const gust = gustAt(session.cells, flight, front, mods);
  const downdraught = downdraughtFpmAt(session.cells, flight, front);
  const sea = seaStateFor(front, front.gustNow, front.time, { swellM: front.swellM });
  session.sea = sea;
  const dmgEffects = damageEffects(session.damage);
  const fuelKgNow = session.fuelKg ?? fuelKgFor(session.fuelPct ?? 0.5);
  const env = {
    sortie,
    mods,
    gust,
    downdraughtFpm: downdraught,
    climbPenaltyFpm: session.climbPenaltyFpm ?? 0,
    dragKt: dmgEffects.dragKt,
    weightFactor: 1 + (session.fuelPct ?? 0.5) * 0.08,
  };
  flight.fuelPct = session.fuelPct;
  flight.fuelKg = fuelKgNow;
  flight.yawBias = dmgEffects.pullLeftDeg * (0.4 + flight.throttle * 0.6);
  flight.downdraughtFpm = downdraught;

  const events = stepFlight(flight, input, dt, env);
  session.elapsedFlightSec += dt;
  flight.time = session.elapsedFlightSec;

  // fuel burn
  const used = consumeFuel(flight, dt, mods);
  session.fuelPct = flight.fuelPct;
  session.fuelKg = flight.fuelKg;
  if (session.fuelKg <= 0.5 && !flight.landed) {
    session.screen = 'failed';
    session.failReason = 'fuel';
    recordEvent(session.recorder, 'fail', 'DRY TANKS', flight.time, { alt: flight.alt });
    return { events: [{ type: 'fuel' }] };
  }

  // clean turn
  const cleanAwarded = updateCleanTurn(flight, session.turnTracker, dt);
  if (cleanAwarded) {
    registerGood(session.ladder, { cleanTurn: true });
    session.stats.cleanTurns = (session.stats.cleanTurns ?? 0) + 1;
    session.sortieStats.cleanTurns += 1;
    session.stats.maxCleanTurnsInSortie = Math.max(session.stats.maxCleanTurnsInSortie ?? 0, session.sortieStats.cleanTurns);
    session.sortiePoints += SCORE_TABLE.cleanTurn;
    addLivePoints(session, SCORE_TABLE.cleanTurn, 'cleanTurn', 'CLEAN TURN');
    const verdict = cleanTurnVerdict(flight);
    session.verdict = { title: 'CLEAN TURN', detail: verdict.detail, until: flight.time + 2.4 };
    recordEvent(session.recorder, 'clean-turn', 'CLEAN TURN', flight.time, { alt: flight.alt });
  }
  session.stats.bestLadder = Math.max(session.stats.bestLadder ?? 0, session.ladder.streak);
  tickLadder(session.ladder, dt);

  // rings and gates
  for (const ev of checkRings(flight, session.rings, session.ladder)) processRingEvent(session, flight, ev);
  for (const ev of checkSpeedGates(flight, session.gates)) processGateEvent(session, flight, ev);

  // gust cells: clean threading pays, wings-level low-speed hit costs
  if (gust.inCore && gust.cell) {
    if (gust.clean && !gust.cell.cleanThreaded) {
      gust.cell.cleanThreaded = true;
      session.stats.cleanCells = (session.stats.cleanCells ?? 0) + 1;
      session.sortieStats.cells += 1;
      registerGood(session.ladder, { step: 1 });
      session.sortiePoints += 500;
      session.stats.bonusPoints = (session.stats.bonusPoints ?? 0) + 500;
      addLivePoints(session, 500, 'cell', 'CELL THREADED');
      recordEvent(session.recorder, 'gust-clean', `CELL ${gust.cell.label} THREADED`, flight.time, { alt: flight.alt });
    } else if (!gust.clean && !gust.cell.penalized) {
      gust.cell.penalized = true;
      breakStreak(session.ladder, 'caught wings-level in gust');
      recordEvent(session.recorder, 'gust-hit', `GUST HIT ${Math.round(gust.gustKt)} KT`, flight.time, { alt: flight.alt });
    }
  }
  // radio warning 20 s before a cell
  const warning = gustWarning(session.cells, flight, 20 + (mods.warnLeadSec ?? 0));
  if (warning) {
    session.lastWarning = warning;
    session.radio = radioLine('cellWarning', { text: warning.text, gustKt: warning.gustKt });
    recordEvent(session.recorder, 'warning', `CELL WARNING ${warning.gustKt} KT`, flight.time, { alt: flight.alt });
  }
  // spawn cells ahead as the course opens
  if (flight.s < sortie.courseLength - 0.3) spawnCellAhead(session.cells, flight, sortie, session.rng ?? createRng(session.seed + 3), front);

  // auto goals and stage advance
  updateSortieMarks(session, flight, sortie);
  const prevStage = session.stageIndex;
  if (!(sortie.holdStageUntilLanding && session.stageIndex === 0)) {
    const boundaryStage = stageIndexForBoundary(sortie, flight.s);
    if (boundaryStage > session.stageIndex) session.stageIndex = boundaryStage;
  }
  if (sortie.id === 9 && session.stageIndex >= 2) setGoalDone(session.goalProgress, 'land24');
  const advanced = advanceStage(sortie, session.stageIndex, session.goalProgress);
  if (advanced > session.stageIndex) session.stageIndex = advanced;
  if (session.stageIndex !== prevStage) {
    recordEvent(session.recorder, 'stage', `STAGE ${session.stageIndex + 1}`, flight.time, { alt: flight.alt });
  }

  // decisions
  if (!session.decision) {
    const fuelState = fuelStateFor(
      {
        ...flight,
        fuelPct: session.fuelPct,
        fuelKg: session.fuelKg,
        distanceToRunwayNm: Math.max(0.1, sortie.courseLength - flight.s),
        runwayInReach: true,
      },
      mods,
    );
    if (!session.bingoOffered && flight.s > sortie.courseLength * 0.35 && fuelState.fuelKg < fuelState.bingoKg) {
      session.bingoOffered = true;
      session.decision = evaluateBingo(flight, sortie, fuelState);
      session.radio = radioLine('bingo', { runway: sortie.runway });
      recordEvent(session.recorder, 'decision', 'BINGO FUEL', flight.time, { alt: flight.alt });
    } else if (shouldOfferGoAround(flight, sortie, session.goAroundOffered)) {
      session.goAroundOffered = true;
      session.decision = createGoAroundDecision(flight, sortie);
      session.radio = radioLine('goAround', { lane: sortie.runway });
      recordEvent(session.recorder, 'decision', 'GO AROUND?', flight.time, { alt: flight.alt });
    }
  }

  // recorder sampling
  session.recAccum += dt;
  if (session.recAccum >= 0.25) {
    session.recAccum = 0;
    recordSample(session.recorder, flight, flight.time);
  }

  // touchdown / crash / missed
  if (events.touchdown) {
    const result = processTouchdown(session, flight, sortie, events.touchdown);
    return { events, result };
  }
  if (events.crash) {
    session.screen = 'failed';
    session.failReason = events.crash;
    recordEvent(session.recorder, 'crash', 'CRASH', flight.time, { alt: 0 });
    return { events };
  }
  if (events.missed) {
    session.screen = 'failed';
    session.failReason = 'overrun';
    recordEvent(session.recorder, 'missed', 'OVER RAN THE LANE', flight.time, { alt: flight.alt });
    return { events };
  }

  session.score = liveScore(session);
  session.best = Math.max(session.best, session.score);
  return { events };
}

export function applyTurnaroundChoice(session, choice, refitOffer = session.refitOffer) {
  const res = applyTurnaround(session, choice, refitOffer);
  saveSlot(session);
  startSortie(session, session.sortieIndex);
  return res;
}

export function rerollTurnaround(session) {
  const rng = session.rng ?? createRng(session.seed + session.sortieIndex + 31);
  session.refitOffer = rerollRefit(session, rng);
  saveSlot(session);
  return session.refitOffer;
}

// ------------------------------------------------------------------ view models

function airframeLines(damage) {
  const lines = [];
  const fl = floatLine(damage);
  if ((damage.leftFloat ?? 100) < 60) lines.push(fl);
  const el = engineLine(damage);
  if ((damage.rightEngine ?? 100) < 100 || (damage.leftEngine ?? 100) < 100) lines.push(el);
  if (lines.length < 2 && (damage.hull ?? 100) < 70) lines.push({ label: `HULL ${Math.round(damage.hull)}%`, detail: 'hull weeping at the chine', color: '#ffb23e' });
  if (lines.length < 2 && (damage.gear ?? 100) < 85) lines.push({ label: `GEAR ${Math.round(damage.gear)}%`, detail: 'gear strained: take the water', color: '#ffb23e' });
  if (lines.length === 0) {
    lines.push({ label: 'AIRFRAME SOUND', detail: 'hull and floats ready', color: '#3f9a6a' });
    lines.push({ label: 'ENGINES 100%', detail: 'both turning clean', color: '#3f9a6a' });
  } else if (lines.length === 1) {
    lines.push({ label: `HULL ${Math.round(damage.hull ?? 100)}%`, detail: 'hull sound', color: '#3f9a6a' });
  }
  return lines.slice(0, 2);
}

export function buildHudModel(session) {
  const sortie = sortieByIndex(session.sortieIndex);
  const flight = session.flight;
  const front = session.front;
  const mods = refitModifiers(session.refits);
  const phase = frontLabel(front.frontIndex, front.phase);
  const ladder = ladderState(session.ladder);
  const goals = goalsSummary(sortie, session.stageIndex, session.goalProgress);
  const forecast = frontForecast(front, session.landfallSec);
  const next = nextRing(session.rings, flight);
  const ringTotal = session.rings.length;
  const fuelState = fuelStateFor(
    {
      ...flight,
      fuelPct: session.fuelPct,
      fuelKg: session.fuelKg,
      distanceToRunwayNm: Math.max(0.05, sortie.courseLength - flight.s),
      runwayInReach: true,
    },
    mods,
  );
  const fd = fuelDisplay(fuelState);
  const burn = fuelState.burnPerMin;
  const wind = runwayWind(front, sortie.courseHeading, 310);
  const remaining = Math.max(0, sortie.courseLength - flight.s);
  const onGlide = isOnGlideslope(flight, sortie);
  const dd = downdraughtAt(session.cells, flight, front);
  const ringInfo = next ? ringCallout(next, flight, ringTotal) : null;
  const moment = ladderMoment(session.ladder);
  const verdicts = {};
  if (session.verdict && flight.time <= (session.verdict.until ?? 0)) {
    if (session.verdict.title === 'CLEAN TURN') verdicts.cleanTurn = { title: session.verdict.title, detail: session.verdict.detail };
    else verdicts.onSpeed = { title: session.verdict.title, detail: session.verdict.detail };
  }
  const airframePct = overallAirframe(session.damage);
  const temps = engineTemps(flight, session.damage, mods);
  const note = engineNote(flight.throttle, flight.ias, session.damage);
  const hotEng = temps.hot || (session.damage.rightEngine ?? 100) < 80;

  const model = {
    screen: 'flight',
    view: session.view,
    seed: session.seed,
    sortie,
    sortieIndex: session.sortieIndex,
    sortieCount: SORTIES.length,
    sortieName: sortie.name,
    location: sortie.location,
    landfallSec: session.landfallSec,
    rescued: session.rescued,
    rescuedTotal: COUNTS.rescues,
    score: liveScore(session),
    best: Math.max(session.best, liveScore(session)),
    heading: flight.heading,
    alt: flight.alt,
    ias: flight.ias,
    speed: flight.speed,
    bank: flight.bank,
    pitch: flight.pitch,
    vsFpm: flight.vsFpm,
    throttle: flight.throttle,
    runway: sortie.runway,
    flight,
    front: {
      ...front,
      name: phase.frontName,
      icon: phase.frontIcon,
      phaseLabel: phase.phaseLabel,
      sub: `${phase.phaseLabel} - GUST ${Math.round(front.gustNow)} KT - WALL ${front.wallNm.toFixed(1)} NM BEHIND`,
    },
    frontTrack: null,
    ladder: { ...ladder, cells: ladderCells(session.ladder) },
    goals: {
      stageLabel: goals.stageLabel,
      goalsLabel: goals.goalsLabel,
      title: goals.title,
      rows: goals.rows,
      footer: session.view === 'cockpit' ? `SWELL ${(session.sea?.swellM ?? 1).toFixed(1)} M - LANE ${sortie.runway} LIT` : null,
    },
    speedTape: { value: flight.ias, gateLow: next?.gateLow ?? 72, gateHigh: next?.gateHigh ?? 84 },
    chart: {
      label: `CHART ${flight.s.toFixed(1)} NM`,
      rings: session.rings.map((r) => ({ s: r.s, lat: r.lat, threaded: r.threaded || r.missed })),
      cells: session.cells,
      planeS: flight.s,
      planeLat: flight.lat,
      courseLength: sortie.courseLength,
      runway: sortie.runway,
    },
    forecast,
    airframe: { pct: airframePct, damage: session.damage, lines: airframeLines(session.damage) },
    fuel: {
      pct: fd.pct,
      kg: fd.kg,
      line1: `${fd.kg} KG - BURN ${burn.toFixed(2)}`,
      line2: `RANGE ${fd.range} NM - ${fd.endurance} MIN`,
      line3: `RWY ${sortie.runway} ${fd.inReach ? 'IN REACH' : 'OUT OF REACH'}`,
      inReach: fd.inReach,
    },
    decision: session.decision,
    refits: {
      count: session.refits.length,
      total: REFITS.length,
      owned: session.refits,
      stormEyes: stormEyesCount(session.refits),
      stormEyesTotal: 6,
      gustSoftPct: Math.round((1 - gustSoftening(session.refits)) * 100),
    },
    radio: session.radio ?? radioLine('intro', { frontName: phase.frontName, runway: sortie.runway, gustKt: Math.round(front.gustNow), wallNm: front.wallNm.toFixed(1) }),
    instrument: {
      ias: flight.ias,
      alt: flight.alt,
      heading: flight.heading,
      bank: flight.bank,
      pitch: flight.pitch,
      vsFpm: flight.vsFpm,
      throttle: flight.throttle,
      flaps: flight.flaps,
      gearDown: flight.gearDown,
      fuelPct: session.fuelPct,
      fuelLeftPct: session.fuelPct,
      fuelRightPct: session.fuelPct,
      lowFuel: session.fuelPct <= 0.15,
      stalled: flight.stalled,
      hotEng,
      engineTemps: temps,
      rpm: note.rpm,
      landingLight: true,
      gustSlip: flight.gustSlip,
      yawBias: flight.yawBias,
    },
    callouts: {
      runway: {
        title: `RUNWAY ${sortie.runway}`,
        lines: [
          `${Math.max(0, remaining).toFixed(1)} NM - ${onGlide ? 'ON GLIDESLOPE' : 'CHECK GLIDESLOPE'}`,
          `XWIND ${Math.abs(wind.xwindKt)} KT - HEAD ${Math.abs(wind.headKt)}`,
        ],
      },
      ring: ringInfo
        ? {
            title: ringInfo.title,
            lines: [ringInfo.detail, ringInfo.status],
          }
        : null,
    },
    verdicts,
    moment,
    nextRing: next,
    ringTotal,
    cellsAhead: cellShaftsForScene(session.cells, flight, front, mods.cellSightMult ?? 1),
    cockpit: {
      finalApproach: remaining <= 1.2
        ? {
            title: 'FINAL APPROACH',
            detail: `SEA LANE ${sortie.runway} - ${remaining.toFixed(1)} NM - ${onGlide ? 'ON GLIDESLOPE' : 'CHECK GLIDESLOPE'}`,
          }
        : null,
      downdraught: { active: dd.active, fpm: dd.fpm, text: dd.label },
      checklist: landingChecklist(flight, sortie),
    },
    showChart: session.showChart,
    paused: session.paused,
  };
  return model;
}

export function buildTurnaroundModel(session) {
  const cards = turnaroundCards(session, session.refitOffer);
  const board = SORTIES.map((s, i) => {
    const res = session.results.find((r) => r.sortieId === s.id);
    let status = 'locked';
    if (res) status = 'done';
    else if (i === session.sortieIndex) status = 'next';
    return { id: s.id, name: s.name, icon: s.icon, grade: res?.grade ?? null, status };
  });
  return {
    screen: 'turnaround',
    seed: session.seed,
    sortieIndex: session.sortieIndex,
    sortiesFlown: session.results.length,
    landfallSec: session.landfallSec,
    landfallBar: formatHMin(session.landfallSec),
    board,
    airframe: {
      pct: overallAirframe(session.damage),
      damage: session.damage,
      fuelPct: Math.round(session.fuelPct * 100),
      fuelKg: Math.round(session.fuelKg ?? fuelKgFor(session.fuelPct)),
      payload: 'NONE',
      refits: session.refits.length,
      rescued: session.rescued,
      slot: slotSummary({ sortieIndex: session.sortieIndex, landfallSec: session.landfallSec }) ?? { label: 'SAVE SLOT 1 - 0% - 90 MIN LEFT' },
    },
    cards,
    sessionForQuote: session,
    hoveredCard: session.hoveredCard ?? null,
  };
}

export function buildDebriefModel(session) {
  const results = session.results ?? [];
  const finalScore = session.finalScore ?? computeFinalScore(session);
  const grade = finalGrade(finalScore);
  const lastLanding = session.landingResults?.[session.landingResults.length - 1] ?? {};
  const lastResult = results[results.length - 1] ?? {};
  const td = {
    sink: lastLanding.sinkFpm ?? lastResult.sinkFpm ?? 0,
    speed: lastLanding.speedKt ?? lastResult.speedKt ?? 0,
    offCl: lastLanding.offsetM ?? lastResult.offsetM ?? 0,
    crab: lastLanding.crabDeg ?? lastResult.crabDeg ?? 0,
    runway: sortieByIndex(session.sortieIndex).runway,
  };
  const stats = [
    { label: 'SORTIES', value: `${results.length}/9` },
    { label: 'RESCUED', value: `${session.rescued}/9` },
    { label: 'RINGS', value: `${session.stats.ringsThreadedTotal ?? 0}` },
    { label: 'BEST LADDER', value: (session.stats.bestLadder ?? 0) >= 8 ? 'ON RAILS' : (session.stats.bestLadder ?? 0) >= 4 ? 'IN THE GROOVE' : (session.stats.bestLadder ?? 0) >= 2 ? 'SMOOTH' : 'STEADY' },
    { label: 'CLEAN TURNS', value: `${session.stats.cleanTurns ?? 0}` },
    { label: 'FUEL LEFT', value: `${Math.round((session.fuelPct ?? 0) * 100)}%` },
    { label: 'DAMAGE TAKEN', value: `${100 - overallAirframe(session.damage)}%` },
    { label: 'TIME', value: formatClock(session.totalFlightTimeSec ?? 0) },
  ];
  return {
    screen: 'debrief',
    seed: session.seed,
    debrief: {
      title: 'EVERYONE HOME',
      landfallLine: `TYPHOON No. 9 MADE LANDFALL ${formatClock(session.landfallSec)} AFTER HAI AU 07 TOUCHED DOWN - ${session.rescued}/9 RESCUED`,
      recorder: session.recorder,
      graphAxis: { altMax: Math.max(720, Math.ceil((session.recorder.maxAlt + 20) / 100) * 100), speedMax: Math.max(116, Math.ceil((session.recorder.maxSpeed + 10) / 10) * 10) },
      touchdown: td,
      grade,
      finalScore,
      newBest: finalScore >= (session.best ?? 0),
      stats,
      bars: scoreBySortie(session),
      fronts: frontByIndex ? [0, 1, 2].map((i) => ({ name: frontByIndex(i).name, icon: frontByIndex(i).icon, outrun: true })) : [],
      feats: { earnedIds: session.feats ?? [], total: FEATS.length },
      incident: buildIncidentLog(results, sortieNameById),
      seed: session.seed,
      sorties: results.length,
    },
  };
}

export function buildTitleModel(session) {
  const slot = loadSlot();
  return {
    screen: 'title',
    seed: session.seed,
    counts: COUNTS,
    slot: slot ? slotSummary(slot) : null,
    best: session.best ?? 0,
  };
}
