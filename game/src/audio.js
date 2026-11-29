// Lullock — the night sound: a soft low pad and a faint hush of air,
// generated live with WebAudio. No audio files, nothing downloaded.
// The pad starts only after the player begins (browsers ask for a gesture),
// and it quiets, never stops abruptly, as the session dims.

import { AUDIO_GAIN_START, AUDIO_GAIN_END } from './config.js';

export class NightSound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.padFilter = null;
    this.started = false;
    this.muted = false;
    this.quietness = 0; // 0 = full night sound, 1 = nearly silent
  }

  // Call from a click or keypress. Safe to call twice.
  begin() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    // Fade the pad in over four slow seconds: no sudden sound.
    this.master.gain.linearRampToValueAtTime(this.gainNow(), ctx.currentTime + 4);

    // Low pad: two warm sines a fifth apart, breathing slowly.
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 620;
    this.padFilter.Q.value = 0.4;
    this.padFilter.connect(this.master);

    const padGain = ctx.createGain();
    padGain.gain.value = 0.5;
    padGain.connect(this.padFilter);

    const notes = [110.0, 164.81, 220.0];
    for (const freq of notes) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const voice = ctx.createGain();
      voice.gain.value = freq === 220.0 ? 0.10 : 0.22;
      osc.connect(voice);
      voice.connect(padGain);
      osc.start();
    }
    // One slow breath of volume on the pad, a 24-second swell.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 1 / 24;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.12;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    lfo.start();

    // Night air: a loop of filtered noise, barely there.
    const noise = this.makeNoiseBuffer(ctx);
    const air = ctx.createBufferSource();
    air.buffer = noise;
    air.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 420;
    airFilter.Q.value = 0.6;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.05;
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(this.master);
    air.start();

    this.started = true;
  }

  makeNoiseBuffer(ctx) {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // gentle brown-ish hush
      data[i] = last * 3.5;
    }
    return buffer;
  }

  gainNow() {
    const base = AUDIO_GAIN_START + (AUDIO_GAIN_END - AUDIO_GAIN_START) * this.quietness;
    return this.muted ? 0 : base;
  }

  // The session calls this as it dims: the sound follows the light down.
  setQuietness(q) {
    this.quietness = Math.max(0, Math.min(1, q));
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(this.gainNow(), this.ctx.currentTime, 1.5);
    if (this.padFilter) {
      const freq = 620 - 320 * this.quietness;
      this.padFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 1.5);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(this.gainNow(), this.ctx.currentTime, 0.4);
  }

  // A soft two-note chime when a ring settles. Quiet on purpose.
  chime() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      const t0 = now + i * 0.35;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.10, t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 2.6);
    });
  }

  // One low, warm bell when a whole scene settles.
  sceneBell() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 392.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 3.6);
  }
}
