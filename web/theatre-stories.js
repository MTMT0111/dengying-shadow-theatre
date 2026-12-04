import { Stage, actionKeys, vertical } from './theatre-base.js';
import { pt, oval, clamp, toward, book, line, curve, leaf, path } from './theatre-ink.js';
import { libretti, poems, stations } from './story-libretto.js';
import { drawDialogue, drawTask, cueAt, prop, goldenVeil, monk, pairedWings } from './story-paint.js';

const floorLines = { liangzhu: [710, 716, 696], wjiapo: [727, 720, 684], baishe: [729, 701, 730] };
const places = {
  liangzhu: [
    [381, 790],
    [348, 845],
    [372, 1030]
  ],
  wjiapo: [
    [414, 975],
    [403, 1060],
    [397, 930]
  ],
  baishe: [
    [390, 724],
    [379, 1060],
    [365, 1040]
  ]
};
const doors = [780, 1015, 1270];
const itemHeight = {
  book: 83,
  willow: 71,
  blossom: 34,
  flowers: 40,
  basket: 37,
  sleeve: 26,
  hearth: 20,
  stela: 76,
  reeds: 64,
  letter: 31,
  tracks: 12,
  needle: 20,
  silk: 38,
  door: 120,
  table: 49,
  mate: 177,
  monk: 156
};
const read = (line, flags) => (typeof line === 'function' ? line(flags) : line);
const characterCount = (s) => [...s].length;
const textLength = (card) => characterCount(card.quote || '') + characterCount(card.text);
const checkpointItems = { liangzhu: [[], ['诗卷']], wjiapo: [['旧家书'], ['旧家书']], baishe: [[], []] };
const checkpointVersion = 1;
const archiveLimit = 128;
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
const isLine = (value) => typeof value === 'string' && value.length <= 160;
function restoreCheckpoint(key, data) {
  if (!isRecord(data) || data.version !== checkpointVersion || data.key !== key) return null;
  const { act, flags, log, poetry, mistakes, barrierMisses, passed, inventory, actions } = data;
  if (act !== 1 && act !== 2) return null;
  const allowedFlags = new Map();
  for (const script of libretti[key].slice(0, act)) {
    for (const node of Object.values(script)) {
      for (const option of node.options ?? []) {
        for (const [name, value] of Object.entries(option.set ?? {})) {
          if (!allowedFlags.has(name)) allowedFlags.set(name, []);
          allowedFlags.get(name).push(value);
        }
      }
    }
  }
  if (!isRecord(flags) || Object.keys(flags).length !== allowedFlags.size) return null;
  for (const [name, values] of allowedFlags) if (!values.includes(flags[name])) return null;

  const expectedItems = checkpointItems[key][act - 1];
  if (!Array.isArray(inventory) || inventory.length !== expectedItems.length ||
      !expectedItems.every((item) => inventory.includes(item))) return null;
  if (!Array.isArray(poetry) || poetry.length > poems.length ||
      !poetry.every((index) => Number.isInteger(index) && Object.hasOwn(poems, index))) return null;
  if (![mistakes, barrierMisses, passed].every(isCount) || passed > doors.length) return null;
  if (!Array.isArray(actions) || actions.length > archiveLimit || !actions.every(isLine)) return null;
  if (!Array.isArray(log) || log.length > archiveLimit || !log.every((entry) =>
    isRecord(entry) && isLine(entry.who) && isLine(entry.text) &&
    (entry.quote === undefined || isLine(entry.quote)) && (entry.source === undefined || isLine(entry.source))))
    return null;

  return {
    act,
    flags: { ...flags },
    log: log.map(({ who, text, quote, source, vertical }) => ({ who, text, quote, source, vertical: vertical === true, options: [] })),
    poetry: [...poetry],
    mistakes,
    barrierMisses,
    passed,
    inventory: new Set(inventory),
    actions: [...actions]
  };
}
function passages(text, limit) {
  const sentences = text.match(/[^，。！？；、…]+[，。！？；、…]*|[，。！？；、…]+/gu) || [text];
  const result = [];
  let row = '';
  for (const part of sentences) {
    if (row && characterCount(row + part) > limit) {
      result.push(row);
      row = '';
    }
    row += part;
    while (characterCount(row) > limit) {
      result.push([...row].slice(0, limit).join(''));
      row = [...row].slice(limit).join('');
    }
  }
  if (row) result.push(row);
  return result.length ? result : [''];
}
function smallProp(c, kind, x, y, t) {
  switch (kind) {
    case 'flowers':
    case 'blossom':
      prop(c, 'blossom', x, y, t);
      break;
    case 'letter':
      path(
        c,
        [
          [x - 25, y - 15],
          [x + 19, y - 22],
          [x + 27, y + 1],
          [x - 17, y + 10]
        ],
        '#e4d2aa',
        '#6d503e',
        2
      );
      line(c, x - 16, y - 10, x + 18, y - 16, '#9b6450', 1.5);
      line(c, x - 14, y - 5, x + 12, y - 10, '#9b6450', 1.3);
      break;
    case 'tracks':
      for (let n = 0; n < 4; n++) {
        const a = x - 25 + n * 14,
          b = y + (n % 2) * 4;
        curve(c, [a - 4, b - 2], [a - 8, b + 9], [a + 7, b + 9], [a + 6, b - 2], '#67513c', 2.8);
      }
      line(c, x + 24, y - 2, x + 21, y - 62, '#77563e', 5);
      break;
    case 'needle':
    case 'silk':
      if (kind === 'needle') prop(c, 'sleeve', x, y, t);
      else {
        curve(c, [x - 31, y - 13], [x - 17, y - 49], [x + 5, y + 2], [x + 32, y - 29], '#666f67', 6);
        curve(c, [x - 31, y - 13], [x - 17, y - 49], [x + 5, y + 2], [x + 32, y - 29], '#f0e7cf', 4);
      }
      break;
    case 'reeds':
      for (let n = 0; n < 5; n++) {
        const a = x + n * 6 - 12;
        curve(c, [a, y], [a + 1, y - 28], [a + 18, y - 42], [a + 16, y - 59 + (n % 3) * 7], '#687b55', 2);
        leaf(c, a + 7, y - 32 + (n % 3) * 5, 0.6, n % 2 ? 1 : -1);
      }
      break;
    case 'table':
      prop(c, 'book', x, y, t);
      prop(c, 'hearth', x - 15, y - 65, t);
      break;
    case 'door':
      line(c, x - 21, y, x - 21, y - 103, '#674836', 5);
      line(c, x + 17, y, x + 17, y - 104, '#674836', 5);
      path(
        c,
        [
          [x - 25, y - 103],
          [x - 13, y - 114],
          [x + 13, y - 114],
          [x + 22, y - 103]
        ],
        '#a17b54',
        '#674836',
        2
      );
      break;
    case 'mate':
    case 'monk':
      break;
    default:
      prop(c, kind, x, y, t);
      break;
  }
}
export class Story extends Stage {
  start() {
    const checkpoint = restoreCheckpoint(this.id, this.api.resumeCheckpoint);
    if (checkpoint) Object.assign(this, checkpoint);
    this.api.act?.(this.act);
    this.begin(Boolean(checkpoint));
  }
  begin(resuming = false) {
    this.flags ??= {};
    this.log ??= [];
    this.poetry ??= [];
    this.mistakes ??= 0;
    this.barrierMisses ??= 0;
    this.passed ??= 0;
    this.inventory ??= new Set();
    this.actions ??= [];
    [this.playerX, this.mateX] = places[this.id][this.act];
    this.mateStride = 0;
    this.mateSpeed = 0;
    this.depth = 0;
    this.face = 1;
    this.stride = 0;
    this.walkSpeed = 0;
    this.goal = null;
    this.slowCamera = 0;
    this.boxes = [];
    this.beat = 0;
    this.wingTime = null;
    this.actualTravel = 0;
    this.gate = 0;
    this.cool = 0;
    this.toast = '';
    this.toastLife = 0;
    this.inputStyle ??= 'keyboard';
    this.goto('start');
    if (this.act > 0 && !resuming) this.saveCheckpoint();
  }
  saveCheckpoint() {
    this.api.saveCheckpoint?.({
      version: checkpointVersion,
      key: this.id,
      act: this.act,
      flags: { ...this.flags },
      log: this.log.slice(-archiveLimit).map(({ who, text, quote, source, vertical }) => ({ who, text, quote, source, vertical })),
      poetry: [...this.poetry],
      mistakes: this.mistakes,
      barrierMisses: this.barrierMisses,
      passed: this.passed,
      inventory: [...this.inventory],
      actions: [...this.actions]
    });
  }
  get scene() {
    return libretti[this.id][this.act];
  }
  get node() {
    return this.scene[this.nodeId];
  }
  get lane() {
    return floorLines[this.id][this.act];
  }
  get gateOpen() {
    return 0.5 + 0.5 * Math.cos(this.time * 2.6 - this.gate * 0.91);
  }
  get barrier() {
    return this.node?.kind === 'barrier';
  }
  goto(id) {
    this.logOffset = 0;
    this.goal = null;
    this.boxes = [];
    this.suspended = false;
    this.questDone = false;
    if (id === '@end') {
      this.mode = 'curtain';
      this.actEnd('', this.id === 'liangzhu' && this.act === 2 ? 1.65 : 0.8);
      return;
    }
    this.nodeId = id;
    if (!this.node) throw new Error('缺少戏节 ' + id);
    this.phaseTo(this.beat++, id, '');
    this.choice = 0;
    this.picked = -1;
    this.verseState = this.node.kind === 'verse' ? 'ask' : '';
    this.quest = stations[this.id][this.act][id] ?? null;
    if (this.barrier) {
      this.gate = 0;
      this.activateGate();
      return;
    }
    if (this.quest) {
      this.mode = 'explore';
      this.anchor = { ...this.quest, approachSide: this.playerX <= this.quest.x ? -1 : 1 };
      if (this.quest.prop === 'monk') this.monkX = this.quest.x;
      this.note(this.quest.objective);
      this.focusTarget();
      return;
    }
    if (!this.anchor) this.anchor = { prop: 'mate', x: this.mateX, objective: '与同伴交谈', verb: '交谈' };
    this.open();
  }
  activateGate() {
    this.mode = 'explore';
    this.anchor = {
      prop: 'light',
      x: doors[this.gate],
      objective: ['候第一道钵光收起，跨过去', '穿过第二道钵光', '穿过最后一道钵光，接应素贞'][this.gate],
      verb: '穿过钵光'
    };
    this.note(this.anchor.objective);
    this.focusTarget();
  }
  note(text) {
    this.word = text;
    this.api.hint?.(text);
  }
  focusTarget() {
    this.focus = pt(this.anchor.x, this.lane - (itemHeight[this.anchor.prop] ?? 81));
  }
  get markX() {
    if (this.anchor.prop === 'mate' || this.anchor.prop === 'monk')
      return this.anchor.x + (this.anchor.approachSide || -1) * 140;
    return this.anchor.x;
  }
  get inReach() {
    return Math.abs(this.playerX - this.markX) < 84;
  }
  get canAct() {
    if (!this.inReach || this.mode !== 'explore') return false;
    if (this.anchor.prop === 'mate' && Math.abs(this.mateX - this.anchor.x) > 47) return false;
    if (this.anchor.escort && this.anchor.prop !== 'mate' && Math.abs(this.playerX - this.mateX) > 202)
      return false;
    return true;
  }
  notice(msg) {
    this.toast = msg;
    this.toastLife = 1.8;
  }
  interact() {
    if (!this.canAct) {
      if (this.inReach) this.notice('等同伴走到身边');
      return;
    }
    this.walkSpeed = 0;
    this.goal = null;
    this.flashHand = 0.9;
    if (this.barrier) {
      if (this.cool > 0) return;
      if (this.gateOpen < 0.46) {
        this.barrierMisses++;
        this.cool = 0.25;
        this.notice('钵光尚亮，等金线收短');
        this.sound('wood');
        return;
      }
      this.passed++;
      this.actions.push('穿过钵光');
      this.sound('water');
      this.playerX = Math.max(this.playerX, this.anchor.x + 24);
      if (++this.gate === doors.length) this.goto(this.node.to);
      else this.activateGate();
      return;
    }
    if (!this.questDone && this.quest) {
      if (this.quest.give && !this.inventory.has(this.quest.give))
        throw new Error('缺少戏中物件 ' + this.quest.give);
      if (this.quest.give) this.inventory.delete(this.quest.give);
      if (this.quest.take) this.inventory.add(this.quest.take);
      this.actions.push(this.quest.verb);
      this.questDone = true;
      this.sound(this.quest.take ? 'light' : 'wood');
    }
    if (this.suspended) {
      this.mode = 'dialogue';
      this.suspended = false;
      this.logOffset = 0;
      return;
    }
    this.open();
  }
  script() {
    const n = this.node;
    if (n.kind === 'verse') {
      const v = poems[n.index];
      if (this.verseState === 'paired')
        return {
          who: '祝英台',
          source: v.source,
          quote: v.first + '，' + v.last + '。',
          text: v.reply,
          options: ['下一句']
        };
      return {
        who: '祝英台',
        source: v.source,
        quote: v.first + '，',
        text: this.verseState === 'retry' ? v.hint : '梁兄，请续下句。',
        options: v.options
      };
    }
    return {
      who: n.who,
      text: read(n.text, this.flags),
      vertical: ['identify', 'own', 'clear', 'sky', 'after'].includes(this.nodeId),
      options: n.options?.map((o) => o.label) || ['继续']
    };
  }
  open() {
    this.mode = 'dialogue';
    this.boxes = [];
    this.logOffset = 0;
    this.page = 0;
    this.choice = 0;
    this.flashHand = 0.78;
    const src = this.script();
    this.lines = passages(src.text, src.vertical ? 14 : 26);
    this.source = src;
    this.resetInk();
    if (this.node.effect === 'butterflies' && this.wingTime === null) this.wingTime = this.time;
  }
  resetInk() {
    this.ink = 0;
    this.note(this.card().text);
  }
  card() {
    if (this.logOffset) return this.log[this.log.length - this.logOffset];
    const final = this.page === this.lines.length - 1;
    return {
      who: this.source.who,
      quote: this.page === 0 ? this.source.quote : '',
      source: this.page === 0 ? this.source.source : '',
      vertical: this.source.vertical,
      text: this.lines[this.page],
      options: final ? this.source.options : ['继续']
    };
  }
  archive() {
    const entry = this.card();
    this.log.push({ ...entry, options: [] });
  }
  ready() {
    return this.ink >= textLength(this.card());
  }
  next(index) {
    if (this.mode !== 'dialogue') return;
    if (this.logOffset) {
      this.logOffset = 0;
      return;
    }
    if (!this.ready()) {
      this.ink = textLength(this.card());
      return;
    }
    if (this.page < this.lines.length - 1) {
      this.archive();
      this.page++;
      this.resetInk();
      return;
    }
    const n = this.node;
    if (n.kind === 'verse') {
      const v = poems[n.index];
      if (this.verseState === 'paired') {
        this.archive();
        this.goto(n.to);
        return;
      }
      if (!Number.isInteger(index) || index < 0 || index >= v.options.length) return;
      this.archive();
      if (v.options[index] !== v.last) {
        this.mistakes++;
        this.verseState = 'retry';
        this.sound('wood');
      } else {
        this.verseState = 'paired';
        this.poetry.push(n.index);
        this.sound('qin' + (n.index % 4));
      }
      this.open();
      return;
    }
    if (n.kind === 'walk') {
      this.archive();
      this.goto(n.to);
      return;
    }
    const selected = n.options[index];
    if (!selected) return;
    this.archive();
    if (selected.set) Object.assign(this.flags, selected.set);
    this.sound('wood');
    this.goto(selected.to);
  }
  previous() {
    if (this.log.length) this.logOffset = Math.min(this.log.length, this.logOffset + 1);
  }
  leave() {
    this.logOffset = 0;
    this.mode = 'explore';
    this.suspended = true;
    this.goal = null;
    this.boxes = [];
    if (!this.quest) this.anchor = { ...this.anchor, x: this.anchor.prop === 'mate' ? this.mateX : this.anchor.x };
    this.note('回到' + (this.anchor.prop === 'mate' ? '同伴' : '刚才的位置') + '，继续交谈');
    this.focusTarget();
  }
  mobilePanel() {
    if (this.mode !== 'dialogue' || this.transition || this.done) return null;
    const { who, text, quote, source, options } = this.card();
    const buttons = this.logOffset
      ? [{ id: 'resume', label: '回到当前' }]
      : options.length > 1
        ? options.map((label, index) => ({ id: 'option:' + index, label }))
        : [{ id: 'next', label: options[0] ?? '继续' }];
    if (this.log.length > this.logOffset) buttons.push({ id: 'previous', label: '上句' });
    if (!this.logOffset) buttons.push({ id: 'leave', label: '暂离' });
    return { kind: 'dialogue', speaker: who, text, quote, source, buttons };
  }
  mobileAction(id) {
    if (!this.mobilePanel()?.buttons.some((button) => button.id === id)) return;
    this.inputStyle = 'pointer';
    if (id === 'previous') this.previous();
    else if (id === 'resume') this.logOffset = 0;
    else if (id === 'leave') this.leave();
    else {
      this.ink = textLength(this.card());
      this.next(id === 'next' ? 0 : Number(id.slice('option:'.length)));
    }
  }
  edge(code) {
    this.inputStyle = 'keyboard';
    if (this.mode === 'explore') {
      if (actionKeys.includes(code)) this.interact();
      return;
    }
    if (this.mode !== 'dialogue') return;
    if (code === 'KeyK') {
      this.previous();
      return;
    }
    if (code === 'KeyL') {
      if (this.logOffset) this.logOffset = 0;
      else this.leave();
      return;
    }
    const count = this.card().options?.length || 0;
    if (this.logOffset) {
      if (actionKeys.includes(code)) this.logOffset = 0;
      return;
    }
    if (count > 1 && this.ready()) {
      if (['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(code)) {
        this.choice = (this.choice + count - 1) % count;
        return;
      }
      if (['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(code)) {
        this.choice = (this.choice + 1) % count;
        return;
      }
    }
    if (actionKeys.includes(code)) {
      this.next(this.choice);
      return;
    }
    const d = /^(?:Digit|Numpad)([1-3])$/.exec(code);
    if (d && this.ready() && this.card().options[Number(d[1]) - 1]) this.next(Number(d[1]) - 1);
  }
  down(x, y) {
    this.inputStyle = 'pointer';
    if (this.mode === 'dialogue') {
      const b = this.boxes.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (b?.id === 'previous') {
        this.previous();
        return;
      }
      if (b?.id === 'leave') {
        this.leave();
        return;
      }
      if (b?.id === 'resume') {
        this.logOffset = 0;
        return;
      }
      if (b?.id === 'option' || b?.id === 'next') {
        this.next(b.index ?? this.choice);
        return;
      }
      const r = this.bounds;
      if (
        r &&
        x >= r.x &&
        x <= r.x + r.w &&
        y >= r.y &&
        y <= r.y + r.h &&
        (!this.ready() || this.card().options.length <= 1)
      )
        this.next(0);
      return;
    }
    if (this.mode !== 'explore') return;
    const w = x + this.slowCamera,
      fy = this.focus.y,
      tx = this.anchor.x;
    const labelY = fy - (['mate', 'monk'].includes(this.anchor.prop) ? 156 : 55);
    if (Math.abs(w - tx) < 96 && ((y > fy - 78 && y < this.lane + 36) || Math.abs(y - labelY) < 27)) {
      if (this.inReach) this.interact();
      else this.go(this.markX + (this.markX < this.playerX ? 20 : -20));
      return;
    }
    if (y > this.lane - 170 && y < this.lane + 130) {
      this.go(w);
      this.depth = clamp(y - this.lane, -13, 13);
    }
  }
  cancelAction() {
    this.goal = null;
  }
  tick(dt, held) {
    this.flashHand = Math.max(0, (this.flashHand || 0) - dt);
    this.cool = Math.max(0, this.cool - dt);
    this.toastLife = Math.max(0, this.toastLife - dt);
    if (this.mode === 'explore') {
      const old = this.playerX;
      this.walk(dt, held, 268);
      if (this.barrier && this.playerX > this.anchor.x - 10) {
        this.playerX = this.anchor.x - 10;
        this.walkSpeed = (this.playerX - old) / dt;
      }
      this.actualTravel += Math.abs(this.playerX - old);
      this.depth = clamp(this.depth + vertical(held) * dt * 70, -13, 13);
    } else if (this.mode === 'dialogue') {
      this.walkSpeed = 0;
      if (!this.logOffset) this.ink = Math.min(textLength(this.card()), this.ink + dt * 48);
    }
    const oldMate = this.mateX;
    if (this.id === 'baishe' && this.act === 1 && this.nodeId !== 'start')
      this.monkX = toward(this.monkX, 1560, 195 * dt);
    if (this.mode === 'explore' && this.anchor.prop === 'mate')
      this.mateX = toward(this.mateX, this.anchor.x, 254 * dt);
    else if (this.mode === 'explore' && this.anchor.escort)
      this.mateX = toward(this.mateX, this.playerX + 94, 266 * dt);
    else if (this.mode === 'dialogue' && this.wingTime === null && this.anchor.prop === 'mate')
      this.mateX = toward(this.mateX, this.playerX + (this.mateX < this.playerX ? -126 : 126), 140 * dt);
    this.mateSpeed = (this.mateX - oldMate) / dt;
    this.mateStride += Math.abs(this.mateX - oldMate) * 0.027;
    if (this.mode === 'dialogue') this.face = this.mateX < this.playerX ? -1 : 1;
  }
  drawActor(c, who, foot, y, h, reach = 0, alpha = 1) {
    const player = who === 'hero',
      x = this.screen(foot),
      f = player ? this.face : this.playerX < foot ? -1 : 1;
    const speed = player ? this.walkSpeed : this.mateSpeed,
      stride = player ? this.stride : this.mateStride;
    const dip = this.node.effect === 'bow' && !player ? Math.sin(Math.min(1, this.age / 1.6) * Math.PI) * 7 : 0;
    const pulse = Math.sin(this.time * 1.6 + (player ? 0.8 : 0)) * 2,
      step = Math.sin(stride) * Math.min(1, Math.abs(speed) / 165);
    const lean = clamp((player ? speed : 0) * 0.007, -2.1, 2.1) + dip;
    oval(c, x, y + 1, 30, 3.5, '#41362b29');
    return this.api.puppet?.(c, this.id, who, x, y, h, {
      facing: f,
      front: pt(x + f * (70 + reach + 12 * step), y - h * 0.51 + pulse - (15 * reach) / 41 + step * 5),
      rear: pt(x - f * 16, y - h * 0.5 + dip),
      speed,
      stride,
      lean,
      alpha,
      time: this.time
    });
  }

  paint(c) {
    const n = this.node,
      t = this.time,
      feet = this.lane,
      px = this.playerX,
      mx = this.mateX,
      screenX = this.screen(px),
      screenMate = this.screen(mx);
    const sea = this.id === 'baishe',
      away = this.wingTime === null ? 0 : clamp((t - this.wingTime) / 1.45, 0, 1);
    const monkWorld = this.monkX ?? [1160, 1480, 640][this.act];
    if (sea)
      monk(
        c,
        this.screen(monkWorld),
        feet - 16,
        this.act === 1 ? 293 : 272,
        t,
        this.barrier || n.effect === 'threat' ? 0.88 : 0.28
      );
    if (this.barrier) {
      for (let k = this.gate; k < doors.length; k++)
        goldenVeil(c, this.screen(doors[k]), feet - 1, t, k === this.gate ? this.gateOpen : 0.1, k % 2 ? 1 : -1);
    }
    const a = this.anchor;
    if (a && a.prop !== 'light') smallProp(c, a.prop, this.screen(a.x), feet + 1, t);
    const heroH = sea ? 319 : 330,
      mateH = sea ? 330 : 319,
      reach = (this.flashHand || 0) * 27 + (n.effect === 'hands' ? 20 : 0);
    const h = () => this.drawActor(c, 'hero', px, feet + this.depth, heroH, reach, 1 - away);
    const m = () => this.drawActor(c, 'partner', mx, feet - 3, mateH, reach, 1 - away);
    if (away < 1) {
      if (this.depth >= -3) {
        m();
        h();
      } else {
        h();
        m();
      }
    }
    if (away > 0) {
      c.save();
      c.globalAlpha = away;
      const et = t - this.wingTime;
      pairedWings(
        c,
        (screenX + screenMate) / 2 + 62 * Math.sin(et * 0.5),
        feet - 143 - 112 * away - 23 * Math.sin(et * 0.65),
        t,
        away
      );
      c.restore();
    }
    if (n.kind === 'verse' && this.mode === 'dialogue')
      book(c, screenMate + (mx > px ? -70 : 70), feet - 159, 0.62);
    if (n.effect === 'bow' && this.id === 'wjiapo') smallProp(c, 'sleeve', screenMate - 58, feet - 145, t);
    if (this.transition || this.done) {
      this.boxes = [];
      return;
    }
    if (this.mode === 'explore') {
      this.boxes = [];
      drawTask(c, this.id, this.task);
      const y = this.focus.y - (a.prop === 'mate' || a.prop === 'monk' ? 156 : 55);
      cueAt(c, this.screen(a.x), y, this.suspended ? '续谈' : a.verb, this.canAct, t, this.inputStyle);
      return;
    }
    if (this.api.isPortraitUI?.()) {
      this.boxes = [];
      this.bounds = null;
      return;
    }
    const ca = this.card(),
      faces = [
        { x: screenX, y: feet - heroH * 0.9 },
        { x: screenMate, y: feet - mateH * 0.9 }
      ];
    if (sea) faces.push({ x: this.screen(monkWorld), y: feet - 267 });
    const panel = drawDialogue(c, this.id, ca, {
      shown: this.logOffset ? textLength(ca) : this.ink,
      selected: this.choice,
      previous: this.log.length > this.logOffset,
      history: !!this.logOffset,
      detachable: true,
      faces,
      speakerX:
        ca.who === '法海'
          ? this.screen(monkWorld)
          : ['许仙', '王宝钏', '梁山伯'].includes(ca.who)
            ? screenX
            : screenMate
    });
    this.boxes = panel.buttons;
    this.bounds = panel.bounds;
  }
  get task() {
    if (this.toastLife > 0) return this.toast;
    return this.suspended ? '回到刚才的位置，继续交谈' : this.anchor?.objective;
  }
  detail() {
    const talk = this.mode === 'dialogue',
      c = talk ? this.card() : null;
    const canExplore = this.mode === 'explore' && !this.transition && !this.done;
    return {
      cameraFull: !canExplore,
      touchControls: canExplore ? 'story' : undefined,
      task: canExplore ? this.task : undefined,
      cameraActor: pt(this.screen(this.playerX), this.lane + this.depth - 165),
      cameraFocus: pt(this.screen(this.focus.x), this.focus.y),
      stageAction: this.mode,
      physicalTarget: this.anchor ? this.markX : null,
      canInteract: this.canAct,
      objective: this.anchor?.objective,
      verb: this.anchor?.verb,
      prop: this.anchor?.prop,
      travel: this.actualTravel,
      inventory: [...this.inventory],
      actions: [...this.actions],
      dialogue: c
        ? {
            speaker: c.who,
            text: c.text,
            quote: c.quote || '',
            source: c.source || '',
            vertical: !!(c.quote || c.vertical),
            options: c.options,
            shown: this.logOffset ? textLength(c) : Math.floor(this.ink),
            total: textLength(c),
            ready: this.logOffset ? true : this.ready(),
            selected: this.choice
          }
        : null,
      historyDepth: this.logOffset,
      historyCount: this.log.length,
      suspended: this.suspended,
      dialogueBounds: talk ? this.bounds : null,
      responseBoxes: this.boxes.map((b) => ({
        id: b.id,
        index: b.index,
        x: b.x + b.w / 2,
        y: b.y + b.h / 2,
        w: b.w,
        h: b.h
      })),
      poemState: this.verseState,
      poems: [...this.poetry],
      retries: this.mistakes,
      branches: { ...this.flags },
      gateIndex: this.gate,
      passable: this.barrier && this.gateOpen >= 0.46,
      barriersCrossed: this.passed,
      barrierRetries: this.barrierMisses,
      feetY: this.lane + this.depth,
      mateX: this.screen(this.mateX),
      onBoat: false
    };
  }
}
