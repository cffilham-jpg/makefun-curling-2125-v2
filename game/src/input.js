import { VIEW, SHEET, clamp } from './config.js';
import { shotTypes, shotPreset } from './shots.js';

export class GameInput {
  constructor(canvas, state, actions) {
    this.canvas = canvas;
    this.state = state;
    this.actions = actions;
    this.pointer = { x: 0, y: 0, down: false };
    this.space = false;
    this.charging = false;
    this.chargeTime = 0;
    this.dragWeight = false;
    this.regions = [];
    this.install();
  }

  position(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * VIEW.width,
      y: (event.clientY - rect.top) / rect.height * VIEW.height,
    };
  }

  setRegions(regions) {
    this.regions = regions;
  }

  selectShot(type) {
    if (this.state.phase !== 'aim') return;
    this.state.shot = shotPreset(type, this.state.match.stones, 0,
      this.state.match.ice, this.state.shot.curl);
    this.state.previewDirty = true;
  }

  changeCurl(direction) {
    if (this.state.phase !== 'aim') return;
    this.state.shot.curl = direction;
    this.state.previewDirty = true;
  }

  setWeight(x) {
    this.state.shot.weight = clamp((x - 592) / 230, 0.02, 1);
    this.state.previewDirty = true;
  }

  install() {
    this.canvas.addEventListener('pointerdown', event => {
      this.actions.unlock();
      this.pointer = { ...this.position(event), down: true };
      this.canvas.setPointerCapture(event.pointerId);
      const region = [...this.regions].reverse().find(region =>
        this.pointer.x >= region.x && this.pointer.x <= region.x + region.w
        && this.pointer.y >= region.y && this.pointer.y <= region.y + region.h);
      if (region) {
        region.action();
        return;
      }
      if (this.state.phase === 'aim') this.aimAt(this.pointer);
    });
    this.canvas.addEventListener('pointermove', event => {
      const point = this.position(event);
      this.pointer.x = point.x;
      this.pointer.y = point.y;
      if (this.dragWeight) this.setWeight(point.x);
      else if (this.state.phase === 'aim' && point.y > SHEET.top && point.y < SHEET.bottom) {
        this.aimAt(point);
      }
    });
    const release = () => {
      this.pointer.down = false;
      this.dragWeight = false;
    };
    this.canvas.addEventListener('pointerup', release);
    this.canvas.addEventListener('pointercancel', release);
    window.addEventListener('keydown', event => this.keyDown(event));
    window.addEventListener('keyup', event => this.keyUp(event));
    window.addEventListener('blur', () => {
      this.space = false;
      this.pointer.down = false;
      this.charging = false;
      if (['aim', 'moving', 'thinking'].includes(this.state.phase)) this.actions.pause();
    });
  }

  aimAt(point) {
    const ratio = (SHEET.teeX - SHEET.releaseX) / Math.max(180, point.x - SHEET.releaseX);
    this.state.shot.aimY = clamp(SHEET.centerY + (point.y - SHEET.centerY) * ratio,
      SHEET.centerY - 300, SHEET.centerY + 300);
    this.state.shot.targetX = point.x;
    this.state.shot.targetY = point.y;
    this.state.previewDirty = true;
  }

  keyDown(event) {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat && !key.startsWith('arrow')) return;
    this.actions.unlock();
    if (key === 'm') this.actions.mute();
    if (key === 'p' || key === 'escape') this.actions.pause();
    if (key === 'r') this.actions.restart();
    if (key === 's') this.state.showStats = !this.state.showStats;
    if (key === 'enter') this.actions.confirm();
    if (this.state.phase === 'title') {
      if (key === '1') this.state.difficulty = 'club';
      if (key === '2') this.state.difficulty = 'league';
      if (key === '3') this.state.difficulty = 'championship';
    }
    if (key === ' ') {
      this.space = true;
      if (this.state.phase === 'aim') {
        this.charging = true;
        this.chargeTime = 0;
      }
    }
    if (this.state.phase !== 'aim') return;
    const type = shotTypes.find(shot => shot.key === key);
    if (type) this.selectShot(type.id);
    if (key === 'q') this.changeCurl(-1);
    if (key === 'e') this.changeCurl(1);
    if (key === 'arrowup') this.state.shot.aimY -= 2;
    if (key === 'arrowdown') this.state.shot.aimY += 2;
    if (key === 'arrowleft') this.state.shot.weight = clamp(this.state.shot.weight - 0.005, 0.02, 1);
    if (key === 'arrowright') this.state.shot.weight = clamp(this.state.shot.weight + 0.005, 0.02, 1);
    this.state.previewDirty = true;
  }

  keyUp(event) {
    if (event.key !== ' ') return;
    this.space = false;
    if (this.charging && this.state.phase === 'aim') this.actions.throw();
    this.charging = false;
  }

  update(dt) {
    if (!this.charging || this.state.phase !== 'aim') return;
    this.chargeTime += dt;
    this.state.shot.weight = 0.1 + (1 - Math.cos(this.chargeTime * 1.65)) * 0.45;
    this.state.previewDirty = true;
  }

  sweeping() {
    return this.state.phase === 'moving' && (this.space || this.pointer.down);
  }

  clear() {
    this.pointer.down = false;
    this.space = false;
    this.charging = false;
    this.dragWeight = false;
  }
}
