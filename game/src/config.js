// Fixed logical frame, palette, typography and panel geometry for EMBER WAKE.
// Every screen is drawn at 1024x640 and scaled to the window by main.js.

export const W = 1024;
export const H = 640;

export const PALETTE = {
  navy: '#0b1c2c',
  navy2: '#10293d',
  deep: '#07131f',
  deepest: '#040c14',
  teal: '#0f4c5c',
  tealMid: '#1b6b73',
  sea: '#2a8a8a',
  seaDark: '#0e3f4a',
  seaLight: '#57b4ad',
  amber: '#ffb23e',
  amberHot: '#ff8a1f',
  amberPale: '#ffd58a',
  orange: '#ff7a2f',
  sun: '#ffd27a',
  cream: '#f2e6c9',
  cream2: '#e8d8b4',
  paper: '#f4ead2',
  paperShade: '#dfcda6',
  ink: '#1a2430',
  inkSoft: '#3d4a55',
  inkFaint: '#6d756f',
  red: '#d9432f',
  redDark: '#8f241c',
  redBright: '#ff5a3c',
  green: '#3f9a6a',
  greenBright: '#6fd39a',
  brass: '#b98a4a',
  brassDark: '#6e4f2a',
  brassLight: '#e3bd7a',
  steel: '#8fa0a8',
  white: '#fff8e8',
  cloud: '#1a2b3b',
  cloudLight: '#31485a',
  karst: '#12313c',
  karstFar: '#1d4a57',
  karstNear: '#0a222d',
};

export const FONTS = {
  display: '"Impact", "Haettenschweiler", "Arial Narrow", sans-serif',
  ui: '"Bahnschrift", "Arial Narrow", "Segoe UI", sans-serif',
  mono: '"Consolas", "Courier New", monospace',
  serif: '"Georgia", "Times New Roman", serif',
};

export const TANK_KG = 904;
export const BINGO_RESERVE_MIN = 20;
export const INITIAL_LANDFALL_SEC = 90 * 60;
export const MAX_DT = 1 / 20;

// Cover / chase flight layout. The scene is the large centre block; panels hug it.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1024, h: 64 },
  frontBar: { x: 150, y: 64, w: 610, h: 30 },
  headingTape: { x: 352, y: 95, w: 300, h: 22 },
  goals: { x: 8, y: 100, w: 164, h: 168 },
  speed: { x: 8, y: 274, w: 164, h: 120 },
  chart: { x: 8, y: 400, w: 164, h: 112 },
  scene: { x: 178, y: 118, w: 570, h: 364 },
  altTape: { x: 752, y: 118, w: 40, h: 364 },
  airframe: { x: 798, y: 100, w: 218, h: 148 },
  fuel: { x: 798, y: 254, w: 218, h: 62 },
  decision: { x: 798, y: 322, w: 218, h: 110 },
  refits: { x: 798, y: 438, w: 218, h: 74 },
  radio: { x: 178, y: 482, w: 570, h: 30 },
  panel: { x: 0, y: 512, w: 1024, h: 110 },
  keys: { x: 0, y: 622, w: 1024, h: 18 },
};

// Cockpit layout keeps the same top bar and instrument panel, with a readout band
// above the windscreen and a taped water-landing checklist inside the scene.
export const COCKPIT_LAYOUT = {
  topBar: LAYOUT.topBar,
  frontBar: LAYOUT.frontBar,
  readout: { x: 178, y: 96, w: 570, h: 36 },
  scene: { x: 178, y: 132, w: 570, h: 350 },
  altTape: { x: 752, y: 132, w: 40, h: 350 },
  goals: { x: 8, y: 132, w: 164, h: 138 },
  speed: { x: 8, y: 276, w: 164, h: 118 },
  chart: { x: 8, y: 400, w: 164, h: 112 },
  decision: { x: 798, y: 132, w: 218, h: 154 },
  airframe: { x: 798, y: 292, w: 218, h: 108 },
  fuel: { x: 798, y: 406, w: 218, h: 62 },
  refits: { x: 798, y: 474, w: 218, h: 38 },
  checklist: { x: 590, y: 300, w: 150, h: 138 },
  radio: LAYOUT.radio,
  panel: LAYOUT.panel,
  keys: LAYOUT.keys,
};

// Turnaround screen geometry. Cards are hit-tested by turnaroundScreen.js.
export const TURNAROUND_LAYOUT = {
  title: { x: 24, y: 14, w: 360, h: 58 },
  ribbon: { x: 392, y: 24, w: 150, h: 30 },
  blackBar: { x: 0, y: 98, w: 1024, h: 28 },
  sortieBoard: { x: 20, y: 136, w: 230, h: 214 },
  airframe: { x: 790, y: 136, w: 214, h: 214 },
  mechanic: { x: 260, y: 268, w: 300, h: 82 },
  cards: [
    { x: 20, y: 362, w: 312, h: 234 },
    { x: 342, y: 362, w: 312, h: 234 },
    { x: 664, y: 362, w: 312, h: 234 },
  ],
  bottomStrip: { x: 0, y: 604, w: 1024, h: 36 },
};

// Debrief screen geometry.
export const DEBRIEF_LAYOUT = {
  title: { x: 24, y: 8, w: 500, h: 54 },
  blackBar: { x: 0, y: 64, w: 1024, h: 28 },
  recorder: { x: 20, y: 104, w: 480, h: 428 },
  topRight: { x: 512, y: 104, w: 492, h: 182 },
  bars: { x: 512, y: 296, w: 248, h: 236 },
  fronts: { x: 770, y: 296, w: 234, h: 112 },
  feats: { x: 770, y: 418, w: 234, h: 114 },
  incident: { x: 512, y: 540, w: 492, h: 28 },
  buttons: { x: 512, y: 578, w: 492, h: 34 },
  seedLine: { x: 512, y: 618, w: 492, h: 16 },
};

export const CARD_SHADOW = 'rgba(2, 8, 14, 0.45)';
export const INK_ON_PAPER = '#1b2630';
