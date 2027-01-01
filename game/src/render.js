import { VIEW, SHEET, COLORS, TEAMS, DIFFICULTIES, buttonDistance, inHouse, iceDescription, endLabel } from './config.js';
import { scoreEnd, stonesRemaining, turnOrder } from './match.js';
import { shotTypes, shotLabel, weightName } from './shots.js';
import { matchStatistics, accuracyText, efficiencyText, statisticsRows, currentPositionSummary } from './stats.js';

export class HallRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.regions = [];
    this.time = 0;
    this.createIceTexture();
  }

  createIceTexture() {
    const tile = document.createElement('canvas');
    tile.width = 192;
    tile.height = 192;
    const ctx = tile.getContext('2d');
    let seed = 831;
    for (let i = 0; i < 2400; i++) {
      seed = (seed * 16807) % 2147483647;
      const x = seed % 192;
      seed = (seed * 16807) % 2147483647;
      const y = seed % 192;
      ctx.fillStyle = i % 3 ? '#ffffff50' : '#577d8b15';
      ctx.fillRect(x, y, 1, 1);
    }
    this.iceTexture = this.ctx.createPattern(tile, 'repeat');
  }

  text(text, x, y, size = 16, color = COLORS.paper, weight = 500, align = 'left') {
    const ctx = this.ctx;
    ctx.font = `${weight} ${size}px ${size >= 30 ? 'Georgia, serif' : 'Arial, sans-serif'}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  panel(x, y, w, h, color = '#102d3aef', radius = 12) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }

  line(x1, y1, x2, y2, color, width = 1) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  circle(x, y, radius, fill, stroke = null, width = 1) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  button(label, x, y, w, h, action, active = false, small = false) {
    this.panel(x, y, w, h, active ? COLORS.gold : '#284956', 7);
    this.text(label, x + w / 2, y + h / 2, small ? 12 : 15,
      active ? '#182f36' : '#e8f3f1', 700, 'center');
    this.regions.push({ x, y, w, h, action });
  }

  drawHall() {
    const ctx = this.ctx;
    const wall = ctx.createLinearGradient(0, 110, 0, 610);
    wall.addColorStop(0, '#302e2c');
    wall.addColorStop(0.5, '#79523a');
    wall.addColorStop(1, '#292b2a');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, 1280, 720);
    for (let x = 0; x < 1280; x += 80) {
      this.line(x, 110, x, 615, '#c98f5440', 2);
      this.line(x + 4, 110, x + 4, 615, '#211f2160', 2);
    }
    for (const y of [143, 586]) {
      this.line(0, y + 9, 1280, y + 9, '#201e23', 20);
      for (let x = 38; x < 1280; x += 25) {
        const shade = ['#75838a', '#6d6667', '#b08c72', '#3e6670'][Math.floor(x / 25) % 4];
        this.circle(x, y - 3, 5, '#c8a58a');
        this.panel(x - 8, y + 3, 16, 10, shade, 5);
      }
    }
    this.panel(487, 124, 308, 27, '#173643', 0);
    this.text('K E S T R E L   H A L L   /   E S T.  1 9 2 8', 641, 138, 11, '#e6cda4', 700, 'center');
    this.panel(66, 574, 208, 25, '#13333e', 2);
    this.text('GOOD ICE. GOOD COMPANY.', 170, 586, 10, '#dccdae', 700, 'center');
    this.panel(958, 574, 260, 25, '#13333e', 2);
    this.text('LEAVE THE LAST WORD ON THE ICE', 1088, 586, 10, '#dccdae', 700, 'center');
    this.line(22, 163, 1258, 163, '#be9263', 13);
    this.line(22, 571, 1258, 571, '#be9263', 13);
    this.line(22, 168, 1258, 168, '#f1dfb9', 3);
    this.line(22, 566, 1258, 566, '#e8c48c', 3);
  }

  drawSheet() {
    const ctx = this.ctx;
    ctx.save();
    ctx.shadowColor = '#000a';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#e8f3f1';
    ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
    ctx.restore();
    const ice = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
    ice.addColorStop(0, '#c7dfe4');
    ice.addColorStop(0.2, '#eef9f5');
    ice.addColorStop(0.6, '#f4fcf6');
    ice.addColorStop(1, '#c5dee1');
    ctx.fillStyle = ice;
    ctx.fillRect(SHEET.left, SHEET.top, 1224, 392);
    this.drawHouse();
    this.line(29, SHEET.centerY, 1251, SHEET.centerY, '#688e9c77', 1);
    for (const x of [SHEET.nearHogX, SHEET.hogX]) {
      this.line(x, SHEET.top, x, SHEET.bottom, '#af43526b', 5);
    }
    this.line(SHEET.teeX, SHEET.top, SHEET.teeX, SHEET.bottom, '#49788980', 1.5);
    this.line(SHEET.backX, SHEET.top, SHEET.backX, SHEET.bottom, '#527f8d8a', 2);
    this.panel(83, 348, 14, 38, '#294751', 3);
    this.panel(83, 349, 7, 14, '#102c37', 1);
    this.panel(83, 372, 7, 13, '#102c37', 1);
    this.text('DELIVERY', 117, 537, 10, '#547681', 700);
    this.text('HOG', 730, 190, 10, '#805361', 700);
    this.text('TEE', 1042, 190, 10, '#547681', 700);
    this.text('BACK', 1181, 190, 10, '#547681', 700);
    ctx.fillStyle = this.iceTexture;
    ctx.fillRect(SHEET.left, SHEET.top, 1224, 392);
    ctx.save();
    ctx.globalAlpha = 0.05;
    this.text('KESTREL', 432, 465, 46, '#0e5668', 700, 'center');
    this.text('CURLING CLUB', 432, 502, 16, '#0e5668', 700, 'center');
    ctx.restore();
    this.line(29, 171, 1251, 171, '#517f91', 2);
    this.line(29, 562, 1251, 562, '#517f91', 2);
  }

  drawHouse() {
    const { teeX: x, centerY: y } = SHEET;
    this.circle(x, y, 176, '#337f9a', '#255e78', 2);
    this.circle(x, y, 117.33, '#eaf4ef', '#fbfffa', 2);
    this.circle(x, y, 58.67, '#cc4c5b', '#bd3c50', 1);
    this.circle(x, y, 15, '#f5f2d7', '#f9fff4', 1);
    this.circle(x, y, 2.5, '#6f6970');
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.14;
    for (let r = 22; r < 175; r += 8) {
      ctx.beginPath();
      ctx.ellipse(x, y, r, r, 0, 0.3, 2.9);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBrushTrail(trail) {
    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.rect(SHEET.left, SHEET.top, 1224, 392);
    ctx.clip();
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      if (Math.hypot(b.x - a.x, b.y - a.y) > 45) continue;
      const opacity = Math.max(0.10, 0.40 - (b.age || 0) * 0.015);
      ctx.globalAlpha = opacity * (b.strength || 1);
      this.line(a.x, a.y, b.x, b.y, '#54a7b0', b.swept ? 38 : 5);
      if (b.swept) {
        for (let offset = -15; offset <= 15; offset += 6) {
          this.line(a.x, a.y + offset, b.x, b.y + offset, '#ffffff', 2);
        }
        if (i % 3 === 0) this.line(b.x - 5, b.y - 20, b.x + 6, b.y + 20, '#96bec4', 1);
      }
    }
    ctx.restore();
  }

  drawStone(stone, highlighted = false, label = null) {
    if (stone.removed) return;
    const ctx = this.ctx;
    const team = TEAMS[stone.team];
    const { x, y } = stone;
    this.circle(x + 3, y + 6, 17, '#183d4c32');
    if (highlighted) this.circle(x, y, 21, '#fbd48e35', '#f8d394', 2);
    const rock = ctx.createRadialGradient(x - 6, y - 7, 1, x, y, 17);
    rock.addColorStop(0, '#eff2df');
    rock.addColorStop(0.55, '#bfc5bd');
    rock.addColorStop(0.8, '#7c9194');
    rock.addColorStop(1, '#314f5b');
    this.circle(x, y, 16.2, rock, '#34535c', 1);
    this.circle(x, y - 1, 12.4, team.color, team.dark, 1.5);
    ctx.save();
    ctx.translate(x, y - 1);
    ctx.rotate(stone.angle);
    ctx.shadowColor = '#102b3b';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 2;
    this.panel(-10, -4, 20, 7, team.dark, 4);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    this.panel(-9, -6, 18, 6, team.light, 3);
    this.line(-5, -6, 6, -6, '#ffffffa0', 1.5);
    ctx.restore();
    this.circle(x - 5, y - 9, 2, '#ffffff80');
    if (label !== null) {
      this.circle(x + 21, y - 22, 12, '#f4ce8b', '#fff2c7', 1);
      this.text(String(label), x + 21, y - 22, 12, '#143646', 800, 'center');
    }
  }

  drawStones(state) {
    const score = scoreEnd(state.match.stones);
    const sorted = [...state.match.stones].sort((a, b) => a.y - b.y);
    for (const stone of sorted) {
      const index = score.counters.indexOf(stone.id);
      const scoring = state.phase === 'scoring' && index >= 0;
      this.drawStone(stone, scoring || stone === state.active, scoring ? index + 1 : null);
    }
  }

  drawSweepers(state) {
    const stone = state.active;
    if (!stone || stone.removed || !state.sweep) return;
    const ctx = this.ctx;
    const team = TEAMS[stone.team];
    for (const side of [-1, 1]) {
      const x = stone.x + 49 + (side === 1 ? 15 : 0);
      const y = stone.y + side * 42;
      const swing = Math.sin(this.time * 18 + side) * 14;
      this.circle(x + 3, y + 8, 13, '#123d4b26');
      this.line(x - 3, y + 5, x - 16, y + 14, '#173b4c', 6);
      this.line(x + 2, y + 5, x + 9, y + 17, '#173b4c', 6);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-side * 0.6);
      this.panel(-9, -10, 20, 23, team.jacket, 6);
      this.line(-5, -8, -5, 9, '#ffffff77', 2);
      ctx.restore();
      this.circle(x + 4, y - 10, 7, '#d4b396', '#173c4a', 2);
      this.line(x + 4, y, x + 14, y - side * 18, team.light, 5);
      this.line(x + 14, y - side * 18, x + 25, stone.y + swing, '#254b5a', 3);
      this.panel(x + 16, stone.y + swing - 4, 23, 8, '#e7ba63', 2);
      for (let n = 0; n < 5; n++) {
        this.line(x + 18 + n * 4, stone.y + swing - 3,
          x + 18 + n * 4, stone.y + swing + 4, '#8b632e', 1);
      }
    }
  }

  drawPrediction(state) {
    if (state.phase !== 'aim') return;
    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.rect(28, 171, 1224, 392);
    ctx.clip();
    const points = state.preview;
    this.line(124, 367, 1032, state.shot.aimY, '#476c7b35', 1);
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      this.circle(point.x, point.y, i % 2 ? 2 : 3.2, '#163f59b0');
    }
    const last = points[points.length - 1];
    if (last) {
      this.circle(last.x, last.y, 18, '#f4cb7940', '#b28439', 1.5);
      this.line(last.x - 7, last.y, last.x + 7, last.y, '#8b652d', 1);
      this.line(last.x, last.y - 7, last.x, last.y + 7, '#8b652d', 1);
    }
    this.drawStone({ team: 0, x: 124, y: 367, angle: 0 }, true);
    ctx.restore();
  }

  drawScoreboard(state, actions) {
    const match = state.match;
    this.panel(0, 0, 1280, 116, '#0b2330', 0);
    this.text('KESTREL HALL', 26, 21, 12, '#f0c780', 800);
    this.text('THE LAST STONE CLUB', 26, 40, 9, '#83a5ae', 600);
    this.text(`END ${endLabel(match.end)}`, 26, 69, 26, '#f8edcf', 700);
    this.text('HAMMER', 228, 21, 11, '#93b2b7', 700);
    this.drawHammer(244, match.hammer === 0 ? 58 : 89);
    const columns = match.end > 8 ? 9 : 8;
    for (let i = 0; i < columns; i++) {
      const x = 558 + i * 40;
      if (i + 1 === Math.min(match.end, 9)) this.panel(x - 16, 12, 33, 89, '#25434d', 3);
      this.text(i === 8 ? 'EX' : String(i + 1), x, 24, 12, '#89a7af', 700, 'center');
      for (const team of [0, 1]) {
        const end = match.ends[i];
        const value = end ? end.team === team ? end.points : 0 : '·';
        this.text(String(value), x, team ? 89 : 58, 19, '#f0f5ea', 600, 'center');
      }
    }
    for (const team of [0, 1]) {
      const y = team ? 89 : 58;
      this.circle(282, y, 7, TEAMS[team].color, TEAMS[team].light, 1);
      this.text(TEAMS[team].name, 300, y, 17, '#e8f3ee', 800);
      const left = stonesRemaining(match, team);
      for (let i = 0; i < 8; i++) this.circle(459 + i * 9, y, 3,
        i < left ? TEAMS[team].light : '#35515a');
    }
    this.line(920, 15, 920, 103, '#49636c', 1);
    this.text('SCORE', 966, 23, 13, '#e2c38c', 800, 'center');
    this.text(String(match.totals[0]), 966, 58, 29, '#ff9ba5', 700, 'center');
    this.text(String(match.totals[1]), 966, 89, 29, '#67e0de', 700, 'center');
    this.text('ICE', 1040, 22, 10, '#88abb4', 700);
    this.text(iceDescription(match.ice), 1040, 42, 15, '#d9e8df', 700);
    this.text(`${(100 / match.ice).toFixed(1)}% pace`, 1040, 62, 11, '#8cafb6');
    this.button('P  Pause', 1150, 13, 105, 33, actions.pause, false, true);
    this.button(state.muted ? 'M  Sound off' : 'M  Sound on', 1150, 54, 105, 33, actions.mute, false, true);
    this.line(25, 113, 1255, 113, '#ad8552', 2);
  }

  drawHammer(x, y) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.4);
    this.panel(-2, -7, 5, 19, '#edc579', 1);
    this.panel(-8, -9, 18, 7, '#f4d494', 2);
    ctx.restore();
  }

  drawRivalPanel(state) {
    if (!['aim', 'thinking'].includes(state.phase) || state.showStats) return;
    this.panel(53, 193, 282, 146, '#123341ee', 9);
    this.text('RIVAL READS THE ICE', 70, 213, 13, '#e8d2a9', 800);
    this.text(`${DIFFICULTIES[state.match.difficulty].label} · ${state.searched || '—'} trials`, 70, 234, 11, '#96b5bf');
    if (!state.candidates.length) {
      this.text(state.phase === 'thinking' ? 'Mara studies the angles…' : 'Mara is watching your line.', 70, 268, 13, '#d8e7e8');
      this.text('Draw • Guard • Hit • Freeze', 70, 297, 11, '#86abb5');
    }
    state.candidates.slice(0, 3).forEach((candidate, index) => {
      const y = 263 + index * 25;
      if (candidate.chosen) this.panel(64, y - 11, 260, 23, '#32505a', 3);
      this.text(candidate.chosen ? '›' : '·', 73, y, 17, '#f4cb85', 800);
      this.text(candidate.label, 89, y, 13, '#e0eeeb', 600);
      this.text(`${candidate.points} pts  /  ${candidate.value.toFixed(1)}`, 311, y, 11,
        candidate.chosen ? '#f4cb85' : '#8fb4bf', 600, 'right');
    });
  }

  drawControls(state, actions, input) {
    const { phase, shot } = state;
    this.panel(0, 607, 1280, 113, '#0b2330', 0);
    this.line(25, 608, 1255, 608, '#a78050', 2);
    this.text(state.match.note, 30, 628, 13, '#e3d6b9', 600);
    this.button('S  Statistics', 1132, 614, 120, 26,
      () => { state.showStats = !state.showStats; }, state.showStats, true);
    if (phase === 'aim') {
      shotTypes.forEach((type, index) => {
        this.button(`${type.key} ${type.label}`, 28 + index * 91, 651, 85, 32,
          () => input.selectShot(type.id), shot.type === type.id, true);
      });
      this.text('WEIGHT', 592, 650, 9, '#87a9b3', 700);
      this.text(`${weightName(shot.weight)}  ${Math.round(shot.weight * 100)}%`, 822, 650, 10, '#efd2a1', 700, 'right');
      this.panel(592, 666, 230, 12, '#294b59', 5);
      const ctx = this.ctx;
      const gradient = ctx.createLinearGradient(592, 0, 822, 0);
      gradient.addColorStop(0, '#4dbbbb');
      gradient.addColorStop(0.6, '#ecd28a');
      gradient.addColorStop(1, '#d85f6d');
      this.panel(592, 666, Math.max(4, shot.weight * 230), 12, gradient, 5);
      this.circle(592 + shot.weight * 230, 672, 7, '#ffefd1', '#1d4b5a', 2);
      this.regions.push({ x: 581, y: 655, w: 252, h: 35, action: () => {
        input.dragWeight = true;
        input.setWeight(input.pointer.x);
      } });
      this.button('Q  ↶ IN', 848, 651, 92, 32, () => input.changeCurl(-1), shot.curl === -1, true);
      this.button('E  ↷ OUT', 948, 651, 92, 32, () => input.changeCurl(1), shot.curl === 1, true);
      this.button('THROW  →', 1063, 649, 189, 36, actions.throw, true);
      this.text('Aim on the ice · Arrows fine-tune · Hold/release SPACE for weight · Hold SPACE or mouse to sweep after release', 30, 703, 11, '#89aab3');
    } else if (phase === 'moving') {
      this.text(state.active?.team === 0 ? 'YOUR STONE IS RUNNING' : 'NORTH TIDE DELIVERY', 30, 665, 22, '#f2ead2', 700);
      this.text(state.active?.team === 0 ? 'HOLD SPACE OR MOUSE TO SWEEP' : 'MARA’S SWEEPERS READ THE PACE', 31, 696, 11, '#9ebfc5', 700);
      this.text('SWEEP EFFORT', 583, 658, 12, '#d6e7e4', 700);
      this.panel(583, 677, 285, 13, '#2a4855', 5);
      this.panel(583, 677, 285 * state.effort, 13, '#6ad5ce', 5);
      this.text(state.sweep ? 'HARD!  HARD!' : 'LET IT CURL', 926, 674, 23, state.sweep ? '#f6d397' : '#abc9cc', 700);
    } else {
      this.text(phase === 'thinking' ? 'MARA VALE IS CHOOSING A LINE' : currentPositionSummary(state.match), 30, 668, 21, '#e8e6d0', 700);
      this.text('Eight ends. Eight stones each. The team closest to the button counts.', 31, 699, 12, '#88acb7');
    }
  }

  drawTitle(state, actions) {
    this.panel(53, 192, 507, 352, '#102d3af2', 12);
    this.text('A GAME OF INCHES & INTENT', 78, 218, 11, '#e2bd7e', 800);
    this.text('Last Stone', 76, 263, 55, '#fff3d8', 500);
    this.text('at Kestrel Hall', 78, 309, 37, '#fff3d8', 500);
    this.line(79, 342, 532, 342, '#c4a47575', 1);
    this.text('Eight ends. Your hammer. One last chance.', 79, 364, 17, '#c8dfdf', 500);
    const difficulties = Object.entries(DIFFICULTIES);
    difficulties.forEach(([id, difficulty], index) => {
      this.button(`${index + 1}  ${difficulty.label}`, 78 + index * 151, 392, 142, 35,
        () => { state.difficulty = id; }, state.difficulty === id, true);
    });
    this.text('Aim with mouse  /  1–6 shot  /  Q E curl', 80, 451, 13, '#aec9cf');
    this.text('Hold & release SPACE to throw. Hold again to sweep.', 80, 473, 13, '#aec9cf');
    this.button('ENTER  ·  TAKE THE ICE', 79, 498, 452, 32, actions.start, true);
    this.panel(851, 511, 339, 34, '#102e3adf', 5);
    this.text('THE HAMMER IS THE LAST WORD.', 1020, 529, 12, '#f6e2b8', 800, 'center');
  }

  drawStatistics(state, x = 53, y = 194) {
    this.panel(x, y, 376, 253, '#102e3af3', 10);
    this.text('THE END IN NUMBERS', x + 18, y + 23, 13, '#e9ca94', 800);
    this.text('KES', x + 264, y + 53, 12, '#ff9aa4', 800, 'center');
    this.text('NTH', x + 333, y + 53, 12, '#6ee3df', 800, 'center');
    statisticsRows(state.match).forEach((row, index) => {
      const rowY = y + 82 + index * 29;
      this.line(x + 17, rowY + 14, x + 358, rowY + 14, '#60828a36');
      this.text(row.label, x + 18, rowY, 13, '#b5cdd1');
      row.values.forEach((value, team) => this.text(value, x + 264 + team * 69, rowY,
        16, team ? '#7be5df' : '#ffabb1', 700, 'center'));
    });
    const counter = scoreEnd(state.match.stones);
    this.text(`SHOT STONE  ${counter.team === null ? 'NONE' : TEAMS[counter.team].short}`, x + 18, y + 235, 11, '#f2d39c', 700);
  }

  drawScoring(state, actions) {
    const score = state.match.lastScore || scoreEnd(state.match.stones);
    const ctx = this.ctx;
    for (const id of score.counters) {
      const stone = state.match.stones.find(item => item.id === id);
      if (!stone) continue;
      ctx.save();
      ctx.setLineDash([3, 3]);
      this.line(SHEET.teeX, SHEET.centerY, stone.x, stone.y, '#ffe3a4', 3);
      ctx.restore();
    }
    this.panel(452, 207, 305, 167, '#123441ee', 9);
    this.text(`END ${state.match.end}  /  MEASURED`, 472, 231, 12, '#a8c6cc', 800);
    this.text(score.points ? `${score.points} FOR ${TEAMS[score.team].short}` : 'BLANK END', 472, 272, 35, '#ffdf9f', 700);
    this.text(score.points ? `${score.points} closer than the rival’s best.` : 'No stones count. Hammer stays.', 472, 308, 13, '#c3dadd');
    this.button(state.match.complete ? 'ENTER · MATCH RESULT' : 'ENTER · NEXT END', 472, 334, 264, 27, actions.confirm, true, true);
    const best = score.ranked[0];
    if (best) {
      this.panel(934, 464, 231, 34, '#113542ed', 6);
      this.text(`${(best.distance / 176 * 72).toFixed(1)} in  ·  SHOT STONE`, 1049, 482, 12, '#f8d99e', 700, 'center');
    }
    if (!state.showStats) this.drawStatistics(state);
  }

  drawPause(state, actions) {
    this.panel(400, 238, 418, 259, '#0c2836f7', 12);
    this.text('The ice can wait.', 609, 280, 37, '#f4e8cb', 500, 'center');
    this.text('P / Esc to resume · R to restart', 609, 327, 14, '#a4c5cb', 500, 'center');
    this.button('RETURN TO THE ICE', 432, 356, 354, 42, actions.pause, true);
    this.button('NEW MATCH', 432, 412, 354, 38, actions.restart);
    this.text('Your end and stones are preserved.', 609, 475, 12, '#81a9b7', 500, 'center');
  }

  drawResult(state, actions) {
    this.panel(63, 208, 585, 325, '#102d3af3', 12);
    this.text('HANDSHAKES AT KESTREL HALL', 88, 237, 12, '#ebc98f', 800);
    this.text(state.match.winner === 0 ? 'The last word is yours.' : 'North Tide takes the ice.', 87, 284, 35, '#f8edcf', 500);
    this.text(`${state.match.totals[0]}  —  ${state.match.totals[1]}`, 88, 349, 60, '#fff0ce', 700);
    this.text(`${state.match.end} ends played · ${DIFFICULTIES[state.match.difficulty].label}`, 90, 401, 17, '#b4d2d7');
    this.text('Every end told a story. There is always another line.', 90, 439, 14, '#8eb4be');
    this.button('ENTER · PLAY AGAIN', 89, 474, 532, 36, actions.start, true);
  }

  paint(state, actions, input) {
    this.regions = [];
    this.time = state.pose ? 1.2 : state.time;
    this.drawHall();
    this.drawSheet();
    this.drawBrushTrail(state.trail);
    this.drawPrediction(state);
    this.drawStones(state);
    this.drawSweepers(state);
    this.drawRivalPanel(state);
    if (state.showStats && state.phase !== 'title') this.drawStatistics(state);
    if (state.phase === 'scoring') this.drawScoring(state, actions);
    if (state.phase === 'title') this.drawTitle(state, actions);
    if (state.phase === 'paused') this.drawPause(state, actions);
    if (state.phase === 'result') this.drawResult(state, actions);
    this.drawScoreboard(state, actions);
    this.drawControls(state, actions, input);
    const ctx = this.ctx;
    const glow = ctx.createRadialGradient(730, 350, 250, 650, 360, 840);
    glow.addColorStop(0, '#e9d4a500');
    glow.addColorStop(1, '#0c1d2945');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 116, 1280, 491);
    input.setRegions(this.regions);
  }
}
