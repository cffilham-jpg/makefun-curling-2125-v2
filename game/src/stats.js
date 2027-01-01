import { inHouse, buttonDistance, TEAMS } from './config.js';
import { isGuard, scoreEnd, stonesRemaining } from './match.js';

export function shotAccuracy(shots, team) {
  const delivered = shots.filter(shot => shot.team === team);
  if (!delivered.length) return 0;
  let total = 0;
  for (const shot of delivered) {
    if (shot.guardFault) continue;
    if (['takeOut', 'peel'].includes(shot.type)) {
      total += shot.takeouts ? 1 : 0.15;
    } else {
      const distance = Math.hypot(shot.finalX - shot.targetX, shot.finalY - shot.targetY);
      total += shot.removed ? 0 : Math.max(0, 1 - distance / 230);
    }
  }
  return Math.round(total / delivered.length * 100);
}

export function hammerEfficiency(match, team) {
  const chances = match.hammerChances[team];
  return chances ? Math.round(match.hammerScores[team] / chances * 100) : 0;
}

export function matchStatistics(match) {
  const provisional = scoreEnd(match.stones);
  return TEAMS.map((team, index) => ({
    name: team.name,
    team: index,
    accuracy: shotAccuracy(match.shots, index),
    house: match.stones.filter(stone => stone.team === index && inHouse(stone)).length,
    takeouts: match.shots.filter(shot => shot.team === index)
      .reduce((sum, shot) => sum + shot.takeouts, 0),
    guards: match.stones.filter(stone => stone.team === index && isGuard(stone)).length,
    hammer: hammerEfficiency(match, index),
    remaining: stonesRemaining(match, index),
    counters: provisional.team === index ? provisional.points : 0,
  }));
}

export function currentShotStone(match) {
  return match.stones.filter(inHouse)
    .sort((a, b) => buttonDistance(a) - buttonDistance(b))[0] || null;
}

export function accuracyText(match, team) {
  const count = match.shots.filter(shot => shot.team === team).length;
  return count ? `${shotAccuracy(match.shots, team)}%` : '—';
}

export function efficiencyText(match, team) {
  return match.hammerChances[team] ? `${hammerEfficiency(match, team)}%` : '—';
}

export function statisticsRows(match) {
  const teams = matchStatistics(match);
  return [
    {
      label: 'Shot accuracy',
      values: [accuracyText(match, 0), accuracyText(match, 1)],
      hint: 'Placement accuracy; hits for take-outs and peels.',
    },
    {
      label: 'Stones in house',
      values: teams.map(team => String(team.house)),
      hint: 'Includes stones biting the twelve-foot ring.',
    },
    {
      label: 'Take-outs made',
      values: teams.map(team => String(team.takeouts)),
      hint: 'Opponent stones removed by legal deliveries.',
    },
    {
      label: 'Guards standing',
      values: teams.map(team => String(team.guards)),
      hint: 'Stones ahead of the tee and outside the house.',
    },
    {
      label: 'Hammer efficiency',
      values: [efficiencyText(match, 0), efficiencyText(match, 1)],
      hint: 'Two or more points scored with last stone.',
    },
  ];
}

export function currentPositionSummary(match) {
  const score = scoreEnd(match.stones);
  if (score.team === null) return 'NO COUNTERS · Blank end on the board';
  const name = TEAMS[score.team].name;
  const plural = score.points === 1 ? 'COUNTER' : 'COUNTERS';
  return `${name} LIES ${score.points} · ${score.points} ${plural}`;
}

export function matchOutcome(match) {
  if (!match.complete) {
    if (match.end > 8) return 'EXTRA END · Next point wins';
    const lead = match.totals[0] - match.totals[1];
    if (lead === 0) return 'ALL SQUARE';
    return lead > 0 ? `YOU LEAD BY ${lead}` : `TRAILING BY ${-lead}`;
  }
  return match.winner === 0 ? 'KESTREL WINS' : 'NORTH TIDE WINS';
}

export function stoneMeasurement(stone) {
  if (!stone) return '—';
  const feet = buttonDistance(stone) / (176 / 6);
  const inches = feet * 12;
  return `${inches.toFixed(1)} in to button`;
}

export function lastDeliverySummary(match) {
  const last = match.shots[match.shots.length - 1];
  if (!last) return 'No stones delivered yet';
  if (last.guardFault) return 'Free guard zone violation';
  if (last.takeouts > 0) return `${last.takeouts} opponent stone${last.takeouts > 1 ? 's' : ''} removed`;
  if (last.removed) return 'Delivered stone out of play';
  return `Stone rests ${Math.round(Math.hypot(last.finalX - last.targetX,
    last.finalY - last.targetY))} ice units from its target`;
}

export function totalStonesDelivered(match, team) {
  return match.shots.reduce((count, shot) => count + Number(shot.team === team), 0);
}

export function countSteals(match, team) {
  return match.ends.filter(end => end.team === team && end.hammer !== team).length;
}

export function blankEnds(match) {
  return match.ends.filter(end => end.points === 0).length;
}
