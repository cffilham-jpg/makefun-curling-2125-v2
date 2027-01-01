import { SHEET } from './config.js';
import { createStone, launchStone } from './physics.js';
import { createMatch, scoreEnd } from './match.js';
import { shotPreset } from './shots.js';

export function populatedHouse() {
  const positions = [
    [1, 1028, 358],
    [0, 1065, 375],
    [0, 991, 393],
    [1, 1082, 319],
    [0, 950, 322],
    [1, 1132, 409],
    [0, 840, 404],
    [1, 794, 338],
  ];
  return positions.map(([team, x, y], index) => {
    const stone = createStone(team, index + 1, x, y);
    stone.angle = index * 1.37;
    return stone;
  });
}

export function historicTrail(y = 390) {
  const trail = [];
  for (let x = 240; x < 980; x += 8) {
    const progress = (x - 240) / 740;
    trail.push({
      x,
      y: y - 62 * Math.sin(progress * 2.4),
      age: 2,
      strength: 0.72,
      swept: true,
    });
  }
  return trail;
}

export function previewMatch(difficulty = 'league') {
  const match = createMatch(difficulty);
  match.end = 5;
  match.hammer = 0;
  match.delivered = 10;
  match.totals = [3, 4];
  match.ends = [
    { team: 1, points: 2, hammer: 0 },
    { team: 0, points: 1, hammer: 0 },
    { team: 1, points: 2, hammer: 1 },
    { team: 0, points: 2, hammer: 0 },
  ];
  match.stones = populatedHouse();
  match.ice = 0.982;
  match.note = 'A one-point game. Three deliveries. One open port.';
  match.hammerChances = [3, 1];
  match.hammerScores = [1, 1];
  return match;
}

function exampleShotHistory(match) {
  for (let index = 0; index < 64; index++) {
    const team = index % 2;
    match.shots.push({
      team,
      type: index % 4 === 0 ? 'takeOut' : 'draw',
      targetX: 1032,
      targetY: 367,
      finalX: 1032 + Math.sin(index * 3) * (team ? 72 : 54),
      finalY: 367 + Math.cos(index * 2) * 47,
      takeouts: index % 4 === 0 ? 1 : 0,
      removed: false,
      guardFault: false,
    });
  }
}

export function stageShotPoses(state, name) {
  if (!['cover', 'aim', 'sweep', 'score'].includes(name)) return false;
  state.match = previewMatch(state.difficulty);
  state.trail = historicTrail();
  state.active = null;
  state.showStats = false;
  state.effort = 0.76;
  state.sweep = 0;
  exampleShotHistory(state.match);
  state.candidates = [
    { label: 'Take-out', value: 18.7, points: 2, team: 1, chosen: true },
    { label: 'Freeze', value: 14.2, points: 1, team: 1, chosen: false },
    { label: 'Draw', value: 11.8, points: 1, team: 1, chosen: false },
  ];
  state.searched = 65;
  state.shot = shotPreset('takeOut', state.match.stones, 0, state.match.ice);
  state.previewDirty = true;
  if (name === 'cover') {
    state.phase = 'title';
    state.match.note = 'The last stone is yours. Make it matter.';
  }
  if (name === 'aim') {
    state.phase = 'aim';
    state.match.delivered = 11;
    state.match.note = 'YOUR SHOT · Remove the teal counter. Hold the inside edge.';
    state.match.stones[0].x = 1008;
    state.match.stones[0].y = 350;
    state.shot = shotPreset('takeOut', state.match.stones, 0, state.match.ice, 1);
  }
  if (name === 'sweep') {
    state.phase = 'moving';
    state.match.end = 6;
    state.match.totals = [5, 4];
    state.match.delivered = 9;
    state.match.stones = populatedHouse().filter(stone => stone.id !== 8);
    state.match.stones[1].x = 1100;
    state.match.stones[1].y = 450;
    state.shot = shotPreset('draw', state.match.stones, 0, state.match.ice);
    const active = launchStone(0, 90, state.shot);
    active.x = 724;
    active.y = 391;
    active.vx = 127;
    active.vy = -5;
    active.angle = 1.2;
    state.active = active;
    state.match.stones.push(active);
    state.sweep = 1;
    state.trail = historicTrail(432).filter(point => point.x < 710);
    state.match.note = 'SWEEP HARD · Carry the draw through the port.';
  }
  if (name === 'score') {
    state.phase = 'scoring';
    state.match.delivered = 16;
    state.match.stones = populatedHouse();
    const red1 = state.match.stones[1];
    red1.x = 1031;
    red1.y = 357;
    const red2 = state.match.stones[2];
    red2.x = 1068;
    red2.y = 380;
    state.match.stones[0].x = 970;
    state.match.stones[0].y = 397;
    state.match.lastScore = scoreEnd(state.match.stones);
    state.match.totals = [5, 4];
    state.match.ends.push({ team: 0, points: 2, hammer: 0 });
    state.match.hammer = 1;
    state.match.note = 'TWO FOR KESTREL · North Tide takes the hammer.';
    state.showStats = true;
  }
  return true;
}
