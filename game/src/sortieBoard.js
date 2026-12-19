// The nine rescue sorties, their stages, goals, rescue counts and runway data.
// Every count shown in the title is derived from these arrays (see counts.js).

const G = (id, type, label, target = 1) => ({ id, type, label, target });

export const SORTIES = [
  {
    id: 1,
    name: 'CHECK RIDE',
    job: 'Circuit and landing.',
    icon: 'check',
    frontIndex: 0,
    phase: 1,
    courseHeading: 90,
    courseLength: 2.1,
    stageBoundaries: [],
    surface: 'water',
    runway: '09',
    location: 'HA LONG BAY - CHECK CIRCUIT',
    rescues: 0,
    ringCount: 6,
    gateCount: 4,
    startAlt: 420,
    startSpeed: 88,
    fuelStartPct: 0.86,
    goals: [
      G('rings', 'rings', 'Thread 6 rings', 6),
      G('gates', 'gates', 'Hold speed gates {v}/{t} on speed', 4),
      G('land09', 'land', 'Land on sea lane 09'),
    ],
    stages: [{ name: 'CIRCUIT AND LANDING', goalIds: ['rings', 'gates', 'land09'] }],
  },
  {
    id: 2,
    name: 'THE NARROWS',
    job: 'Gorge run against the clock.',
    icon: 'narrows',
    frontIndex: 0,
    phase: 1,
    courseHeading: 132,
    courseLength: 2.8,
    stageBoundaries: [0.56],
    surface: 'water',
    runway: '13',
    location: 'HA LONG BAY - THE NARROWS',
    rescues: 0,
    ringCount: 8,
    gateCount: 6,
    startAlt: 380,
    startSpeed: 90,
    fuelStartPct: 0.84,
    goals: [
      G('rings', 'rings', 'Thread 8 rings', 8),
      G('gates', 'gates', 'Hold speed gates {v}/{t} on speed', 6),
      G('karst', 'arch', 'Clear the karst gate'),
      G('land13', 'land', 'Land on sea lane 13'),
    ],
    stages: [
      { name: 'THE GORGE', goalIds: ['rings', 'gates'] },
      { name: 'SEA LANE 13', goalIds: ['karst', 'land13'] },
    ],
  },
  {
    id: 3,
    name: 'STORM WARNING',
    job: 'Flares over five fleets.',
    icon: 'flare',
    frontIndex: 0,
    phase: 2,
    courseHeading: 180,
    courseLength: 2.6,
    stageBoundaries: [0.55],
    surface: 'water',
    runway: '18',
    location: 'HA LONG BAY - FIVE FLEETS',
    rescues: 0,
    ringCount: 6,
    gateCount: 4,
    startAlt: 360,
    startSpeed: 88,
    fuelStartPct: 0.82,
    goals: [
      G('flare5', 'flare', 'Flare onto five fleets', 5),
      G('rings', 'rings', 'Thread 6 rings', 6),
      G('gates', 'gates', 'Hold speed gates {v}/{t} on speed', 4),
      G('land18', 'land', 'Land on sea lane 18'),
    ],
    stages: [
      { name: 'FIVE FLEETS', goalIds: ['flare5', 'rings'] },
      { name: 'SEA LANE 18', goalIds: ['gates', 'land18'] },
    ],
  },
  {
    id: 4,
    name: 'MEDEVAC AT CUA VAN',
    job: 'Water landing and patient lift.',
    icon: 'medevac',
    frontIndex: 0,
    phase: 2,
    courseHeading: 242,
    courseLength: 2.4,
    stageBoundaries: [0.55],
    holdStageUntilLanding: true,
    surface: 'water',
    runway: '24',
    location: 'HA LONG BAY - CUA VAN',
    rescues: 1,
    ringCount: 6,
    gateCount: 4,
    startAlt: 340,
    startSpeed: 84,
    fuelStartPct: 0.78,
    goals: [
      G('land24', 'land', 'Land on sea lane 24'),
      G('load', 'load', 'Load the patient'),
      G('rings', 'rings', 'Thread 6 rings', 6),
      G('gates', 'gates', 'Hold speed gates {v}/{t} on speed', 4),
    ],
    stages: [
      { name: 'SEA LANE 24', goalIds: ['land24', 'load'] },
      { name: 'CUA VAN CLINIC', goalIds: ['rings', 'gates'] },
    ],
  },
  {
    id: 5,
    name: 'LOST JUNK',
    job: 'Fog search, escort Ba Sau.',
    icon: 'junk',
    frontIndex: 1,
    phase: 1,
    courseHeading: 205,
    courseLength: 3.0,
    stageBoundaries: [0.56],
    surface: 'water',
    runway: '05',
    location: 'HA LONG BAY - FOG BANK',
    rescues: 2,
    ringCount: 8,
    gateCount: 4,
    startAlt: 330,
    startSpeed: 86,
    fuelStartPct: 0.74,
    goals: [
      G('rings', 'rings', 'Thread 8 rings', 8),
      G('escort', 'escort', 'Escort Ba Sau'),
      G('gates', 'gates', 'Hold speed gates {v}/{t} on speed', 4),
      G('land05', 'land', 'Land on sea lane 05'),
    ],
    stages: [
      { name: 'FOG SEARCH', goalIds: ['rings', 'escort'] },
      { name: 'SEA LANE 05', goalIds: ['gates', 'land05'] },
    ],
  },
  {
    id: 6,
    name: 'SUPPLY RUN',
    job: 'Low, slow crate drops.',
    icon: 'crate',
    frontIndex: 1,
    phase: 2,
    courseHeading: 160,
    courseLength: 2.5,
    stageBoundaries: [0.54],
    surface: 'water',
    runway: '12',
    location: 'HA LONG BAY - FLOATING VILLAGE',
    rescues: 1,
    ringCount: 6,
    gateCount: 6,
    startAlt: 300,
    startSpeed: 82,
    fuelStartPct: 0.72,
    goals: [
      G('drop3', 'drop', 'Crate drops at the village', 3),
      G('rings', 'rings', 'Thread 6 rings', 6),
      G('gates', 'gates', 'Hold speed gates {v}/{t} on speed', 6),
      G('land12', 'land', 'Land on sea lane 12'),
    ],
    stages: [
      { name: 'CRATE DROPS', goalIds: ['drop3', 'rings'] },
      { name: 'SEA LANE 12', goalIds: ['gates', 'land12'] },
    ],
  },
  {
    id: 7,
    name: 'LIGHTHOUSE KEEPER',
    job: 'Cliff strip, beat the swell.',
    icon: 'lighthouse',
    frontIndex: 1,
    phase: 3,
    courseHeading: 310,
    courseLength: 2.9,
    stageBoundaries: [0.57],
    surface: 'strip',
    runway: '31',
    location: 'HA LONG BAY - LIGHTHOUSE CLIFF',
    rescues: 2,
    ringCount: 8,
    gateCount: 6,
    startAlt: 390,
    startSpeed: 90,
    fuelStartPct: 0.68,
    goals: [
      G('rings', 'rings', 'Thread 8 rings', 8),
      G('gates', 'gates', 'Hold speed gates {v}/{t} on speed', 6),
      G('land31', 'land', 'Land on cliff strip 31'),
      G('swell', 'swell', 'Beat the swell'),
    ],
    stages: [
      { name: 'CLIFF RUN', goalIds: ['rings', 'gates'] },
      { name: 'CLIFF STRIP 31', goalIds: ['land31', 'swell'] },
    ],
  },
  {
    id: 8,
    name: "HEAVEN'S GATE",
    job: 'Sick engine, through the arch.',
    icon: 'arch',
    frontIndex: 2,
    phase: 2,
    courseHeading: 265,
    courseLength: 2.7,
    stageBoundaries: [0.52],
    surface: 'water',
    runway: '16',
    location: "HA LONG BAY - HEAVEN'S GATE",
    rescues: 1,
    ringCount: 8,
    gateCount: 6,
    startAlt: 370,
    startSpeed: 88,
    fuelStartPct: 0.64,
    goals: [
      G('arch', 'arch', "Thread Heaven's Gate"),
      G('rings', 'rings', 'Thread 8 rings', 8),
      G('gates', 'gates', 'Hold speed gates {v}/{t} on speed', 6),
      G('land16', 'land', 'Land on sea lane 16'),
    ],
    stages: [
      { name: 'THE ARCH', goalIds: ['arch', 'rings'] },
      { name: 'SEA LANE 16', goalIds: ['gates', 'land16'] },
    ],
  },
  {
    id: 9,
    name: 'LAST LIGHT',
    job: 'Crew, flare, and the run home.',
    icon: 'lastlight',
    frontIndex: 2,
    phase: 3,
    courseHeading: 277,
    courseLength: 3.2,
    stageBoundaries: [0.36, 0.72],
    surface: 'water',
    runway: '27',
    location: 'HA LONG BAY - THE NARROWS',
    rescues: 2,
    ringCount: 12,
    gateCount: 16,
    startAlt: 460,
    startSpeed: 92,
    fuelStartPct: 0.58,
    goals: [
      G('land24', 'prep', 'Land on sea lane 24'),
      G('loadCrew', 'load', 'Load the last crew'),
      G('flare3', 'flare', 'Flare onto Pier 3'),
      G('rings', 'rings', 'Thread 12 rings', 12),
      G('gates', 'gates', 'Hold speed gates {v}/{t} on speed', 16),
      G('land27', 'land', 'Land 27 by landfall'),
    ],
    stages: [
      { name: 'PIER 3', goalIds: ['loadCrew', 'flare3'] },
      { name: 'THE NARROWS RUN', goalIds: ['rings', 'gates'] },
      { name: 'THE RUN HOME', goalIds: ['land24', 'loadCrew', 'flare3', 'rings', 'gates', 'land27'] },
    ],
  },
];

export function sortieByIndex(index) {
  return SORTIES[Math.max(0, Math.min(SORTIES.length - 1, index))];
}

export function sortieCount() {
  return SORTIES.length;
}

export function totalStages() {
  return SORTIES.reduce((sum, s) => sum + s.stages.length, 0);
}

export function totalRescues() {
  return SORTIES.reduce((sum, s) => sum + s.rescues, 0);
}

export function sortieGoal(sortie, goalId) {
  return sortie.goals.find((g) => g.id === goalId) ?? null;
}

export function sortieStage(sortie, stageIndex) {
  return sortie.stages[Math.max(0, Math.min(sortie.stages.length - 1, stageIndex))];
}

export function sortieShortName(sortie) {
  return `${sortie.id}. ${sortie.name}`;
}

export function sortieRunwayLabel(sortie) {
  return `${sortie.runway}`;
}

export function sortieSurfaceLabel(sortie) {
  return sortie.surface === 'strip' ? 'CLIFF STRIP' : 'SEA LANE';
}

export function allGoalIds(sortie) {
  return sortie.goals.map((g) => g.id);
}
