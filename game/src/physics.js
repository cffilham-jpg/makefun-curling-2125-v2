import { SHEET, PHYSICS, clamp } from './config.js';

export function createStone(team, id, x = SHEET.releaseX, y = SHEET.centerY) {
  return {
    id,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    curl: 1,
    removed: false,
    crossedHog: x >= SHEET.hogX,
    touched: false,
    traveled: 0,
  };
}

export function weightToSpeed(weight) {
  return PHYSICS.minSpeed + clamp(weight, 0, 1) * PHYSICS.speedRange;
}

export function launchStone(team, id, shot) {
  const stone = createStone(team, id);
  const speed = weightToSpeed(shot.weight);
  const angle = Math.atan2(shot.aimY - SHEET.centerY, SHEET.teeX - SHEET.releaseX);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.curl = shot.curl;
  return stone;
}

export function stoneAtRest(stone) {
  return stone.removed || Math.hypot(stone.vx, stone.vy) < PHYSICS.stopSpeed;
}

export function curlForce(stone, sweep = 0) {
  const speed = Math.hypot(stone.vx, stone.vy);
  const slow = 1 - clamp(speed / 340, 0, 1);
  const rotation = stone.curl || 0;
  return PHYSICS.curlAcceleration * (0.25 + slow * slow * 1.7)
    * rotation * (1 - sweep * PHYSICS.sweepStraightening);
}

export function applySweeping(ice, effort) {
  return PHYSICS.friction * ice * (1 - clamp(effort, 0, 1) * PHYSICS.sweepReduction);
}

export function slideStone(stone, dt, ice = 1, sweep = 0) {
  if (stoneAtRest(stone)) {
    stone.vx = 0;
    stone.vy = 0;
    return;
  }
  const speed = Math.hypot(stone.vx, stone.vy);
  const friction = applySweeping(ice, sweep);
  const nextSpeed = Math.max(0, speed - friction * dt);
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const curl = curlForce(stone, sweep);
  stone.vx = ux * nextSpeed - uy * curl * dt;
  stone.vy = uy * nextSpeed + ux * curl * dt;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.traveled += nextSpeed * dt;
  stone.angle += (stone.curl || 0) * dt * (0.45 + nextSpeed / 300);
  if (stone.x >= SHEET.hogX) stone.crossedHog = true;
  enforceBoundaries(stone);
}

export function enforceBoundaries(stone) {
  const r = SHEET.stoneRadius;
  if (stone.x - r > SHEET.backX || stone.x + r < SHEET.left
    || stone.y - r < SHEET.top || stone.y + r > SHEET.bottom) {
    stone.removed = true;
    stone.vx = 0;
    stone.vy = 0;
  }
}

export function collideStones(a, b) {
  if (a.removed || b.removed) return 0;
  const diameter = SHEET.stoneRadius * 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= diameter) return 0;
  const nx = dist > 0.001 ? dx / dist : 1;
  const ny = dist > 0.001 ? dy / dist : 0;
  const overlap = diameter - dist + 0.02;
  a.x -= nx * overlap * 0.5;
  a.y -= ny * overlap * 0.5;
  b.x += nx * overlap * 0.5;
  b.y += ny * overlap * 0.5;
  const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (relative >= 0) return 0;
  const impulse = -(1 + PHYSICS.restitution) * relative / 2;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;
  a.touched = true;
  b.touched = true;
  return impulse;
}

export function cloneStones(stones) {
  return stones.map(stone => ({ ...stone }));
}

export function stepWorld(stones, active, dt, ice = 1, sweep = 0, onCollision = null) {
  for (const stone of stones) {
    const sweeping = stone === active ? sweep : 0;
    slideStone(stone, dt, ice, sweeping);
  }
  for (let pass = 0; pass < PHYSICS.collisionPasses; pass++) {
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const impulse = collideStones(stones[i], stones[j]);
        if (impulse > 8 && onCollision) onCollision(impulse);
      }
    }
  }
  for (const stone of stones) {
    if (!stone.removed) enforceBoundaries(stone);
    if (stoneAtRest(stone)) {
      stone.vx = 0;
      stone.vy = 0;
    }
  }
  return stones.every(stoneAtRest);
}

export function simulateDelivery(stones, active, ice = 1, sweep = 0) {
  let elapsed = 0;
  let done = false;
  while (!done && elapsed < PHYSICS.maxSeconds) {
    done = stepWorld(stones, active, PHYSICS.step, ice, sweep);
    elapsed += PHYSICS.step;
  }
  if (!active.crossedHog && !active.touched) active.removed = true;
  return {
    stones,
    elapsed,
    done,
  };
}

export function kineticEnergy(stones) {
  return stones.reduce((sum, stone) => stone.removed ? sum
    : sum + (stone.vx * stone.vx + stone.vy * stone.vy) / 2, 0);
}
