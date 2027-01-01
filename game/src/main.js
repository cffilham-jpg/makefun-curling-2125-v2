import { PHYSICS, SHEET, seededRandom, DIFFICULTIES } from './config.js';
import { launchStone, stepWorld, stoneAtRest } from './physics.js';
import { createMatch, turnOrder, snapshotDelivery, finishDelivery, completeEnd, nextEnd } from './match.js';
import { shotPreset, predictPath } from './shots.js';
import { chooseShot, shouldSweepAI } from './ai.js';
import { HallAudio } from './audio.js';
import { HallRenderer } from './render.js';
import { GameInput } from './input.js';
import { stageShotPoses, previewMatch, historicTrail } from './poses.js';

const canvas = document.getElementById('rink');
const params = new URLSearchParams(location.search);
const random = seededRandom(Number(params.get('seed') || 7));
const audio = new HallAudio();
const renderer = new HallRenderer(canvas);
const state = {
  phase: 'title',
  difficulty: 'league',
  match: previewMatch(),
  shot: shotPreset('draw'),
  active: null,
  trail: historicTrail(),
  preview: [],
  previewDirty: true,
  candidates: [],
  sweep: 0,
  effort: 1,
  elapsed: 0,
  phaseTime: 0,
  pausedPhase: 'aim',
  showStats: false,
  muted: false,
  pose: params.get('shot'),
  painted: 0,
  time: 0,
};

function startMatch() {
  state.pose = null;
  state.match = createMatch(state.difficulty);
  state.trail = [];
  state.active = null;
  state.candidates = [];
  state.showStats = false;
  audio.unlock();
  prepareTurn();
}

function setPhase(phase) {
  state.phase = phase;
  state.phaseTime = 0;
}

function prepareTurn() {
  state.active = null;
  state.sweep = 0;
  state.effort = 1;
  state.elapsed = 0;
  if (turnOrder(state.match) === 0) {
    state.shot = shotPreset('draw', state.match.stones, 0, state.match.ice);
    state.previewDirty = true;
    setPhase('aim');
  } else {
    state.candidates = [];
    setPhase('thinking');
  }
}

function throwStone(shot = state.shot) {
  if (!['aim', 'thinking'].includes(state.phase)) return;
  const match = state.match;
  snapshotDelivery(match);
  state.shot = { ...shot };
  state.active = launchStone(turnOrder(match), match.end * 100 + match.delivered, shot);
  match.stones.push(state.active);
  state.elapsed = 0;
  state.effort = 1;
  state.sweep = 0;
  setPhase('moving');
  audio.unlock();
  audio.release();
}

function pause() {
  if (state.phase === 'paused') {
    setPhase(state.pausedPhase);
  } else if (['aim', 'moving', 'thinking'].includes(state.phase)) {
    state.pausedPhase = state.phase;
    setPhase('paused');
    input.clear();
    audio.stop();
  }
}

function confirm() {
  if (state.phase === 'title' || state.phase === 'result') startMatch();
  else if (state.phase === 'scoring') {
    state.pose = null;
    if (state.match.complete) {
      setPhase('result');
    } else {
      nextEnd(state.match, random);
      state.trail = [];
      state.showStats = false;
      prepareTurn();
    }
  } else if (state.phase === 'paused') pause();
  else if (state.phase === 'aim') throwStone();
}

const actions = {
  start: startMatch,
  throw: () => { state.pose = null; throwStone(); },
  pause,
  confirm,
  restart: startMatch,
  unlock: () => audio.unlock(),
  mute: () => { state.muted = audio.toggleMute(); },
};

const input = new GameInput(canvas, state, actions);

function settleDelivery() {
  const match = state.match;
  const finished = finishDelivery(match, state.active, state.shot);
  state.sweep = 0;
  input.clear();
  audio.stop();
  if (finished) {
    const result = completeEnd(match);
    match.note = result.points
      ? `${result.points} FOR ${result.team === 0 ? 'KESTREL' : 'NORTH TIDE'} · ${match.complete ? 'Match complete.' : 'The scoring team gives up the hammer.'}`
      : 'BLANK END · Hammer stays with its team.';
    state.active = null;
    setPhase('scoring');
    audio.chime(result.points);
  } else {
    setPhase('settled');
  }
  updateAccessibleStatus();
}

function updateAccessibleStatus() {
  const match = state.match;
  document.getElementById('status').textContent =
    `End ${match.end}. Score Kestrel ${match.totals[0]}, North Tide ${match.totals[1]}. `
    + `${match.hammer === 0 ? 'Kestrel' : 'North Tide'} hammer. ${match.note}`;
}

function recordTrail(dt) {
  for (const point of state.trail) point.age += dt;
  const stone = state.active;
  if (!stone || stone.removed) return;
  const last = state.trail[state.trail.length - 1];
  if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 6) {
    state.trail.push({
      x: stone.x,
      y: stone.y,
      age: 0,
      swept: state.sweep > 0.1,
      strength: state.sweep > 0.1 ? 1 : 0.18,
    });
  }
  if (state.trail.length > 1700) state.trail.splice(0, 100);
}

function updateMoving(dt) {
  state.elapsed += dt;
  const human = state.active.team === 0;
  const requested = human ? Number(input.sweeping())
    : shouldSweepAI(state.active, state.shot, state.match.ice);
  state.sweep = requested * Math.min(1, state.effort * 5);
  state.effort = Math.max(0, Math.min(1,
    state.effort + dt * (state.sweep > 0 ? -0.115 : 0.085)));
  let remaining = dt;
  let done = false;
  while (remaining > 0.00001) {
    const step = Math.min(remaining, PHYSICS.step);
    done = stepWorld(state.match.stones, state.active, step,
      state.match.ice, state.sweep, impulse => audio.clack(impulse));
    remaining -= step;
  }
  recordTrail(dt);
  if (done || state.elapsed > PHYSICS.maxSeconds) settleDelivery();
}

function update(dt) {
  state.time += dt;
  if (state.pose) return;
  state.phaseTime += dt;
  input.update(dt);
  if (state.phase === 'thinking') {
    if (!state.candidates.length && state.phaseTime > 0.25) {
      const decision = chooseShot(state.match, 1, random);
      state.aiShot = decision.shot;
      state.candidates = decision.candidates;
      state.searched = decision.searched;
    }
    if (state.phaseTime > 1.8 && state.aiShot) throwStone(state.aiShot);
  }
  if (state.phase === 'moving') updateMoving(dt);
  if (state.phase === 'settled' && state.phaseTime > 1.15) prepareTurn();
  audio.update(state.phase === 'moving' ? state.active : null,
    state.sweep, state.time, state.phase === 'paused');
}

if (state.pose) stageShotPoses(state, state.pose);
let previous = 0;
let accumulator = 0;

function frame(timestamp) {
  const elapsed = previous ? Math.min(0.10, (timestamp - previous) / 1000) : 1 / 60;
  previous = timestamp;
  accumulator += elapsed;
  while (accumulator >= 1 / 60) {
    update(1 / 60);
    accumulator -= 1 / 60;
  }
  if (state.previewDirty) {
    state.preview = predictPath(state.shot, state.match.ice);
    state.previewDirty = false;
  }
  renderer.paint(state, actions, input);
  state.painted++;
  if (state.painted >= 2) window.__shotReady = true;
  requestAnimationFrame(frame);
}

// A small read-only inspection surface makes browser verification reproducible.
window.kestrel = {
  get state() { return state; },
  start: startMatch,
  throw: actions.throw,
  confirm,
  choose: type => input.selectShot(type),
  pause,
};
updateAccessibleStatus();
requestAnimationFrame(frame);
