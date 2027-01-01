import { MATCH, SHEET, buttonDistance, inHouse } from './config.js';
import { cloneStones } from './physics.js';

export function createMatch(difficulty = 'league') {
  return {
    difficulty,
    end: 1,
    hammer: 0,
    delivered: 0,
    totals: [0, 0],
    ends: [],
    stones: [],
    ice: 1,
    note: 'Your hammer. Build the end, keep the last word.',
    complete: false,
    winner: null,
    lastScore: null,
    beforeShot: [],
    shots: [],
    hammerChances: [0, 0],
    hammerScores: [0, 0],
  };
}

export function turnOrder(match, delivery = match.delivered) {
  return delivery % 2 === 0 ? 1 - match.hammer : match.hammer;
}

export function stonesRemaining(match, team) {
  let count = 0;
  for (let delivery = match.delivered; delivery < MATCH.stonesPerEnd; delivery++) {
    if (turnOrder(match, delivery) === team) count++;
  }
  return count;
}

export function isGuard(stone) {
  return !stone.removed
    && stone.x >= SHEET.hogX
    && stone.x < SHEET.teeX
    && !inHouse(stone);
}

export function snapshotDelivery(match) {
  match.beforeShot = cloneStones(match.stones);
  return match.beforeShot;
}

export function freeGuardZone(match, thrown) {
  if (match.delivered >= MATCH.protectedDeliveries) return false;
  const protectedGuards = match.beforeShot.filter(stone =>
    stone.team !== thrown.team && isGuard(stone));
  const violation = protectedGuards.some(guard => {
    const after = match.stones.find(stone => stone.id === guard.id);
    return !after || after.removed;
  });
  if (!violation) return false;
  match.stones = cloneStones(match.beforeShot);
  thrown.removed = true;
  match.stones.push(thrown);
  match.note = 'FREE GUARD ZONE · Guard restored; delivered stone removed.';
  return true;
}

export function scoreEnd(stones) {
  const ranked = stones.filter(inHouse)
    .map(stone => ({ stone, distance: buttonDistance(stone) }))
    .sort((a, b) => a.distance - b.distance);
  if (!ranked.length) return { team: null, points: 0, counters: [], ranked };
  const first = ranked[0];
  const opponent = ranked.find(item => item.stone.team !== first.stone.team);
  if (opponent && Math.abs(opponent.distance - first.distance) < 0.05) {
    return { team: null, points: 0, counters: [], ranked };
  }
  const limit = opponent ? opponent.distance - 0.05 : Infinity;
  const counters = ranked.filter(item =>
    item.stone.team === first.stone.team && item.distance < limit)
    .map(item => item.stone.id);
  return {
    team: first.stone.team,
    points: counters.length,
    counters,
    ranked,
  };
}

export function finishDelivery(match, thrown, shot, violation = false) {
  const guardFault = freeGuardZone(match, thrown);
  if (!guardFault && !thrown.crossedHog && !thrown.touched) {
    thrown.removed = true;
    match.note = 'HOG LINE · Stone did not cross the far hog line.';
  } else if (!guardFault && !violation) {
    match.note = match.delivered === 14
      ? 'Last stone coming. The hammer can change everything.'
      : 'Ice is quiet. Read the next line.';
  }
  match.shots.push({
    team: thrown.team,
    type: shot.type,
    targetX: shot.targetX ?? SHEET.teeX,
    targetY: shot.targetY ?? SHEET.centerY,
    finalX: thrown.x,
    finalY: thrown.y,
    removed: thrown.removed,
    guardFault,
    takeouts: match.beforeShot.filter(stone => !stone.removed
      && stone.team !== thrown.team
      && match.stones.find(after => after.id === stone.id)?.removed).length,
  });
  match.delivered++;
  return match.delivered >= MATCH.stonesPerEnd;
}

export function extraEnd(match) {
  return match.end >= MATCH.regulationEnds && match.totals[0] === match.totals[1];
}

export function completeEnd(match) {
  const result = scoreEnd(match.stones);
  const hammer = match.hammer;
  match.hammerChances[hammer]++;
  if (result.team !== null) {
    match.totals[result.team] += result.points;
    if (result.team === hammer && result.points >= 2) match.hammerScores[hammer]++;
  }
  match.ends.push({
    team: result.team,
    points: result.points,
    hammer,
  });
  match.lastScore = result;
  if (result.team !== null && result.points > 0) match.hammer = 1 - result.team;
  if (match.end >= MATCH.regulationEnds && !extraEnd(match)) {
    match.complete = true;
    match.winner = match.totals[0] > match.totals[1] ? 0 : 1;
  }
  return result;
}

export function nextEnd(match, random = Math.random) {
  if (match.complete) return false;
  match.end++;
  match.delivered = 0;
  match.stones = [];
  match.beforeShot = [];
  match.ice = Math.max(0.95, Math.min(1.05, match.ice + (random() - 0.5) * 0.025));
  match.note = match.end > 8
    ? 'EXTRA END · All square. Play until there is a winner.'
    : 'Fresh pebble. A new end, a new plan.';
  return true;
}

export function endScoreFor(match, team, index) {
  const end = match.ends[index];
  if (!end) return null;
  return end.team === team ? end.points : 0;
}
