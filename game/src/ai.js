import { DIFFICULTIES, SHEET, buttonDistance, inHouse, clamp } from './config.js';
import { cloneStones, launchStone, simulateDelivery } from './physics.js';
import { scoreEnd, isGuard } from './match.js';
import { shotPreset, shotLabel, solveLine } from './shots.js';

export function evaluatePosition(stones, team, hammer = team) {
  const score = scoreEnd(stones);
  let value = score.team === team ? score.points * 12 : -score.points * 14;
  for (const stone of stones) {
    if (stone.removed) continue;
    const sign = stone.team === team ? 1 : -1;
    if (inHouse(stone)) {
      value += sign * (4.5 - buttonDistance(stone) / 60);
    }
    if (isGuard(stone)) {
      const central = 1 - Math.min(1, Math.abs(stone.y - SHEET.centerY) / 160);
      value += sign * central * (hammer === team ? 0.7 : 1.8);
    }
  }
  return value;
}

export function simulateCandidate(stones, shot, team, ice = 1, delivery = 8) {
  const trial = cloneStones(stones);
  const thrown = launchStone(team, 1000 + delivery, shot);
  trial.push(thrown);
  simulateDelivery(trial, thrown, ice);
  let legal = true;
  if (delivery < 5) {
    legal = !stones.some(stone => stone.team !== team && isGuard(stone)
      && trial.find(after => after.id === stone.id)?.removed);
  }
  return { stones: trial, thrown, legal };
}

export function candidateShots(match, team) {
  const shots = [];
  const difficulty = DIFFICULTIES[match.difficulty];
  const types = ['draw', 'guard', 'freeze', 'takeOut', 'raise', 'peel'];
  for (const type of types) {
    for (const curl of [-1, 1]) {
      const base = shotPreset(type, match.stones, team, match.ice, curl);
      for (let sample = 0; sample < difficulty.samples; sample++) {
        const offset = sample - (difficulty.samples - 1) / 2;
        shots.push({
          ...base,
          aimY: base.aimY + offset * (type === 'draw' ? 25 : 7),
          weight: clamp(base.weight + offset * 0.009, 0.05, 1),
        });
      }
    }
  }
  const targets = match.stones.filter(stone => !stone.removed && inHouse(stone));
  for (const target of targets.slice(0, 5)) {
    const base = shotPreset('takeOut', [], team, match.ice);
    base.targetX = target.x;
    base.targetY = target.y;
    base.aimY = solveLine(base, target, match.ice);
    shots.push(base);
  }
  return shots;
}

export function replyPressure(stones, team, ice, depth, delivery = 8) {
  const opponent = 1 - team;
  const replies = [];
  for (const type of ['draw', 'takeOut']) {
    const shot = shotPreset(type, stones, opponent, ice);
    replies.push(shot);
    if (depth > 2) {
      replies.push({ ...shot, aimY: shot.aimY - 18 });
      replies.push({ ...shot, aimY: shot.aimY + 18 });
    }
  }
  let worst = Infinity;
  for (const reply of replies) {
    const result = simulateCandidate(stones, reply, opponent, ice, delivery);
    if (!result.legal) continue;
    let value = evaluatePosition(result.stones, team);
    if (depth > 2 && delivery + 1 < 16) {
      value = bestContinuation(result.stones, team, ice, delivery + 1);
    }
    worst = Math.min(worst, value);
  }
  return Number.isFinite(worst) ? worst : evaluatePosition(stones, team);
}

export function bestContinuation(stones, team, ice, delivery) {
  let best = -Infinity;
  for (const type of ['draw', 'takeOut', 'freeze']) {
    const shot = shotPreset(type, stones, team, ice);
    const result = simulateCandidate(stones, shot, team, ice, delivery);
    if (!result.legal) continue;
    best = Math.max(best, evaluatePosition(result.stones, team));
  }
  return Number.isFinite(best) ? best : evaluatePosition(stones, team);
}

export function chooseShot(match, team, random = Math.random) {
  const difficulty = DIFFICULTIES[match.difficulty];
  const candidates = candidateShots(match, team);
  let ranked = [];
  for (const shot of candidates) {
    const result = simulateCandidate(match.stones, shot, team, match.ice, match.delivered);
    if (!result.legal) continue;
    let value = evaluatePosition(result.stones, team, match.hammer);
    if (result.thrown.removed && ['draw', 'guard', 'freeze'].includes(shot.type)) value -= 4;
    ranked.push({
      shot,
      value,
      immediate: value,
      stones: result.stones,
      label: shotLabel(shot.type),
      projected: scoreEnd(result.stones),
    });
  }
  ranked.sort((a, b) => b.value - a.value);
  if (difficulty.depth > 1 && match.delivered < 15) {
    ranked = ranked.slice(0, 7);
    for (const candidate of ranked) {
      const reply = replyPressure(candidate.stones, team, match.ice,
        difficulty.depth, match.delivered + 1);
      candidate.value = candidate.immediate * (1 - difficulty.response)
        + reply * difficulty.response;
    }
    ranked.sort((a, b) => b.value - a.value);
  }
  const fallback = shotPreset('draw', match.stones, team, match.ice);
  const best = ranked[0]?.shot || fallback;
  const error = difficulty.error;
  const chosen = {
    ...best,
    aimY: best.aimY + (random() - 0.5) * error * 1600,
    weight: clamp(best.weight + (random() - 0.5) * error, 0.05, 1),
  };
  return {
    shot: chosen,
    candidates: ranked.slice(0, 4).map((candidate, index) => ({
      label: candidate.label,
      value: candidate.value,
      points: candidate.projected.points,
      team: candidate.projected.team,
      chosen: index === 0,
      weight: candidate.shot.weight,
    })),
    searched: candidates.length,
    depth: difficulty.depth,
  };
}

export function shouldSweepAI(stone, shot, ice) {
  if (stone.removed) return 0;
  const speed = Math.hypot(stone.vx, stone.vy);
  const stoppingX = stone.x + stone.vx * speed / (2 * 29.8 * ice);
  const soft = ['draw', 'guard', 'freeze'].includes(shot.type);
  if (soft && stoppingX < shot.targetX - 8 && speed > 20) return 0.85;
  const lineError = stone.y - shot.targetY;
  if (Math.sign(lineError) === shot.curl && Math.abs(lineError) > 18) return 0.75;
  return 0;
}
