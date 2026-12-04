(function (global) {
  'use strict';

  const INTRO_CHANGE = 4.8;
  const INTRO_END = 10.2;
  const POLE_HIGH = 0.82;
  const POLE_LOW = 0.13;
  const WATERLINE = 0.48;
  const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
  const blend = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
  const aliases = {
    KeyA: 'left', ArrowLeft: 'left', a: 'left', KeyD: 'right', ArrowRight: 'right', d: 'right',
    KeyW: 'up', KeyU: 'up', ArrowUp: 'up', w: 'up', u: 'up',
    KeyS: 'down', KeyJ: 'down', ArrowDown: 'down', s: 'down', j: 'down',
    Space: 'action', ' ': 'action', Enter: 'action', confirm: 'action'
  };
  const controls = new Set(['left', 'right', 'up', 'down', 'action']);

  class ShadowPlay {
    constructor() {
      this.state = {};
      this.sources = new Map();
      this.events = [];
      this.reset();
    }

    reset() {
      const { muted = false, assist = false } = this.state;
      Object.assign(this.state, {
        phase: 'title', time: 0, phaseTime: 0, paused: false, muted, assist,
        turn: 0.12, split: 0, turnReady: false, wrist: 0.18, lampY: 0.65, inReach: false,
        pole: 0.25, boat: 0, wave: 0, wavePhase: 'calm', strokeState: 'lift',
        caught: false, strokes: 0, retries: 0, score: 0,
        line: '万象班新编影戏', lineSpeaker: '', cue: '借火渡', hint: '等灯亮起，听一折渡口的故事。'
      });
      this.releaseAll();
      this.events.length = 0;
      this.pending = null;
      this.turnRate = this.wristRate = this.poleRate = 0;
      this.tipTime = this.recovery = this.waveClock = 0;
      this.peakPole = 0;
      this.wristTravel = 0;
      this.assistTide = false;
      this.dragged = false;
      return this.state;
    }

    drainEvents() { return this.events.splice(0); }
    emit(event) { this.events.push(event); }

    releaseAll() {
      this.sources.clear();
      this.dragged = false;
      this.turnRate = this.wristRate = this.poleRate = 0;
    }

    pause() {
      if (this.state.paused || ['title', 'end'].includes(this.state.phase)) return false;
      this.releaseAll();
      this.state.paused = true;
      this.emit('pause');
      return true;
    }

    resume() {
      if (!this.state.paused) return false;
      this.releaseAll();
      this.state.paused = false;
      this.emit('resume');
      return true;
    }

    restart() { this.reset(); this.enter('intro'); return true; }

    act(action) {
      const s = this.state;
      if (action === 'mute') { s.muted = !s.muted; this.emit('mute'); return true; }
      if (action === 'assist') {
        s.assist = !s.assist;
        this.assistTide = s.assist && s.strokes === 1 && ['ready', 'push'].includes(s.strokeState);
        this.updateLamp(); this.updateWave(); this.refreshHint(); this.emit('assist'); return true;
      }
      if (action === 'togglePause') return s.paused ? this.resume() : this.pause();
      if (action === 'pause') return this.pause();
      if (action === 'resume') return this.resume();
      if (action === 'restart') return this.restart();
      if (action === 'start' && s.phase === 'title') { this.enter('intro'); return true; }
      if (s.paused) return false;
      if (action === 'skip' && s.phase === 'intro') { this.enter('turn'); return true; }
      if (action === 'confirm' || action === 'action') return this.confirm();
      return false;
    }

    enter(phase) {
      this.releaseAll();
      this.pending = null;
      this.tipTime = 0;
      const s = this.state;
      s.phase = phase; s.phaseTime = 0;
      if (phase === 'intro') {
        s.cue = '渡口借火'; s.lineSpeaker = '童子'; s.line = '船家！带盏灯算一个人，还是两个？';
        this.emit('start');
      } else if (phase === 'turn') {
        s.cue = '捻杆辨影'; s.lineSpeaker = '渡娘'; s.line = '两只手，怎么叠成了一只？';
        this.emit('turn');
      } else if (phase === 'catch') {
        s.turnReady = false; s.split = 1;
        s.cue = '接灯'; s.lineSpeaker = '童子'; s.line = '借你一趟火，照我们过河。';
        this.updateLamp(); this.emit('catch');
      } else if (phase === 'ferry') {
        s.cue = '第一篙'; s.lineSpeaker = '渡娘'; s.line = '灯要稳，篙要沉。坐好了。';
        s.strokeState = 'lift'; s.inReach = false; this.emit('ferry');
      } else if (phase === 'end') {
        s.boat = 1; s.score = 100; s.cue = '三缺渡钱'; s.lineSpeaker = '小满';
        s.line = '三道锉痕，一根蓝线。这不是我娘的手。';
        s.wave = 0; s.wavePhase = 'calm'; this.emit('end');
      }
      this.refreshHint();
    }

    defer(phase, seconds) { this.pending = { phase, seconds }; }

    active(control) {
      for (const held of this.sources.values()) if (held === control) return true;
      return false;
    }

    // A third argument can distinguish two fingers or a keyboard and pointer holding the same control.
    input(raw, pressed, source = raw) {
      const k = aliases[raw] || raw;
      if (!controls.has(k)) return false;
      const s = this.state;
      if (!pressed) {
        if (!this.sources.has(source)) return false;
        this.sources.delete(source);
        if (s.paused || this.pending || this.active(k)) return false;
        if (s.phase === 'turn' && (k === 'left' || k === 'right') && !this.active('left') && !this.active('right')) return this.settleTurn(false);
        if (s.phase === 'catch' && (k === 'up' || k === 'down') && !this.active('up') && !this.active('down')) return this.catchLamp(false);
        return true;
      }
      if (s.paused || this.pending || this.sources.has(source)) return false;
      this.sources.set(source, k);
      if (k === 'action') return this.confirm();
      return true;
    }

    // Drag deltas are fractions of the stage WIDTH and HEIGHT from the previous pointer event.
    // Screen y increases downward. Calling endDrag signals a deliberate release; releaseAll only cancels inputs.
    drag(dx, dy) {
      const s = this.state;
      if (s.paused || this.pending || !Number.isFinite(dx) || !Number.isFinite(dy)) return false;
      if (s.phase === 'turn' && dx !== 0) {
        this.dragged = true; this.moveTurn(dx * 2.55); return true;
      }
      if (s.phase === 'catch' && dy !== 0) {
        this.dragged = true; this.moveWrist(-dy * 2.55); return true;
      }
      if (s.phase === 'ferry' && dy !== 0 && this.recovery === 0) {
        this.dragged = true; this.movePole(-dy * 2.8); return true;
      }
      return false;
    }

    endDrag() {
      if (!this.dragged) return false;
      this.dragged = false;
      if (this.state.paused || this.pending) return false;
      if (this.state.phase === 'turn') return this.settleTurn(false);
      if (this.state.phase === 'catch') return this.catchLamp(false);
      return true;
    }

    confirm() {
      const s = this.state;
      if (s.paused || this.pending) return false;
      if (s.phase === 'turn') return this.settleTurn(true);
      if (s.phase === 'catch') return this.catchLamp(true);
      if (s.phase === 'ferry') {
        this.tip(s.strokeState === 'lift' ? '先提起篙头，举到肩上再往下送。' : '握着这根篙，往水里送一程。');
      }
      return false;
    }

    tip(message, seconds = 1.45) { this.state.hint = message; this.tipTime = seconds; }

    refreshHint() {
      const s = this.state;
      if (this.tipTime > 0) return;
      switch (s.phase) {
        case 'intro': s.hint = '先听他们说完这一句。'; break;
        case 'turn': s.hint = s.turnReady ? '两只手露出来了。松杆，让这道亮缝定住。' : '往右轻捻主杆，让叠住的两只手分开。'; break;
        case 'catch': s.hint = s.caught ? '灯到了掌心，握稳这一口气。' : s.inReach ? '掌心已托到灯柄。松开手杆，或收腕接灯。' : s.wrist > s.lampY ? '腕子高过了灯柄，往下寻一点。' : '抬前腕到灯柄下面，等它落入掌心。'; break;
        case 'ferry':
          if (s.strokes === 2) s.hint = '船头已经搁岸。';
          else if (s.strokeState === 'recover') s.hint = '浪把篙顶开了。船还在原处，把篙重新举起。';
          else if (s.strokeState === 'lift') s.hint = s.strokes ? '还差一篙。把篙头再提过肩，留神第二阵浪。' : '把篙头提过肩，再向下压水。';
          else if (s.wavePhase === 'crest') s.hint = '浪头正高，先稳住杆。浪落再压篙。';
          else if (s.wavePhase === 'warning') s.hint = '浪正要起。举稳杆，等水面平下去。';
          else s.hint = '篙已举足。往下送到底，让船走完这一程。';
          break;
        case 'end': s.hint = '蓝线缠着铜钱，钱缘留着三道锉口。'; break;
      }
    }

    moveTurn(amount) {
      const s = this.state;
      s.turn = clamp(s.turn + amount, 0.035, 0.88);
      const fraction = clamp((s.turn - 0.19) / 0.45);
      s.split = fraction * fraction * (3 - 2 * fraction);
      s.turnReady = s.turn >= (s.assist ? 0.50 : 0.58);
      this.refreshHint();
    }

    settleTurn(explicit) {
      const s = this.state;
      if (!s.turnReady) {
        if (explicit) this.tip('两道袖口还叠在一起，再捻开一些。');
        return false;
      }
      s.split = 1; s.score = 25; s.cue = '分影'; s.lineSpeaker = '小满'; s.line = '红的是袖，蓝的是线……原来有两只手。';
      this.tip('两腕之间透出一线灯光。');
      this.emit('reveal'); this.defer('catch', 0.70); this.releaseAll();
      return true;
    }

    updateLamp() {
      const s = this.state;
      if (s.phase !== 'catch' || s.caught) return;
      s.lampY = s.assist ? 0.62 : 0.65 + Math.sin(s.phaseTime * 1.85) * 0.065;
      s.inReach = Math.abs(s.wrist - s.lampY) <= (s.assist ? 0.15 : 0.105);
    }

    moveWrist(amount) {
      const s = this.state;
      const previous = s.wrist;
      s.wrist = clamp(s.wrist + amount, 0.08, 0.94);
      this.wristTravel += Math.abs(s.wrist - previous);
      this.updateLamp(); this.refreshHint();
    }

    catchLamp(explicit) {
      const s = this.state;
      if (!s.inReach || this.wristTravel < 0.18) {
        if (explicit) this.tip(s.wrist < s.lampY ? '还差一掌。先把手送到灯柄，再收腕。' : '手腕过高了。回落一点，灯不会掉进水里。');
        return false;
      }
      s.caught = true; s.score = 50; s.cue = '灯已接稳'; s.lineSpeaker = '渡娘'; s.line = '接着了。';
      this.tip('灯到了掌心，握稳这一口气。'); this.emit('lamp'); this.defer('ferry', 0.85); this.releaseAll();
      return true;
    }

    updateWave() {
      const s = this.state;
      if (s.phase !== 'ferry' || s.strokes !== 1) { s.wave = 0; s.wavePhase = 'calm'; return; }
      if (s.assist && this.assistTide) { s.wave = 0.08; s.wavePhase = 'calm'; return; }
      const t = this.waveClock % 6.6;
      if (t < 1.05) { s.wavePhase = 'warning'; s.wave = 0.18 + 0.32 * t / 1.05; }
      else if (t < 2.55) { s.wavePhase = 'crest'; s.wave = 0.55 + 0.45 * Math.sin(Math.PI * (t - 1.05) / 1.50); }
      else { s.wavePhase = 'calm'; s.wave = 0.07 + 0.16 * Math.max(0, 1 - (t - 2.55) / 0.75); }
    }

    movePole(amount) {
      const s = this.state;
      if (this.recovery > 0 || this.pending || !amount) return;
      s.pole = clamp(s.pole + amount);
      if (s.strokeState === 'lift' && s.pole >= POLE_HIGH) {
        s.strokeState = 'ready'; this.peakPole = s.pole;
        if (s.strokes === 1 && s.assist) { this.assistTide = true; this.updateWave(); }
        this.emit('ready');
      }
      if (s.strokeState === 'ready' || s.strokeState === 'push') {
        this.peakPole = Math.max(this.peakPole, s.pole);
        if (amount < 0) {
          s.strokeState = 'push';
          if (s.pole <= WATERLINE && s.wavePhase === 'crest') { this.splash(); return; }
          if (s.pole <= POLE_LOW) { this.landStroke(); return; }
        }
      }
      this.refreshHint();
    }

    splash() {
      const s = this.state;
      s.strokeState = 'recover'; s.retries++; s.cue = '浪顶开了篙';
      this.recovery = 0.5; this.poleRate = 0; this.peakPole = 0;
      this.tip('浪把篙顶开了。已走的这一程还在，等浪退再提篙。', 1.8);
      this.emit('splash');
    }

    landStroke() {
      const s = this.state;
      s.strokes++; s.score = 50 + 25 * s.strokes; s.strokeState = 'lift';
      this.peakPole = 0; this.tipTime = 0; this.emit('stroke');
      if (s.strokes === 1) {
        this.waveClock = 0; this.updateWave(); s.cue = '第二篙'; s.lineSpeaker = '童子'; s.line = '船家，前头起浪了！';
      } else {
        s.cue = '到岸'; s.lineSpeaker = '渡娘'; s.line = '到岸了，把灯照过来。';
        this.emit('shore'); this.defer('end', 1.05); this.releaseAll();
      }
      this.refreshHint();
    }

    tick(dt) {
      const s = this.state;
      if (s.paused || !Number.isFinite(dt) || dt <= 0) return s;
      const duration = Math.min(0.25, dt), slices = Math.ceil(duration * 90);
      for (let i = 0; i < slices; i++) this.step(duration / slices);
      return s;
    }

    step(dt) {
      const s = this.state;
      s.time += dt; s.phaseTime += dt;
      this.tipTime = Math.max(0, this.tipTime - dt);
      if (this.pending) {
        if (s.phase === 'ferry') s.boat = blend(s.boat, 1, 5, dt);
        this.pending.seconds -= dt;
        if (this.pending.seconds <= 0) this.enter(this.pending.phase);
        return;
      }
      if (s.phase === 'intro') {
        if (s.phaseTime >= INTRO_END) this.enter('turn');
        else if (s.phaseTime >= INTRO_CHANGE) { s.lineSpeaker = '渡娘'; s.line = '灯坐船头，不收它的钱。你呢？'; }
        return;
      }
      if (s.phase === 'title' || s.phase === 'end') return;
      const horizontal = Number(this.active('right')) - Number(this.active('left'));
      const vertical = Number(this.active('up')) - Number(this.active('down'));
      if (s.phase === 'turn') {
        this.turnRate = blend(this.turnRate, horizontal * 0.62, 15, dt);
        this.moveTurn(this.turnRate * dt);
      } else if (s.phase === 'catch') {
        this.wristRate = blend(this.wristRate, vertical * (s.assist ? 0.48 : 0.63), 15, dt);
        this.moveWrist(this.wristRate * dt);
      } else if (s.phase === 'ferry') {
        if (s.strokes === 1) this.waveClock += dt;
        this.updateWave();
        if (this.recovery > 0) {
          this.recovery = Math.max(0, this.recovery - dt);
          s.pole = blend(s.pole, 0.27, 9, dt);
          if (!this.recovery) { s.strokeState = 'lift'; s.cue = '第二篙'; }
        } else {
          this.poleRate = blend(this.poleRate, vertical * 0.90, 17, dt);
          if (Math.abs(this.poleRate) > 0.0001) this.movePole(this.poleRate * dt);
        }
        const press = s.strokeState === 'push' ? clamp((this.peakPole - s.pole) / (this.peakPole - POLE_LOW)) : 0;
        s.boat = blend(s.boat, (s.strokes + 0.86 * press) / 2, 5.5, dt);
      }
      this.refreshHint();
    }
  }

  global.ShadowPlay = ShadowPlay;
})(globalThis);
