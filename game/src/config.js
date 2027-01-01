export const VIEW = {
  width: 1280,
  height: 720,
  pixelRatio: 1,
};

export const SHEET = {
  left: 28,
  right: 1252,
  top: 171,
  bottom: 563,
  centerY: 367,
  hackX: 101,
  releaseX: 124,
  nearHogX: 271,
  hogX: 720,
  teeX: 1032,
  backX: 1225,
  houseRadius: 176,
  eightRadius: 117.33,
  fourRadius: 58.67,
  buttonRadius: 15,
  stoneRadius: 15,
  guardStart: 720,
  guardEnd: 856,
};

export const PHYSICS = {
  step: 1 / 90,
  friction: 29.8,
  sweepReduction: 0.22,
  curlAcceleration: 4.6,
  sweepStraightening: 0.76,
  restitution: 0.93,
  stopSpeed: 1.8,
  collisionPasses: 3,
  maxSeconds: 22,
  minWeight: 0.12,
  maxWeight: 1,
  minSpeed: 160,
  speedRange: 158,
  rotationRate: 0.8,
};

export const MATCH = {
  regulationEnds: 8,
  stonesPerTeam: 8,
  stonesPerEnd: 16,
  protectedDeliveries: 5,
  humanTeam: 0,
  rivalTeam: 1,
};

export const TEAMS = [
  {
    name: 'KESTREL',
    short: 'KES',
    captain: 'You',
    color: '#ca384d',
    light: '#ff8894',
    dark: '#7f1633',
    jacket: '#a62943',
  },
  {
    name: 'NORTH TIDE',
    short: 'NTH',
    captain: 'Mara Vale',
    color: '#087c91',
    light: '#55e1df',
    dark: '#064757',
    jacket: '#126579',
  },
];

export const DIFFICULTIES = {
  club: {
    label: 'Club Night',
    subtitle: 'A friendly line',
    error: 0.022,
    depth: 1,
    samples: 3,
    response: 0,
  },
  league: {
    label: 'League',
    subtitle: 'Read the angles',
    error: 0.011,
    depth: 2,
    samples: 5,
    response: 0.30,
  },
  championship: {
    label: 'Championship',
    subtitle: 'Every inch matters',
    error: 0.004,
    depth: 3,
    samples: 7,
    response: 0.55,
  },
};

export const COLORS = {
  ink: '#163849',
  paper: '#eaf6f3',
  muted: '#80a8ae',
  gold: '#f4c77a',
  navy: '#0b2330',
  line: '#658b9b',
  wood: '#72503b',
};

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function buttonDistance(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y - SHEET.centerY);
}

export function inHouse(stone) {
  return !stone.removed && buttonDistance(stone) <= SHEET.houseRadius + SHEET.stoneRadius;
}

export function seededRandom(seed = 7) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function iceDescription(ice) {
  if (ice < 0.99) return 'KEEN';
  if (ice > 1.015) return 'HEAVY';
  return 'TRUE';
}

export function endLabel(end) {
  return end <= MATCH.regulationEnds ? `${end} / 8` : `EXTRA ${end - 8}`;
}
