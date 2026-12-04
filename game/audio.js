(function (global) {
  'use strict';

  // All sound is synthesized locally. These short timbral sketches use no recorded performances.
  const MELODY = [293.66, 0, 440, 392, 0, 329.63, 0, 261.63, 0, 293.66, 0, 392, 329.63, 0, 293.66, 0];

  class LanternAudio {
    constructor() {
      this.context = null;
      this.muted = false;
      this.paused = false;
      this.phase = '';
      this.wind = '';
      this.beat = 0;
      this.nextBeat = 0;
      this.held = false;
    }

    unlock() {
      if (!this.context) {
        const Context = global.AudioContext || global.webkitAudioContext;
        if (!Context) return false;
        try {
          this.context = new Context();
        } catch (_) { return false; }
        const ctx = this.context;
        this.master = ctx.createGain();
        this.master.gain.value = this.muted || this.paused ? 0 : 0.42;
        this.master.connect(ctx.destination);
        const size = Math.floor(ctx.sampleRate * 1.5);
        this.noise = ctx.createBuffer(1, size, ctx.sampleRate);
        const samples = this.noise.getChannelData(0);
        let seed = 1701;
        for (let i = 0; i < size; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          samples[i] = seed / 0x80000000 - 1;
        }
      }
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return true;
    }

    setMuted(value) { this.muted = Boolean(value); this.applyVolume(); }
    setPaused(value) {
      this.paused = Boolean(value);
      if (!value && this.context) this.nextBeat = this.context.currentTime + 0.10;
      this.applyVolume();
    }

    applyVolume() {
      if (!this.context) return;
      const now = this.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.muted || this.paused ? 0 : 0.42, now, 0.03);
    }

    tone(frequency, time, length, volume, type = 'sine', attack = 0.012, endFrequency = frequency) {
      const ctx = this.context;
      const oscillator = ctx.createOscillator(), envelope = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, time);
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, time + length);
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), time + attack);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + length);
      oscillator.connect(envelope); envelope.connect(this.master);
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
      oscillator.start(time); oscillator.stop(time + length + 0.01);
    }

    pluck(frequency, time, volume = 0.25) {
      this.tone(frequency * 1.003, time, 1.12, volume, 'triangle', 0.008, frequency);
      this.tone(frequency * 2.004, time, 0.37, volume * 0.45);
      this.tone(frequency * 3, time + 0.003, 0.19, volume * 0.16);
    }

    gong(time, higher = false) {
      const base = higher ? 308 : 145;
      [1, 1.43, 2.12, 2.84].forEach((ratio, i) => {
        this.tone(base * ratio * 0.96, time, 1.30 - i * 0.20, 0.17 / (i + 1), 'sine', 0.012, base * ratio);
      });
    }

    windSound(time) {
      const ctx = this.context;
      const source = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter(), envelope = ctx.createGain();
      source.buffer = this.noise;
      filter.type = 'bandpass'; filter.Q.value = 0.7;
      filter.frequency.setValueAtTime(480, time);
      filter.frequency.exponentialRampToValueAtTime(1500, time + 0.38);
      filter.frequency.exponentialRampToValueAtTime(300, time + 1.22);
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(0.46, time + 0.26);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + 1.28);
      source.connect(filter); filter.connect(envelope); envelope.connect(this.master);
      source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect(); };
      source.start(time); source.stop(time + 1.30);
    }

    changeScene(s, now) {
      this.phase = s.phase;
      this.beat = 0;
      this.nextBeat = now + 0.32;
      this.held = false;
      if (s.phase === 'approach') this.gong(now, true);
      if (s.phase === 'choice') { this.pluck(392, now); this.pluck(523.25, now + 0.22); }
      if (s.phase === 'ending') {
        const notes = s.ending === 'together' ? [293.66, 392, 440, 587.33] : [392, 329.63, 293.66];
        notes.forEach((frequency, i) => this.pluck(frequency, now + i * 0.22));
        this.gong(now + 0.78);
      }
    }

    update(s) {
      if (!this.context || this.context.state !== 'running' || this.paused) return;
      const now = this.context.currentTime;
      if (s.phase !== this.phase) this.changeScene(s, now);
      if (s.phase === 'backstage' || s.phase === 'ending') return;
      if (s.phase === 'wind' && s.windPhase !== this.wind) {
        this.wind = s.windPhase;
        if (this.wind === 'warning') { this.tone(810, now, 0.14, 0.23, 'triangle'); this.tone(720, now + 0.18, 0.16, 0.18, 'triangle'); }
        if (this.wind === 'gust') this.windSound(now);
        if (this.wind === 'retry') this.tone(190, now, 0.25, 0.2, 'triangle', 0.008, 125);
        if (this.wind === 'clear') this.pluck(587.33, now, 0.13);
      } else if (s.phase !== 'wind') this.wind = '';
      if (s.holdProgress > 0 && !this.held) this.pluck(783.99, now, 0.10);
      this.held = s.holdProgress > 0;
      if (now + 0.045 < this.nextBeat) return;
      const at = Math.max(now, this.nextBeat);
      const index = this.beat++, frequency = MELODY[index % MELODY.length];
      if (s.phase === 'wind' && s.windPhase !== 'clear') {
        if (s.windPhase !== 'retry' && index % 2 === 0) this.tone(160, at, 0.16, 0.15, 'triangle', 0.007, 74);
        this.nextBeat = at + (s.windPhase === 'gust' ? 0.27 : 0.46);
      } else {
        if (frequency && !this.held) this.pluck(frequency, at, s.phase === 'choice' ? 0.11 : 0.17);
        if (index % 8 === 0 && !this.held) this.tone(146.83, at, 1.45, 0.13, 'sine', 0.25);
        this.nextBeat = at + 0.56;
      }
    }
  }

  global.LanternAudio = LanternAudio;
})(globalThis);
