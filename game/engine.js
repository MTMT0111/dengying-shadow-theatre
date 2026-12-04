(function (global) {
  'use strict';

  const MARK = 0.55;
  const HOLD_SECONDS = 0.4;
  const TOLERANCE = 12;
  const ARM_LIMIT = 105;
  const POSES = {
    pose:   { name: '起伞', front: 70, back: 42 },
    offer:  { name: '递伞', front: 88, back: 52 },
    encore: { name: '共伞', front: 48, back: 80 }
  };
  const CONTROLS = new Set(['KeyA', 'KeyD', 'KeyU', 'KeyJ', 'KeyI', 'KeyK', 'Shift']);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const score100 = value => Math.round(clamp(value, 0, 100));
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const mix = (a, b, progress) => a + (b - a) * progress;

  // Sample by distance travelled so a long pause or a low refresh rate carries no penalty.
  function resample(points, count = 32) {
    const lengths = [0];
    for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + distance(points[i], points[i - 1]));
    const length = lengths[lengths.length - 1];
    if (!length) return Array.from({ length: count }, () => points[0].slice());
    let end = 1;
    return Array.from({ length: count }, (_, i) => {
      const arc = length * i / (count - 1);
      while (end < lengths.length - 1 && lengths[end] < arc) end++;
      const t = (arc - lengths[end - 1]) / (lengths[end] - lengths[end - 1] || 1);
      return [mix(points[end - 1][0], points[end][0], t), mix(points[end - 1][1], points[end][1], t)];
    });
  }

  // Two-joint DTW, with bounded time warp and average angular error along the best path.
  function compareCurves(actual, reference) {
    const n = actual.length, m = reference.length;
    const cost = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
    const steps = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    cost[0][0] = 0;
    for (let i = 1; i <= n; i++) {
      for (let j = Math.max(1, i - 8); j <= Math.min(m, i + 8); j++) {
        let pi = i - 1, pj = j - 1;
        if (cost[i - 1][j] < cost[pi][pj]) { pi = i - 1; pj = j; }
        if (cost[i][j - 1] < cost[pi][pj]) { pi = i; pj = j - 1; }
        cost[i][j] = cost[pi][pj] + distance(actual[i - 1], reference[j - 1]) / Math.SQRT2;
        steps[i][j] = steps[pi][pj] + 1;
      }
    }
    return cost[n][m] / steps[n][m];
  }

  class LanternGame {
    constructor() {
      this.state = {};
      this.keys = new Set();
      this.reset();
    }

    reset() {
      this.releaseAll();
      Object.assign(this.state, {
        phase: 'backstage', phaseTime: 0, elapsed: 0, x: 0.30, speed: 0,
        front: 16, back: 10, depth: 0, oil: 100, holdProgress: 0,
        targetX: MARK, targetFront: 70, targetBack: 42, tolerance: TOLERANCE,
        windPhase: 'clear', windTime: 0, windStrength: 0, attempts: 0,
        cue: '灯未启', hint: '点亮油灯，开演《长亭递伞》。', score: 0,
        reviews: [], review: null, ending: null
      });
      this.frontRate = this.backRate = this.oilLock = this.exposure = 0;
      this.path = [];
      this.steadyMotion = this.holdTime = 0;
      return this.state;
    }

    start() {
      if (this.state.phase !== 'backstage') return false;
      this.releaseAll();
      this.enter('approach');
      this.state.cue = '入幕';
      this.state.hint = '按住 D 向右走，走到接伞人身前的站位。';
      return true;
    }

    input(code, down) {
      if (code === 'ShiftLeft' || code === 'ShiftRight') code = 'Shift';
      if (!CONTROLS.has(code)) return;
      if (down) this.keys.add(code);
      else this.keys.delete(code);
    }

    releaseAll() { this.keys.clear(); }

    choose(ending) {
      if (this.state.phase !== 'choice' || !['farewell', 'together'].includes(ending)) return false;
      this.releaseAll();
      if (ending === 'together') this.enter('encore');
      else this.finish(ending);
      return true;
    }

    enter(phase) {
      const s = this.state;
      s.phase = phase;
      s.phaseTime = s.holdProgress = this.holdTime = this.steadyMotion = 0;
      s.speed = this.frontRate = this.backRate = 0;
      const pose = POSES[phase];
      if (pose) {
        s.targetFront = pose.front;
        s.targetBack = pose.back;
        this.path = [[s.front, s.back]];
        this.movedIntoPose = false;
        s.cue = pose.name;
        this.poseHint();
      }
      if (phase === 'wind') this.setWind('warning', 2.5);
      if (phase === 'choice') {
        s.cue = '伞已递到';
        s.hint = '这一折的末句，留给执杆人来写。';
      }
    }

    finish(ending) {
      this.enter('ending');
      this.state.ending = ending;
      this.state.cue = ending === 'together' ? '同舟' : '作别';
      this.state.hint = ending === 'together' ? '伞朝两人之间一偏，书生也走进了雨里。' : '她接过伞，独自走过长亭。掌心里还留着他的温度。';
    }

    tick(dt) {
      if (!Number.isFinite(dt) || dt <= 0 || this.state.phase === 'backstage') return;
      const duration = Math.min(dt, 0.2);
      const slices = Math.ceil(duration * 90);
      for (let i = 0; i < slices; i++) this.step(duration / slices);
    }

    step(dt) {
      const s = this.state;
      s.elapsed += dt;
      s.phaseTime += dt;
      if (s.phase === 'ending' || s.phase === 'choice') return;
      if (s.phase === 'approach') {
        const intent = Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA'));
        s.speed = mix(s.speed, intent * 0.13, 1 - Math.exp(-12 * dt));
        s.x = clamp(s.x + s.speed * dt, 0.18, MARK);
        if (s.x >= MARK - 0.004) { s.x = MARK; this.enter('pose'); }
        return;
      }
      if (s.phase === 'wind') { this.stepWind(dt); return; }
      if (POSES[s.phase]) this.stepPose(dt);
    }

    stepPose(dt) {
      const s = this.state;
      this.moveDepth(dt, false);
      const frontIntent = Number(this.keys.has('KeyU')) - Number(this.keys.has('KeyJ'));
      const backIntent = Number(this.keys.has('KeyI')) - Number(this.keys.has('KeyK'));
      const damping = 1 - Math.exp(-14 * dt);
      this.frontRate = mix(this.frontRate, frontIntent * 64, damping);
      this.backRate = mix(this.backRate, backIntent * 64, damping);
      s.front = clamp(s.front + this.frontRate * dt, 0, ARM_LIMIT);
      s.back = clamp(s.back + this.backRate * dt, 0, ARM_LIMIT);
      if (distance([s.front, s.back], this.path[0]) >= 4) this.movedIntoPose = true;
      this.record();
      const inPose = Math.abs(s.front - s.targetFront) <= TOLERANCE && Math.abs(s.back - s.targetBack) <= TOLERANCE;
      const released = !['KeyU', 'KeyJ', 'KeyI', 'KeyK'].some(key => this.keys.has(key));
      if (inPose && released && this.movedIntoPose && s.depth < 0.15 && Math.max(Math.abs(this.frontRate), Math.abs(this.backRate)) < 10) {
        this.holdTime += dt;
        this.steadyMotion += dt * (Math.abs(this.frontRate) + Math.abs(this.backRate)) * 0.5;
      } else {
        this.holdTime = this.steadyMotion = 0;
      }
      s.holdProgress = clamp(this.holdTime / HOLD_SECONDS, 0, 1);
      this.poseHint();
      if (this.holdTime >= HOLD_SECONDS) {
        this.record(true);
        this.evaluate();
        if (s.phase === 'pose') this.enter('wind');
        else if (s.phase === 'offer') this.enter('choice');
        else this.finish('together');
      }
    }

    record(force = false) {
      const { front, back } = this.state;
      const point = [front, back];
      const gap = distance(this.path[this.path.length - 1], point);
      if (gap < (force ? 0.0001 : 1.75)) return;
      this.path.push(point);
      if (this.path.length >= 512) this.path = this.path.filter((_, i) => i % 2 === 0 || i === 511);
    }

    poseHint() {
      const s = this.state;
      if (s.depth >= 0.15) { s.hint = '先贴回幕前，等伞影清楚再递。'; return; }
      const frontGap = s.targetFront - s.front, backGap = s.targetBack - s.back;
      if (Math.abs(frontGap) > TOLERANCE) {
        s.hint = frontGap > 0 ? '用 U 抬前手，将伞柄送进前手的目标区。' : '前手偏高了，用 J 压低一点。';
      } else if (Math.abs(backGap) > TOLERANCE) {
        s.hint = backGap > 0 ? '用 I 抬后手，托住伞身。' : '用 K 放低后手，让伞柄向前倾。';
      } else if (!this.movedIntoPose) {
        s.hint = s.phase === 'offer' ? '按 U 将伞往前再送一点，然后松开。' : '轻动手杆，将这一式演出来。';
      } else {
        s.hint = this.holdTime > 0 ? '稳住这一口气。' : '两杆都已到位，松开双手杆，悬停一拍。';
      }
    }

    evaluate() {
      const s = this.state;
      const start = this.path[0], target = [s.targetFront, s.targetBack];
      const actual = resample(this.path);
      const demonstration = Array.from({ length: 41 }, (_, i) => {
        const t = i / 40;
        return [mix(start[0], target[0], t * (2 - t)), mix(start[1], target[1], t * t * (3 - 2 * t))];
      });
      const reference = resample(demonstration);
      const path = score100(100 - compareCurves(actual, reference) * 2.0);
      const accuracy = score100(100 - distance([s.front, s.back], target) * 1.7);
      const steady = score100(100 - this.steadyMotion * 4);
      const score = score100(accuracy * 0.42 + path * 0.43 + steady * 0.15);
      let feedback = '双手的收势落在伞心，停顿清楚。';
      if (path < 82) feedback = '途中有折返。下次让前手先引，后手慢慢跟上。';
      else if (accuracy < 93) {
        if (Math.abs(s.front - target[0]) >= Math.abs(s.back - target[1])) {
          feedback = s.front < target[0] ? '收势时前手略低，再送高一点会更贴谱。' : '收势时前手略高，伞柄可再压低一点。';
        } else feedback = s.back < target[1] ? '后手还可抬高一点，把伞托稳。' : '后手收得略高，再低一点更从容。';
      }
      s.review = { name: POSES[s.phase].name, score, accuracy, path, steady, feedback, trace: actual, reference };
      s.reviews.push(s.review);
      s.score = Math.round(s.reviews.reduce((sum, row) => sum + row.score, 0) / s.reviews.length);
    }

    moveDepth(dt, wantsDepth) {
      const s = this.state;
      this.oilLock = Math.max(0, this.oilLock - dt);
      const retreat = wantsDepth && this.oilLock <= 0 && s.oil > 0;
      s.oil = clamp(s.oil + (retreat ? -25 : 12) * dt, 0, 100);
      if (retreat && s.oil === 0) this.oilLock = 1.2;
      s.depth = mix(s.depth, retreat && s.oil > 0 ? 1 : 0, 1 - Math.exp(-10 * dt));
      if (s.depth < 0.001) s.depth = 0;
    }

    setWind(stage, seconds) {
      const s = this.state;
      s.windPhase = stage;
      s.windTime = seconds;
      this.exposure = 0;
      if (stage === 'warning') {
        s.windStrength = 0.15; s.cue = '风将至'; s.hint = '风从伞面卷来，按住 Shift 离幕，让影子躲进景后。';
      } else if (stage === 'gust') {
        s.windStrength = 1; s.cue = '穿堂风'; s.hint = '风还在。按住 Shift，把伞护在景后。';
      } else if (stage === 'retry') {
        s.windStrength = 0.1; s.cue = '伞被吹偏'; s.hint = '松开 Shift，回幕养灯。下一阵风来时，提前离幕。';
      } else {
        s.windStrength = 0; s.cue = '风过'; s.hint = '风歇了。松开 Shift，让伞影重新贴回纸幕。';
      }
    }

    stepWind(dt) {
      const s = this.state;
      const pressed = this.keys.has('Shift');
      this.moveDepth(dt, pressed && s.windPhase !== 'retry');
      s.windTime = Math.max(0, s.windTime - dt);
      if (s.windPhase === 'warning') {
        s.windStrength = mix(0.15, 0.48, 1 - s.windTime / 2.5);
        if (!s.windTime) this.setWind('gust', 1.15);
      } else if (s.windPhase === 'gust') {
        if (s.depth < 0.60) this.exposure += dt;
        if (this.exposure > 0.25) {
          s.attempts++;
          this.setWind('retry', 1.4);
        } else if (!s.windTime) this.setWind('clear', 0.12);
      } else if (s.windPhase === 'retry') {
        if (!s.windTime && !pressed && s.oil >= 45) this.setWind('warning', 2.5);
      } else if (!s.windTime && !pressed && s.depth < 0.14) {
        this.enter('offer');
      }
    }
  }

  global.LanternGame = LanternGame;
})(globalThis);
