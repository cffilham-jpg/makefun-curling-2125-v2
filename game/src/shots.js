import { SHEET, PHYSICS, clamp } from './config.js';
import { launchStone, slideStone, stoneAtRest } from './physics.js';

export const shotTypes = [
  {
    id: 'draw',
    label: 'Draw',
    key: '1',
    weight: 0.46,
    targetX: 1032,
    description: 'Soft weight. Finish in the rings.',
    short: 'Find the button',
  },
  {
    id: 'guard',
    label: 'Guard',
    key: '2',
    weight: 0.28,
    targetX: 808,
    description: 'Stop short and protect a scoring stone.',
    short: 'Protect your line',
  },
  {
    id: 'freeze',
    label: 'Freeze',
    key: '3',
    weight: 0.43,
    targetX: 1001,
    description: 'Settle against a stone. Leave no angle.',
    short: 'Touch without moving',
  },
  {
    id: 'takeOut',
    label: 'Take-out',
    key: '4',
    weight: 0.83,
    targetX: 1032,
    description: 'Firm weight. Remove the shot stone.',
    short: 'Clear the counter',
  },
  {
    id: 'raise',
    label: 'Raise',
    key: '5',
    weight: 0.62,
    targetX: 830,
    description: 'Promote a guard into scoring position.',
    short: 'Turn cover into points',
  },
  {
    id: 'peel',
    label: 'Peel',
    key: '6',
    weight: 0.98,
    targetX: 820,
    description: 'Heavy, glancing weight. Open the port.',
    short: 'Open the ice',
  },
];

export function shotPreset(type, stones = [], team = 0, ice = 1, curl = 1) {
  const preset = shotTypes.find(shot => shot.id === type) || shotTypes[0];
  let target = { x: preset.targetX, y: SHEET.centerY };
  const opponents = stones.filter(stone => !stone.removed && stone.team !== team)
    .sort((a, b) => Math.hypot(a.x - SHEET.teeX, a.y - SHEET.centerY)
      - Math.hypot(b.x - SHEET.teeX, b.y - SHEET.centerY));
  if (['takeOut', 'freeze'].includes(type) && opponents.length) {
    target = { x: opponents[0].x, y: opponents[0].y };
    if (type === 'freeze') target.x -= SHEET.stoneRadius * 2;
  }
  if (type === 'raise') {
    const guard = stones.find(stone => !stone.removed && stone.team === team
      && stone.x > SHEET.hogX && stone.x < 900);
    if (guard) target = { x: guard.x, y: guard.y };
  }
  if (type === 'peel') {
    const guard = opponents.find(stone => stone.x < 920);
    if (guard) target = { x: guard.x, y: guard.y + 11 };
  }
  const soft = ['draw', 'guard', 'freeze'].includes(type);
  const weight = soft ? weightForDistance(target.x - SHEET.releaseX, ice) : preset.weight;
  const shot = {
    type: preset.id,
    weight,
    curl,
    aimY: target.y,
    targetX: target.x,
    targetY: target.y,
  };
  shot.aimY = solveLine(shot, target, ice);
  return shot;
}

export function weightForDistance(distance, ice = 1) {
  const speed = Math.sqrt(Math.max(1, 2 * PHYSICS.friction * ice * distance));
  return clamp((speed - PHYSICS.minSpeed) / PHYSICS.speedRange, 0, 1);
}

export function shotLabel(type) {
  return shotTypes.find(shot => shot.id === type)?.label || 'Draw';
}

export function traceToTarget(shot, targetX, ice = 1) {
  const stone = launchStone(0, -1, shot);
  let elapsed = 0;
  while (!stoneAtRest(stone) && !stone.removed && elapsed < PHYSICS.maxSeconds) {
    const before = { x: stone.x, y: stone.y };
    slideStone(stone, PHYSICS.step, ice);
    elapsed += PHYSICS.step;
    if (stone.x >= targetX) {
      const fraction = (targetX - before.x) / Math.max(0.001, stone.x - before.x);
      return before.y + (stone.y - before.y) * fraction;
    }
  }
  return stone.y;
}

export function solveLine(shot, target, ice = 1) {
  let aimY = target.y;
  const ratio = (SHEET.teeX - SHEET.releaseX) / Math.max(100, target.x - SHEET.releaseX);
  for (let iteration = 0; iteration < 4; iteration++) {
    const y = traceToTarget({ ...shot, aimY }, target.x, ice);
    aimY += (target.y - y) * ratio;
  }
  return clamp(aimY, SHEET.centerY - 300, SHEET.centerY + 300);
}

export function predictPath(shot, ice = 1) {
  const stone = launchStone(0, -1, shot);
  const points = [{ x: stone.x, y: stone.y }];
  let steps = 0;
  while (!stoneAtRest(stone) && !stone.removed && steps < PHYSICS.maxSeconds / PHYSICS.step) {
    slideStone(stone, PHYSICS.step, ice);
    if (steps % 12 === 0) points.push({ x: stone.x, y: stone.y });
    steps++;
  }
  points.push({ x: stone.x, y: stone.y });
  return points;
}

export function weightName(weight) {
  if (weight < 0.35) return 'GUARD';
  if (weight < 0.57) return 'DRAW';
  if (weight < 0.76) return 'CONTROL';
  if (weight < 0.93) return 'HACK';
  return 'PEEL';
}
