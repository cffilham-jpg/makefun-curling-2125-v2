export class HallAudio {
  constructor() {
    this.context = null;
    this.muted = false;
    this.master = null;
    this.rumble = null;
    this.sweepVoice = null;
    this.lastClack = 0;
  }

  unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.26;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.26;
    return this.muted;
  }

  tone(frequency, duration, volume, type = 'sine', delay = 0) {
    if (!this.context || this.muted) return;
    const time = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  }

  clack(impulse) {
    if (!this.context) return;
    const time = this.context.currentTime;
    if (time - this.lastClack < 0.035) return;
    this.lastClack = time;
    this.tone(1280 + Math.min(500, impulse * 2), 0.09, 0.11, 'triangle');
    this.tone(310, 0.14, 0.14, 'sine');
  }

  chime(points = 1) {
    [523.25, 659.25, 783.99, 1046.5].slice(0, Math.min(4, points + 2))
      .forEach((frequency, index) => this.tone(frequency, 0.6, 0.14, 'sine', index * 0.12));
  }

  release() {
    this.tone(185, 0.16, 0.07, 'triangle');
    this.tone(98, 0.21, 0.06, 'sine', 0.02);
  }

  noiseVoice(low, high) {
    if (!this.context) return null;
    const length = this.context.sampleRate * 2;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    let sample = 0;
    for (let i = 0; i < length; i++) {
      sample = sample * 0.7 + (Math.random() * 2 - 1) * 0.3;
      data[i] = sample;
    }
    const source = this.context.createBufferSource();
    const lowpass = this.context.createBiquadFilter();
    const highpass = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = high;
    highpass.type = 'highpass';
    highpass.frequency.value = low;
    gain.gain.value = 0;
    source.buffer = buffer;
    source.loop = true;
    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.master);
    source.start();
    return {
      source,
      lowpass,
      highpass,
      gain,
    };
  }

  slide(speed) {
    if (!this.context) return;
    if (!this.rumble && speed > 1) this.rumble = this.noiseVoice(60, 550);
    if (!this.rumble) return;
    const volume = Math.min(0.65, speed / 420);
    const time = this.context.currentTime;
    this.rumble.gain.gain.setTargetAtTime(volume, time, 0.09);
    this.rumble.lowpass.frequency.setTargetAtTime(220 + speed * 2, time, 0.1);
  }

  sweep(effort, time) {
    if (!this.context) return;
    if (!this.sweepVoice && effort > 0) this.sweepVoice = this.noiseVoice(700, 4800);
    if (!this.sweepVoice) return;
    const rhythm = 0.35 + Math.abs(Math.sin(time * 14)) * 0.65;
    this.sweepVoice.gain.gain.setTargetAtTime(effort * rhythm * 0.32,
      this.context.currentTime, 0.025);
  }

  update(active, sweep, time, paused) {
    if (!this.context) return;
    const speed = paused || !active || active.removed
      ? 0 : Math.hypot(active.vx, active.vy);
    this.slide(speed);
    this.sweep(paused ? 0 : sweep, time);
  }

  stop() {
    if (!this.context) return;
    if (this.rumble) {
      this.rumble.gain.gain.setTargetAtTime(0, this.context.currentTime, 0.05);
    }
    if (this.sweepVoice) {
      this.sweepVoice.gain.gain.setTargetAtTime(0, this.context.currentTime, 0.05);
    }
  }
}
