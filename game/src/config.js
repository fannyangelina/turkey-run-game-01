// config.js — one job: every tunable number, the palette, and the three stage
// layouts for Turkey Run. No logic lives here, only data.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WALL_T = 24; // thickness of the outer fence

export const PALETTE = {
  grassLight: '#8fce62',
  grassDark: '#79bd4e',
  dirt: '#c9a06a',
  dirtDark: '#b08a54',
  fence: '#8a5a2b',
  fenceDark: '#6f4520',
  barnRed: '#b23a2e',
  barnDark: '#8e2b22',
  hay: '#e8c85a',
  hayDark: '#c9a53a',
  corn: '#ffd23e',
  cornDark: '#e0a800',
  gate: '#7a4a1f',
  gateGlow: '#ffe27a',
  oven: '#4a4a55',
  ovenHot: '#ff5a2a',
  tile: '#d8cfc0',
  tileDark: '#bfb49e',
  counter: '#9c7b52',
  counterTop: '#d9b98a',
};

export const PLAYER = {
  radius: 20,
  walkSpeed: 190,
  dashSpeed: 430,
  dashTime: 0.32,
  dashCooldown: 2.4,
  hearts: 3,
  invulnTime: 2.0,
  hideRadius: 46, // must be inside a haystack to hide
};

export const FARMER = {
  radius: 22,
  patrolSpeed: 92,
  chaseSpeed: 168,
  searchSpeed: 120,
  sightRadius: 270,
  sightHalfAngle: 0.95, // radians either side of facing
  hearRadius: 70,
  hiddenSightRadius: 46,
  catchRadius: 30,
  searchTime: 3.0,
  loseTime: 2.2, // seconds out of sight before giving up the chase
};

export const DOG = {
  radius: 16,
  patrolSpeed: 125,
  chaseSpeed: 205,
  chaseTime: 2.0,
  barkRadius: 210,
  catchRadius: 26,
};

export const KNIFE = {
  radius: 16,
  speed: 150,
};

export const OVEN = {
  heatPerSecond: 0.85, // standing in the hot zone fills the heat meter
  coolPerSecond: 0.5,
};

// A stage is data: walls (rects), haystacks (circles), corn (points),
// gate (rect + spawn side), farmer waypoints, dog routes, oven, knife rail.
export const STAGES = [
  {
    name: 'Stage 1 — The Farmyard',
    par: 75,
    cornNeeded: 5,
    start: { x: 120, y: 620 },
    gate: { x: 1216, y: 320, w: 40, h: 90 },
    walls: [
      // barn block, top right
      { x: 880, y: 80, w: 240, h: 180 },
      // fence segments making lanes
      { x: 300, y: 120, w: 220, h: 22 },
      { x: 300, y: 300, w: 22, h: 180 },
      { x: 560, y: 420, w: 220, h: 22 },
      { x: 900, y: 380, w: 22, h: 200 },
      { x: 180, y: 480, w: 180, h: 22 },
    ],
    hay: [
      { x: 300, y: 540, r: 48 },
      { x: 700, y: 170, r: 48 },
      { x: 1010, y: 540, r: 48 },
    ],
    corn: [
      { x: 200, y: 140 },
      { x: 480, y: 210 },
      { x: 640, y: 620 },
      { x: 980, y: 300 },
      { x: 1120, y: 640 },
    ],
    farmer: {
      waypoints: [
        { x: 640, y: 360 },
        { x: 420, y: 180 },
        { x: 900, y: 180 },
        { x: 1080, y: 420 },
        { x: 700, y: 560 },
      ],
    },
    dogs: [
      { route: [{ x: 950, y: 330 }, { x: 1150, y: 330 }, { x: 1150, y: 560 }, { x: 950, y: 560 }] },
    ],
    oven: null,
    knife: null,
  },
  {
    name: 'Stage 2 — The Barn',
    par: 80,
    cornNeeded: 6,
    start: { x: 120, y: 120 },
    gate: { x: 40, y: 320, w: 40, h: 90 },
    walls: [
      // stall dividers
      { x: 300, y: 80, w: 22, h: 220 },
      { x: 300, y: 420, w: 22, h: 220 },
      { x: 620, y: 80, w: 22, h: 220 },
      { x: 620, y: 420, w: 22, h: 220 },
      { x: 940, y: 80, w: 22, h: 220 },
      { x: 940, y: 420, w: 22, h: 220 },
      { x: 420, y: 330, w: 200, h: 22 },
      { x: 760, y: 330, w: 180, h: 22 },
    ],
    hay: [
      { x: 470, y: 130, r: 48 },
      { x: 800, y: 590, r: 48 },
      { x: 1100, y: 130, r: 48 },
      { x: 180, y: 590, r: 48 },
    ],
    corn: [
      { x: 200, y: 360 },
      { x: 470, y: 620 },
      { x: 800, y: 130 },
      { x: 1080, y: 360 },
      { x: 640, y: 620 },
      { x: 1080, y: 620 },
    ],
    farmer: {
      waypoints: [
        { x: 470, y: 360 },
        { x: 800, y: 360 },
        { x: 1080, y: 480 },
        { x: 800, y: 620 },
        { x: 200, y: 480 },
      ],
    },
    dogs: [
      { route: [{ x: 420, y: 130 }, { x: 1080, y: 130 }] },
      { route: [{ x: 200, y: 620 }, { x: 1080, y: 620 }] },
    ],
    oven: null,
    knife: null,
  },
  {
    name: 'Stage 3 — The Kitchen',
    par: 90,
    cornNeeded: 6,
    start: { x: 120, y: 620 },
    gate: { x: 1216, y: 600, w: 40, h: 90 },
    walls: [
      // kitchen counters
      { x: 260, y: 100, w: 300, h: 26 },
      { x: 260, y: 100, w: 26, h: 140 },
      { x: 700, y: 100, w: 300, h: 26 },
      { x: 700, y: 100, w: 26, h: 140 },
      { x: 260, y: 480, w: 26, h: 140 },
      { x: 260, y: 594, w: 300, h: 26 },
      { x: 760, y: 480, w: 26, h: 140 },
      { x: 760, y: 594, w: 240, h: 26 },
      { x: 560, y: 300, w: 160, h: 26 },
    ],
    hay: [
      { x: 420, y: 420, r: 44 },
      { x: 900, y: 380, r: 44 },
    ],
    corn: [
      { x: 200, y: 140 },
      { x: 640, y: 200 },
      { x: 1080, y: 200 },
      { x: 420, y: 620 },
      { x: 1080, y: 480 },
      { x: 640, y: 480 },
    ],
    farmer: {
      waypoints: [
        { x: 640, y: 360 },
        { x: 300, y: 260 },
        { x: 980, y: 260 },
        { x: 980, y: 560 },
        { x: 300, y: 560 },
      ],
    },
    dogs: [
      { route: [{ x: 200, y: 360 }, { x: 1080, y: 360 }] },
      { route: [{ x: 640, y: 130 }, { x: 640, y: 620 }] },
    ],
    // the oven: a hot rectangle, top right. Standing in it builds heat.
    oven: { x: 1040, y: 80, w: 180, h: 110 },
    // the carving knife slides along a rail across the kitchen.
    knife: { from: { x: 300, y: 380 }, to: { x: 1000, y: 380 } },
  },
];
