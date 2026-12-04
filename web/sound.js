// Original recordings and attributions are in assets/audio/录音与授权.md.
const beds = {
  map: {gain: .40, duration: 44.16},
  jiehuodu: {file: 'river', gain: .33, duration: 29.24},
  bridge: {gain: .34, duration: 34.72},
  nezha: {gain: .43, duration: 35.84},
  wukong: {gain: .47, duration: 29.44},
  liangzhu: {gain: .26, duration: 32.1},
  xixiang: {instrument: true},
  wjiapo: {gain: .22, duration: 48},
  baishe: {gain: .31, duration: 30.25},
};
const vocals = {wjiapo: .32};
const cues = {
  wood: {gain: .27, interval: .11, group: 'action'},
  light: {gain: .32, interval: .23, group: 'action', length: .58},
  water: {gain: .33, interval: .32, group: 'action', length: .68},
  coin: {gain: .36, interval: .30, group: 'action', length: .54},
  hurt: {file: 'wood', rate: .64, gain: .39, interval: .20, group: 'impact'},
  guard: {file: 'light', rate: 1.6, gain: .38, interval: .20, group: 'impact', length: .21},
  'armour-break': {file: 'gong', rate: 1.5, gain: .38, interval: .32, group: 'impact', length: .44},
  gong: {gain: .37, interval: .70, group: 'transition', length: 1.05},
  finish: {gain: .43, interval: .70, group: 'transition', length: 1.9},
  qin0: {gain: .64, interval: .09, group: 'qin'},
  qin1: {gain: .52, interval: .09, group: 'qin'},
  qin2: {gain: .64, interval: .09, group: 'qin'},
  qin3: {gain: .52, interval: .09, group: 'qin'},
};
const cueFiles = new Set(Object.entries(cues).map(([name, cue]) => cue.file ?? name));
const cueLimits = {action: 2, impact: 2, transition: 1, qin: 2};
const masterLevel = .82;
const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const fileURL = name => new URL('./assets/audio/' + name + '.mp3', import.meta.url);

function ramp(param, target, now, time) {
  if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
  else {
    const value = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(value, now);
  }
  param.linearRampToValueAtTime(target, now + time);
}

export class StageSound {
  constructor() {
    this.key = 'map';
    this.index = 0;
    this.ctx = null;
    this.enabled = false;
    this.paused = false;
    this.muted = false;
    this.musicLevel = 1;
    this.effectsLevel = 1;
    this.away = false;
    this.active = null;
    this.bedRequest = null;
    this.bedReadyAt = 0;
    this.voice = null;
    this.voiceRequest = null;
    this.voicePlayed = false;
    this.cache = new Map();
    this.fx = new Set();
    this.lastCue = new Map();
    this.hitEpoch = 0;
    this.warming = false;
    this.gesture = () => { if (!this.enabled || this.ctx?.state !== 'running') void this.unlock(); };
    this.visibility = () => this.syncPower();
    this.leave = () => { this.away = true; this.syncPower(); };
    this.return = () => { this.away = false; this.syncPower(); };
    for (const event of ['pointerdown', 'pointerup', 'keydown', 'touchend']) {
      window.addEventListener(event, this.gesture, {capture: true, passive: true});
    }
    document.addEventListener('visibilitychange', this.visibility);
    window.addEventListener('pagehide', this.leave);
    window.addEventListener('pageshow', this.return);
  }

  unlock() {
    if (this.disposed || document.hidden || this.away) return Promise.resolve(false);
    if (!this.ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return Promise.resolve(false);
      try { this.ctx = new Audio({latencyHint: 'interactive'}); }
      catch { return Promise.resolve(false); }

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted || this.paused ? 0 : masterLevel;
      this.music = this.ctx.createGain();
      this.phraseDuck = this.ctx.createGain();
      this.effects = this.ctx.createGain();
      this.musicVolume = this.ctx.createGain();
      this.effectsVolume = this.ctx.createGain();
      this.musicVolume.gain.value = this.musicLevel;
      this.effectsVolume.gain.value = this.effectsLevel;
      this.music.connect(this.phraseDuck).connect(this.musicVolume).connect(this.master);
      this.effects.connect(this.effectsVolume).connect(this.master);

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -3;
      limiter.knee.value = 3;
      limiter.ratio.value = 10;
      limiter.attack.value = .003;
      limiter.release.value = .09;
      this.master.connect(limiter).connect(this.ctx.destination);
    }
    if (this.enabled && this.paused) return Promise.resolve(true);
    // Resume in the original user gesture, including touchend on iOS.
    const resumed = this.ctx.state === 'running' ? Promise.resolve() : this.ctx.resume();
    return resumed.then(() => {
      if (this.disposed) return false;
      this.enabled = true;
      if (!this.canPlay()) { this.syncPower(); return true; }
      this.startPlayback();
      if (!this.warming) {
        this.warming = true;
        for (const file of cueFiles) this.buffer(file).catch(() => {});
      }
      return true;
    }, () => false);
  }

  canPlay() {
    return this.enabled && this.ctx?.state === 'running' &&
      !this.disposed && !this.paused && !this.away && !document.hidden;
  }

  buffer(name) {
    let promise = this.cache.get(name);
    if (!promise) {
      promise = fetch(fileURL(name)).then(response => {
        if (!response.ok) throw new Error('Audio ' + name + ' HTTP ' + response.status);
        return response.arrayBuffer();
      }).then(data => this.ctx.decodeAudioData(data));
      this.cache.set(name, promise);
      promise.catch(() => { if (this.cache.get(name) === promise) this.cache.delete(name); });
    }
    return promise;
  }

  scene(key, {restart = false} = {}) {
    if (!has(beds, key) || this.disposed) return;
    if (this.key !== key || restart) {
      this.stopZheng();
      this.key = key;
      this.index = 0;
      this.bedRequest = null;
      this.clearCues();
      this.clearVoice();
      this.leaveBed();
      const keep = ['map', beds[key].file || key, key + '-voice'];
      for (const name of this.cache.keys()) {
        if (!cueFiles.has(name) && !keep.includes(name)) this.cache.delete(name);
      }
    }
    this.startPlayback();
  }

  leaveBed() {
    const bed = this.active;
    if (!bed) return;
    this.active = null;
    const now = this.ctx.currentTime;
    if (bed.start > now) {
      bed.source.stop(now);
      return;
    }
    // The next track starts after this fade, even during rapid navigation.
    this.bedReadyAt = now + .30;
    ramp(bed.gain.gain, 0, now, .29);
    bed.source.stop(this.bedReadyAt);
  }

  startPlayback() {
    if (!this.canPlay()) return;
    this.startBed();
    this.entrance();
  }

  startBed() {
    if (this.active || this.bedRequest || beds[this.key].instrument) return;
    const key = this.key, bed = beds[key], request = {};
    this.bedRequest = request;
    this.buffer(bed.file || key).then(buffer => {
      if (this.bedRequest !== request || !this.canPlay()) return;
      const now = this.ctx.currentTime;
      const start = Math.max(now + .02, this.bedReadyAt);
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.loopEnd = Math.min(bed.duration, buffer.duration);
      gain.gain.value = 0;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(bed.gain, start + .58);
      source.connect(gain).connect(this.music);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.start(start);
      this.active = {source, gain, start};
    }).catch(() => {}).finally(() => {
      if (this.bedRequest === request) this.bedRequest = null;
    });
  }

  // The hand-played melody, scheduled left hand and visual score share this transport.
  // Suspending the context freezes both scheduled sources and the playhead.
  async startZheng(accompaniment) {
    this.stopZheng();
    const take = {nodes:new Set(), bus:null, samples:null, start:0};
    this.zheng = take;
    if (!await this.unlock()) throw new Error('Audio gesture required');
    const names = ['zheng-a3','zheng-g4','zheng-d5'];
    const samples = await Promise.all(names.map(name => this.buffer(name)));
    if (this.zheng !== take || this.key !== 'xixiang' || this.disposed) return null;
    take.samples = samples;
    take.bus = this.ctx.createGain();
    take.bus.connect(this.music);
    take.start = Math.max(this.ctx.currentTime + .11, this.bedReadyAt);
    for (const n of accompaniment) {
      this.zhengNote(take, n.pitch, take.start+n.time, n.gain, n.length);
    }
    let last = 0;
    return {
      position: () => {
        const ctx = this.ctx;
        const stamp = ctx.getOutputTimestamp?.();
        let audible = ctx.currentTime;
        if (ctx.state === 'running' && stamp && stamp.performanceTime > 0) {
          const drift = Math.max(0,Math.min(.07,(performance.now()-stamp.performanceTime)/1000));
          audible = Math.min(ctx.currentTime,stamp.contextTime+drift);
        }
        last = Math.max(last, audible-take.start);
        return last;
      },
      strike: (pitch, gain = .65) => {
        if (this.zheng !== take || !this.canPlay() || this.muted || !this.effectsLevel) return;
        const note = this.zhengNote(take, pitch, this.ctx.currentTime+.003, gain, 2.35, this.effects);
        this.trackCue(note);
      },
    };
  }

  zhengNote(take, pitch, when, level, length, destination = take.bus) {
    const tunings = [57.11, 66.96, 73.96];
    const index = pitch <= 62 ? 0 : pitch <= 70 ? 1 : 2;
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    source.buffer = take.samples[index];
    const rate = Math.pow(2,(pitch-tunings[index])/12);
    source.playbackRate.value = rate;
    const duration = Math.min(length,source.buffer.duration/rate);
    gain.gain.setValueAtTime(level,when);
    gain.gain.setValueAtTime(level,when+Math.max(.025,duration-.17));
    gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    source.connect(gain).connect(destination);
    take.nodes.add(source);
    source.onended = () => { take.nodes.delete(source);source.disconnect();gain.disconnect(); };
    source.start(when);source.stop(when+duration);
    return {source, gain};
  }

  stopZheng() {
    const take = this.zheng;
    if (!take) return;
    this.zheng = null;
    for (const source of take.nodes) source.stop();
    take.bus?.disconnect();
  }

  act(index) {
    const n = Math.max(0, Math.min(2, Math.floor(Number(index) || 0)));
    if (this.index === n) return;
    this.index = n;
    if (n < 2) this.clearVoice();
    this.entrance();
  }

  entrance() {
    const key = this.key;
    if (this.index !== 2 || !has(vocals, key) ||
      this.voicePlayed || this.voiceRequest || !this.canPlay()) return;

    const request = {};
    this.voiceRequest = request;
    this.buffer(key + '-voice').then(buffer => {
      if (this.voiceRequest !== request || !this.canPlay()) return;
      const now = this.ctx.currentTime;
      // Wujiapo's bed already contains a different singer. Fade it out ahead of the entrance.
      this.mixForVoice(true);
      this.voicePlayed = true;
      const voice = this.oneShot(buffer, vocals[key], this.musicVolume, now + .19);
      this.voice = voice;
      voice.source.addEventListener('ended', () => {
        if (this.voice !== voice || this.disposed) return;
        this.voice = null;
        this.mixForVoice(false);
      }, {once: true});
    }).catch(() => {}).finally(() => {
      if (this.voiceRequest === request) this.voiceRequest = null;
    });
  }

  mixForVoice(playing) {
    const now = this.ctx.currentTime;
    ramp(this.music.gain, playing ? 0 : 1,
      now, playing ? .17 : .75);
    this.duckEffectsForVoice(playing);
  }

  duckEffectsForVoice(playing) {
    const audible = playing && this.musicLevel > 0;
    ramp(this.effects.gain, audible ? .42 : 1, this.ctx.currentTime, audible ? .12 : .40);
  }

  clearVoice() {
    this.voiceRequest = null;
    this.voicePlayed = false;
    if (!this.voice) return;
    this.retire(this.voice, .12);
    this.voice = null;
    this.mixForVoice(false);
  }

  oneShot(buffer, level, destination, start, length = buffer.duration, rate = 1) {
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = level;
    if (length < buffer.duration / rate) {
      gain.gain.setValueAtTime(level, start + length - .12);
      gain.gain.linearRampToValueAtTime(0, start + length);
    }
    source.connect(gain).connect(destination);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start(start, 0, length * rate);
    return {source, gain};
  }

  retire(item, seconds) {
    if (item.stopping) return;
    item.stopping = true;
    ramp(item.gain.gain, 0, this.ctx.currentTime, seconds);
    item.source.stop(this.ctx.currentTime + seconds);
  }

  clearCues() {
    this.hitEpoch++;
    this.lastCue.clear();
    for (const item of this.fx) this.retire(item, .04);
    if (this.phraseDuck) ramp(this.phraseDuck.gain, 1, this.ctx.currentTime, .15);
  }

  trackCue(item) {
    this.fx.add(item);
    item.source.addEventListener('ended', () => this.fx.delete(item), {once: true});
  }

  cue(name) {
    if (!has(cues, name) || !this.ctx || this.disposed || this.paused ||
      this.muted || !this.effectsLevel || this.away || document.hidden) return;

    const cue = cues[name], epoch = this.hitEpoch, requested = performance.now();
    if (requested - (this.lastCue.get(name) ?? -Infinity) < cue.interval * 1000) return;
    this.lastCue.set(name, requested);
    this.buffer(cue.file ?? name).then(buffer => {
      if (this.hitEpoch !== epoch || !this.canPlay() || this.muted || performance.now() - requested > 450) return;
      const playing = [...this.fx].filter(item => !item.stopping && item.group === cue.group);
      if (playing.length >= cueLimits[cue.group]) this.retire(playing[0], .04);
      const now = this.ctx.currentTime;
      const rate = cue.rate ?? 1;
      const natural = buffer.duration / rate;
      const length = Math.min(natural, cue.length ?? natural);
      const item = this.oneShot(buffer, cue.gain, this.effects, now, length, rate);
      item.group = cue.group;
      this.trackCue(item);
      if (cue.group === 'qin') {
        const gain = this.phraseDuck.gain;
        ramp(gain, .20, now, .03);
        gain.setValueAtTime(.20, now + 1.22);
        gain.linearRampToValueAtTime(1, now + 1.75);
      }
    }).catch(() => {});
  }

  setLevels(music, effects) {
    const previousMusic = this.musicLevel, previousEffects = this.effectsLevel;
    this.musicLevel = music;
    this.effectsLevel = effects;
    if (!this.ctx || this.disposed) return;

    const now = this.ctx.currentTime;
    if (music !== previousMusic) {
      ramp(this.musicVolume.gain, music, now, .06);
      if (this.voice && (!music || !previousMusic)) this.duckEffectsForVoice(true);
    }
    if (effects !== previousEffects) {
      ramp(this.effectsVolume.gain, effects, now, .06);
      if (!effects) this.clearCues();
    }
  }

  pause(value) {
    this.paused = Boolean(value);
    this.syncPower();
  }
  mute(value) {
    this.muted = Boolean(value);
    this.syncPower();
  }
  syncPower() {
    if (!this.ctx || this.disposed) return;
    clearTimeout(this.sleepTimer);
    const ctx = this.ctx, sleep = this.paused || document.hidden || this.away;
    ramp(this.master.gain, sleep || this.muted ? 0 : masterLevel, ctx.currentTime, .035);
    if (sleep || this.muted) this.clearCues();
    if (sleep) {
      if (document.hidden || this.away || this.key === 'xixiang') ctx.suspend().catch(() => {});
      else this.sleepTimer = setTimeout(() => {
        if (!this.disposed && this.paused) ctx.suspend().catch(() => {});
      }, 55);
    } else if (this.enabled) {
      if (ctx.state !== 'running') ctx.resume().then(() => this.startPlayback(), () => {});
      else this.startPlayback();
    }
  }

  dispose() {
    this.stopZheng();
    this.disposed = true;
    clearTimeout(this.sleepTimer);
    for (const event of ['pointerdown', 'pointerup', 'keydown', 'touchend']) {
      window.removeEventListener(event, this.gesture, true);
    }
    document.removeEventListener('visibilitychange', this.visibility);
    window.removeEventListener('pagehide', this.leave);
    window.removeEventListener('pageshow', this.return);
    this.cache.clear();
    this.ctx?.close().catch(() => {});
  }
}
