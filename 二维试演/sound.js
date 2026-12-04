(function (global) {
  'use strict';

  const melody = [294, 0, 392, 440, 0, 392, 330, 0, 262, 294, 0, 392, 330, 0];
  class StageSound {
    constructor() {
      this.context = null;
      this.voices = ['童子开场.mp3','渡娘开场.mp3'].map(name => {
        const track = new Audio(global.ShadowMedia?.[name] || 'assets/' + name);
        track.preload = 'auto';
        track.volume = 0.87;
        return track;
      });
      this.voiceIndex = -1;
      this.nextNote = 0;
      this.beat = 0;
      this.wave = 'calm';
      this.quiet = false;
      this.introTime = -1;
    }
    unlock() {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!this.context && Ctx) {
        this.context = new Ctx();
        this.master = this.context.createGain();
        this.master.gain.value = .37;
        this.master.connect(this.context.destination);
      }
      if (this.context?.state === 'suspended') this.context.resume().catch(() => {});
    }
    tone(freq, seconds, strength, delay = 0, finalFreq = freq, kind = 'sine') {
      const ctx = this.context;
      if (!ctx || ctx.state !== 'running' || this.quiet) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator(), envelope = ctx.createGain();
      osc.type = kind;
      osc.frequency.setValueAtTime(freq,now);
      osc.frequency.exponentialRampToValueAtTime(finalFreq,now + seconds);
      envelope.gain.setValueAtTime(.0001,now);
      envelope.gain.exponentialRampToValueAtTime(strength,now + .012);
      envelope.gain.exponentialRampToValueAtTime(.0001,now + seconds);
      osc.connect(envelope); envelope.connect(this.master);
      osc.onended = () => { osc.disconnect(); envelope.disconnect(); };
      osc.start(now); osc.stop(now + seconds + .02);
    }
    pluck(f, delay = 0, gain = .22) {
      this.tone(f,1.12,gain,delay,f*.998,'triangle');
      this.tone(f*2.01,.42,gain*.38,delay);
      this.tone(f*3,.18,gain*.17,delay);
    }
    onEvent(event) {
      if (event === 'start') { this.beat=0; this.tone(620,.16,.20,0,390,'triangle'); }
      if (event === 'turn') this.pluck(294);
      if (event === 'reveal') this.pluck(587.33);
      if (event === 'lamp') { this.pluck(440); this.pluck(659,.12,.14); }
      if (event === 'ready') this.tone(800,.10,.15,0,460,'triangle');
      if (event === 'stroke') this.tone(155,.45,.3,0,67,'triangle');
      if (event === 'splash') { this.tone(305,.33,.19,0,100,'triangle'); this.tone(170,.3,.14,.09,76); }
      if (event === 'end') { [294,392,440,588].forEach((v,i) => this.pluck(v,i*.22)); }
    }
    stopVoice() {
      if (this.voiceIndex >= 0) this.voices[this.voiceIndex].pause();
      this.voiceIndex = -1;
    }
    update(s, events) {
      const quiet = s.paused || s.muted;
      if (quiet !== this.quiet && this.master) {
        this.master.gain.setTargetAtTime(quiet ? 0 : .37,this.context.currentTime,.025);
      }
      this.quiet = quiet;
      if (s.phase === 'intro' && !quiet) {
        const i = s.phaseTime < 4.8 ? 0 : 1;
        if (this.voiceIndex !== i || s.phaseTime < this.introTime) {
          this.stopVoice();
          this.voiceIndex = i;
          const audio = this.voices[i], offset = s.phaseTime - (i ? 4.8 : 0);
          if (!Number.isFinite(audio.duration) || offset < audio.duration) {
            audio.currentTime = Math.max(0,offset);
            audio.play().catch(() => {});
          }
        }
        this.introTime = s.phaseTime;
      } else { this.stopVoice(); this.introTime = -1; }
      if (quiet) return;
      for (const event of events) this.onEvent(event);
      if (s.phase === 'ferry' && s.wavePhase === 'warning' && this.wave !== 'warning') {
        this.tone(530,.12,.20,0,360,'triangle'); this.tone(480,.12,.16,.19,300,'triangle');
      }
      this.wave = s.wavePhase;
      if (!this.context || ['title','intro','end'].includes(s.phase)) return;
      const now = this.context.currentTime;
      if (now >= this.nextNote) {
        const f = melody[this.beat++ % melody.length];
        if (f) this.pluck(f,0,.065);
        this.nextNote=now + (s.phase === 'ferry' ? 1.03 : 1.35);
      }
    }
  }
  global.StageSound = StageSound;
})(window);
