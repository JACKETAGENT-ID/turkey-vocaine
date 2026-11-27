// Tuning constants and the three stage layouts for The Long Way Home.
// One job: numbers and level data. Nothing here moves, draws or listens.

export const VIEW_W = 960;
export const VIEW_H = 600;

export const TURKEY_RADIUS = 14;
export const TURKEY_SPEED = 175;
export const DASH_MULTIPLIER = 1.9;
export const DASH_SECONDS = 0.32;
export const DASH_COST = 26;
export const STAMINA_MAX = 100;
export const STAMINA_REGEN = 16; // per second while not dashing
export const STAMINA_DASH_DRAIN = 0; // dash pays its cost up front
export const START_LIVES = 3;
export const PICKUP_SCORE = 10;
export const STAGE_SCORE = 250;
export const HIDE_STILL_SECONDS = 0.4; // stand still in a bush this long to vanish
export const HIDE_CLOSE_RANGE = 62; // a hidden turkey is still seen this close
export const LANTERN_RANGE = 235;
export const LANTERN_HALF_ANGLE = 0.46; // radians either side of facing
export const SUSPICION_GAIN = 58; // per second while spotted
export const SUSPICION_LOSS = 32; // per second while unseen
export const CHASE_LOSE_SECONDS = 2.5; // out of sight this long: farmer searches
export const SEARCH_SECONDS = 3.2;
export const OVEN_HEAT_GAIN = 55; // per second inside the oven's glow
export const OVEN_HEAT_LOSS = 45;
export const RESPAWN_INVULN_SECONDS = 2.0;

// Muted forest palette with one warm kitchen light.
export const PALETTE = {
  groundFarm: '#7a7a4e',
  groundFarmDark: '#6b6b43',
  groundForest: '#5c6b45',
  groundForestDark: '#4f5e3c',
  groundRiver: '#6d7a52',
  groundRiverDark: '#5f6c48',
  fence: '#8a6b42',
  houseWall: '#a9805a',
  houseRoof: '#7c4a35',
  kitchenGlow: '#ffb347',
  ovenBody: '#4a4a52',
  ovenGlow: '#ff7a1a',
  bush: '#3e5c33',
  bushLight: '#55703f',
  treeTrunk: '#6b4a2e',
  treeTop: '#44592f',
  treeTopLight: '#5a7038',
  water: '#4a7a8a',
  waterDark: '#3a6678',
  log: '#7a5a35',
  hay: '#c9a44a',
  hayDark: '#b08d3a',
  table: '#8a6b42',
  tableDark: '#755a36',
  path: '#9a8a62',
  hudBack: 'rgba(20, 24, 16, 0.72)',
  hudText: '#f2e8c9',
  hudWarn: '#ffb347',
  hudDanger: '#ff6b4a',
  turkeyBody: '#8a5a2e',
  turkeyDark: '#6b4423',
  turkeyLight: '#a9743f',
  farmerShirt: '#7a8a9a',
  farmerOveralls: '#4a5a7a',
  farmerHat: '#d9b45a',
  lanternGlow: 'rgba(255, 179, 71, 0.20)',
};

function rect(x, y, w, h) { return { x, y, w, h }; }
function bush(x, y, r) { return { x, y, r }; }
function pickup(x, y, kind) { return { x, y, kind, taken: false }; }

// Each stage: the turkey starts at the bottom and must reach the exit gap
// in the fence at the top. Obstacles are solid rectangles; bushes hide;
// the oven is a heat circle; knives patrol straight segments.
export const STAGES = [
  {
    name: '1 · The Farmyard',
    intro: 'Dawn on the farm. The farmer is out with his lantern, the oven is already hot, and the carving knife is loose on the picnic tables. Slip past them all and reach the far fence.',
    ground: 'farm',
    start: { x: 480, y: 545 },
    exit: rect(852, 0, 88, 26),
    exitLabel: 'TO THE WOODS',
    obstacles: [
      rect(36, 18, 236, 108), // farmhouse
      rect(636, 84, 128, 54), // picnic table 1
      rect(636, 216, 128, 54), // picnic table 2
      rect(376, 224, 92, 58), // hay bale
      rect(516, 386, 92, 58), // hay bale
      rect(172, 386, 100, 58), // hay bale
    ],
    bushes: [bush(306, 128, 46), bush(700, 330, 52), bush(118, 512, 46), bush(856, 452, 50), bush(486, 128, 40)],
    pickups: [
      pickup(250, 250, 'corn'), pickup(420, 150, 'corn'), pickup(590, 150, 'corn'),
      pickup(330, 330, 'corn'), pickup(620, 440, 'corn'), pickup(760, 250, 'corn'),
      pickup(120, 300, 'corn'), pickup(880, 330, 'corn'), pickup(480, 470, 'corn'),
    ],
    oven: { x: 176, y: 142, r: 58 },
    knives: [{ ax: 620, ay: 168, bx: 812, by: 168, speed: 66 }],
    farmerWaypoints: [
      { x: 480, y: 300 }, { x: 300, y: 210 }, { x: 660, y: 260 }, { x: 480, y: 430 },
    ],
    farmerPatrolSpeed: 96,
    farmerChaseSpeed: 178,
    knifeSpeed: 66,
  },
  {
    name: '2 · The Autumn Forest',
    intro: 'Into the woods. The farmer knows these trails and walks them faster now. The knife glints between the fallen logs — hide in the brush and pick your moment.',
    ground: 'forest',
    start: { x: 480, y: 545 },
    exit: rect(436, 0, 88, 26),
    exitLabel: 'TO THE RIVER',
    obstacles: [
      rect(120, 90, 70, 150), // pine trunk cluster
      rect(760, 80, 70, 150),
      rect(300, 300, 150, 34), // fallen log
      rect(620, 380, 150, 34), // fallen log
      rect(90, 400, 60, 130),
      rect(820, 380, 60, 130),
    ],
    bushes: [
      bush(210, 210, 48), bush(480, 180, 52), bush(750, 300, 48), bush(250, 470, 50),
      bush(620, 120, 44), bush(880, 210, 44), bush(120, 300, 42), bush(540, 430, 46),
    ],
    pickups: [
      pickup(200, 140, 'acorn'), pickup(480, 90, 'acorn'), pickup(760, 160, 'acorn'),
      pickup(380, 240, 'acorn'), pickup(700, 240, 'acorn'), pickup(180, 380, 'acorn'),
      pickup(480, 350, 'acorn'), pickup(860, 480, 'acorn'), pickup(340, 510, 'acorn'),
    ],
    oven: null,
    knives: [
      { ax: 700, ay: 130, bx: 700, by: 430, speed: 88 },
      { ax: 220, ay: 420, bx: 480, by: 420, speed: 74 },
    ],
    farmerWaypoints: [
      { x: 480, y: 260 }, { x: 220, y: 320 }, { x: 720, y: 220 }, { x: 480, y: 470 },
      { x: 840, y: 300 },
    ],
    farmerPatrolSpeed: 112,
    farmerChaseSpeed: 192,
    knifeSpeed: 82,
  },
  {
    name: '3 · The Riverbank',
    intro: 'The river at last — home is on the far bank. Cross only on the logs, mind the knives on the bank, and do not let the lantern find you now.',
    ground: 'river',
    start: { x: 480, y: 545 },
    exit: rect(436, 0, 88, 26),
    exitLabel: 'HOME',
    river: rect(0, 96, 960, 78),
    bridges: [rect(246, 88, 92, 94), rect(622, 88, 92, 94)],
    obstacles: [
      rect(90, 300, 130, 36), // driftwood
      rect(740, 320, 130, 36), // driftwood
      rect(420, 420, 120, 34), // driftwood
    ],
    bushes: [
      bush(160, 220, 48), bush(480, 260, 52), bush(820, 220, 48), bush(250, 480, 48),
      bush(700, 480, 48), bush(480, 470, 40),
    ],
    pickups: [
      pickup(180, 330, 'berry'), pickup(480, 340, 'berry'), pickup(800, 350, 'berry'),
      pickup(290, 140, 'berry'), pickup(668, 140, 'berry'), pickup(480, 210, 'berry'),
      pickup(120, 480, 'berry'), pickup(860, 480, 'berry'), pickup(560, 510, 'berry'),
    ],
    oven: null,
    knives: [
      { ax: 130, ay: 250, bx: 480, by: 250, speed: 96 },
      { ax: 560, ay: 420, bx: 850, by: 420, speed: 88 },
    ],
    farmerWaypoints: [
      { x: 480, y: 330 }, { x: 200, y: 400 }, { x: 760, y: 400 }, { x: 480, y: 500 },
      { x: 480, y: 220 },
    ],
    farmerPatrolSpeed: 124,
    farmerChaseSpeed: 206,
    knifeSpeed: 92,
  },
];
