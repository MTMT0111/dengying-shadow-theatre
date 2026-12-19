import {rainMemory,silkUmbrella} from './bridge-rain.js';
import {sceneLight} from './story-light.js';
import {StoryGarden} from './story-garden.js';
import { StoryInterlude, atInterlude } from './story-interlude.js';
import { Stage, actionKeys, vertical, horizontal } from './theatre-base.js';
import { pt, oval, clamp, toward, book, line, curve, leaf, path, light } from './theatre-ink.js';
import { libretti, poems, stations } from './story-libretto.js';
import { drawDialogue, drawVerse, drawPaired, drawTask, cueAt, prop, goldenVeil, monk, pairedWings } from './story-paint.js';
import {L,isEn} from './lang.js';
import { forearm, reachPose, gap, tween, desk, heldItem, contact } from './story-gesture.js';

const floorLines = { liangzhu: [710, 716, 696], wjiapo: [727, 720, 684], baishe: [729, 701, 730] };
const noWalkKeys = new Set();
const touch = matchMedia('(pointer: coarse)');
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
    [390, 575],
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

/* ---- 灯下认夫 -------------------------------------------------------------
   Three men stand behind a lit paper screen. The lamp is the only thing that
   reveals a detail; the blue cloth in 王宝钏's hand is the thing to match. */
const shadowX = [520, 800, 1080];
/* A second, softer cut: profile heads, a flared robe and separate sleeve so the
   three men read as shadow puppets rather than pictograms. */
function shadowMan2(c, x, feet, h, type, t, lit) {
  const s = h / 380, sway = Math.sin(t * .85 + type * 1.9) * 2.6;
  c.save();
  c.translate(x + sway, feet);
  c.scale(s, s);
  const ink = '#231a16';
  const edge = 'rgba(240,196,120,' + (.14 + .42 * lit) + ')';
  const fill = (p, stroke = edge, width = 1.3) => {
    c.fillStyle = ink;
    c.fill(p);
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
  };
  const P = (...pts) => {
    const p = new Path2D();
    pts.forEach(([mx, my], i) => i ? p.lineTo(mx, my) : p.moveTo(mx, my));
    return p;
  };
  // Boots.
  fill(P([-34, 0], [-8, 0], [-10, -20], [-34, -20]));
  fill(P([8, 0], [36, 0], [32, -22], [10, -22]));
  // Robe, flared at the hem, narrow at the waist.
  const robe = new Path2D();
  robe.moveTo(-52, -14);
  robe.bezierCurveTo(-46, -70, -40, -118, -34, -156);
  robe.bezierCurveTo(-38, -206, -33, -252, -25, -278);
  robe.lineTo(26, -278);
  robe.bezierCurveTo(32, -242, 34, -196, 33, -156);
  robe.bezierCurveTo(40, -108, 48, -56, 56, -14);
  robe.lineTo(40, -8);
  robe.bezierCurveTo(22, -16, -22, -16, -40, -8);
  robe.closePath();
  fill(robe);
  // Sash and hem cuts.
  line(c, -32, -162, 32, -158, 'rgba(217,177,111,.38)', 2.6);
  line(c, -30, -150, 30, -146, 'rgba(40,28,22,.9)', 2);
  for (let k = 0; k < 3; k++)
    curve(c, [-44 + k * 4, -40 - k * 9], [-12, -24 - k * 10], [16, -24 - k * 10], [48 - k * 5, -38 - k * 9], 'rgba(214,172,108,.18)', 1.2);
  // Sleeve and hand.
  const sleeve = new Path2D();
  if (type === 1) {
    sleeve.moveTo(-22, -272);
    sleeve.bezierCurveTo(-40, -262, -52, -242, -58, -218);
    sleeve.bezierCurveTo(-60, -206, -50, -198, -44, -206);
    sleeve.bezierCurveTo(-38, -224, -30, -246, -14, -258);
    sleeve.closePath();
  } else {
    sleeve.moveTo(-22, -272);
    sleeve.bezierCurveTo(-42, -260, -56, -238, -58, -210);
    sleeve.bezierCurveTo(-58, -198, -48, -192, -44, -202);
    sleeve.bezierCurveTo(-40, -224, -30, -244, -14, -258);
    sleeve.closePath();
  }
  fill(sleeve);
  // Hands.
  oval(c, type === 1 ? -60 : -52, type === 1 ? -204 : -196, 6, 5, ink, edge, 1);
  // A second arm behind the body.
  const backArm = new Path2D();
  backArm.moveTo(24, -272);
  backArm.bezierCurveTo(38, -252, 44, -224, 40, -198);
  backArm.bezierCurveTo(38, -188, 48, -186, 50, -196);
  backArm.bezierCurveTo(54, -226, 48, -254, 34, -274);
  backArm.closePath();
  fill(backArm, 'rgba(240,196,120,.14)', 1);
  oval(c, 48, -192, 5, 4.6, ink, edge, 1);
  // A prop in the near hand gives each man a different outline.
  if (type === 0) {
    oval(c, -62, -204, 30, 30, ink, 'rgba(228,186,116,.52)', 2.4);
    oval(c, -62, -204, 21, 21, null, 'rgba(165,122,74,.42)', 1.5);
    oval(c, -62, -204, 5, 5, '#c99a55');
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      line(c, -62 + Math.cos(a) * 23, -204 + Math.sin(a) * 23, -62 + Math.cos(a) * 29, -204 + Math.sin(a) * 29, 'rgba(210,168,102,.4)', 1.2);
    }
  } else if (type === 1) {
    line(c, -64, -200, -88, -64, ink, 5);
    line(c, -64, -200, -88, -64, 'rgba(218,176,110,.25)', 1.2);
    line(c, -78, -120, -60, -127, 'rgba(196,156,96,.55)', 3);
  } else {
    line(c, 51, -190, 59, 0, ink, 3.6);
    line(c, 51, -190, 59, 0, 'rgba(206,166,104,.2)', 1);
  }
  // Neck and profile head.
  fill(P([-9, -292], [9, -292], [9, -278], [-9, -278]));
  const head = new Path2D();
  head.moveTo(-8, -292);
  head.bezierCurveTo(-16, -296, -18, -304, -18, -312);
  head.lineTo(-27, -318);
  head.lineTo(-18, -322);
  head.bezierCurveTo(-20, -334, -10, -346, 2, -350);
  head.bezierCurveTo(16, -352, 26, -340, 26, -326);
  head.lineTo(24, -304);
  head.bezierCurveTo(23, -296, 16, -292, 8, -292);
  head.closePath();
  fill(head);
  // Beard for the soldier, longer for the traveller.
  if (type === 1) {
    const beard = new Path2D();
    beard.moveTo(-16, -312); beard.bezierCurveTo(-22, -296, -14, -282, -2, -280);
    beard.bezierCurveTo(4, -286, 6, -298, 2, -308); beard.closePath();
    fill(beard, null);
  }
  // Headwear.
  if (type === 0) {
    const helm = new Path2D();
    helm.moveTo(-26, -326);
    helm.bezierCurveTo(-24, -350, -6, -362, 8, -358);
    helm.bezierCurveTo(22, -354, 28, -340, 26, -326);
    helm.lineTo(18, -322); helm.lineTo(-18, -322); helm.closePath();
    fill(helm);
    curve(c, [6, -360], [10, -378], [22, -386], [30, -392], 'rgba(201,160,95,.7)', 2.6);
    line(c, 8, -360, 12, -390, 'rgba(150,112,65,.8)', 1.6);
    line(c, 24, -330, 34, -300, 'rgba(201,160,95,.35)', 1.4);
  } else if (type === 1) {
    oval(c, 12, -352, 9, 9, ink, edge, 1.1);
    line(c, -16, -324, 22, -320, 'rgba(213,172,105,.48)', 2);
  } else {
    const hat = new Path2D();
    hat.moveTo(-44, -340); hat.lineTo(0, -366); hat.lineTo(44, -340);
    hat.lineTo(30, -332); hat.lineTo(-30, -332); hat.closePath();
    fill(hat);
    oval(c, 0, -338, 12, 14, ink, edge, 1);
  }
  // Details the lamp reveals.
  if (lit > .02) {
    c.save();
    c.globalAlpha = lit;
    if (type === 0) {
      oval(c, -56, -206, 26, 26, null, 'rgba(230,190,120,.65)', 2.4);
      oval(c, -56, -206, 18, 18, null, 'rgba(160,118,72,.55)', 1.5);
      oval(c, -56, -206, 4, 4, '#d8a55b');
      oval(c, 0, -170, 6, 6, '#d9a652', '#f3d38d', 1.3);
    } else if (type === 1) {
      c.save();
      c.translate(-8, -216);
      c.rotate(-.1);
      c.fillStyle = '#3f647f';
      c.fillRect(-11, -16, 23, 31);
      c.strokeStyle = '#a9c9d8';
      c.lineWidth = 1.6;
      c.strokeRect(-11, -16, 23, 31);
      for (let k = 0; k < 3; k++) line(c, -8, -10 + k * 9, 9, -8 + k * 9, '#e2eef0', 1);
      c.restore();
      // The split cuff that matches the loose thread on the swatch.
      line(c, -60, -206, -66, -194, 'rgba(226,238,240,.55)', 1.6);
      line(c, -56, -208, -62, -196, 'rgba(226,238,240,.3)', 1);
    } else {
      oval(c, 2, -196, 6, 9, '#5f8a6d', '#a9cfb4', 1.3);
      line(c, 2, -205, 2, -214, '#b08a54', 1.6);
    }
    c.restore();
  }
  // Joint pins.
  c.globalAlpha = .38;
  oval(c, -24, -270, 3.2, 3.2, '#e0b26a');
  oval(c, -56, -212, 2.8, 2.8, '#e0b26a');
  c.globalAlpha = 1;
  c.restore();
}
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
    this.interlude = null;
    this.flags ??= {};
    this.log ??= [];
    this.poetry ??= [];
    this.mistakes ??= 0;
    this.barrierMisses ??= 0;
    this.passed ??= 0;
    this.inventory ??= new Set();
    this.actions ??= [];
    this.wrongChoices ??= new Set();
    this.hoverIndex = -1;
    [this.playerX, this.mateX] = places[this.id][this.act];
    this.garden = new StoryGarden(this.id, this.act, this.playerX);
    this.mateStride = 0;
    this.mateSpeed = 0;
    this.mateDepth = -8;
    this.mateFace = -1;
    this.rodWeight = 0;
    this.rod = null;
    this.rodAim = null;
    this.handoff = null;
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
  previewInterlude() {
    this.act = this.id === 'liangzhu' ? 2 : 1;
    this.api.act?.(this.act);
    this.begin(true);
    this.cueInterlude(null);
  }
  cueInterlude(destination) {
    this.mode = 'interlude';
    this.interlude = new StoryInterlude(this.id, destination, cue => this.sound(cue));
    this.phaseTo(this.beat++, 'interlude', '');
    this.boxes = [];
    this.walkSpeed = 0;
    this.note('');
  }
  goto(id) {
    this.tapPending = false;
    this.garden.release(this.time);
    if (this.mode === 'dialogue' && atInterlude(this.id, this.act, this.nodeId, id)) {
      this.cueInterlude(id);
      return;
    }
    this.logOffset = 0;
    this.goal = null;
    this.boxes = [];
    this.suspended = false;
    this.rod = null;
    this.handoff = null;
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
    if (this.node.kind === 'verse') {
      this.wrongChoices = new Set();
      this.wrongAt = -9;
    }
    this.quest = stations[this.id][this.act][id] ?? null;
    if (this.id === 'wjiapo' && id === 'identify') {
      this.mode = 'silhouette';
      this.anchor = { ...this.quest };
      this.sil = { lamp: 800, wrong: new Set(), flash: 0, picked: -1 };
      this.note('移灯照影，认出平贵');
      this.focusTarget();
      return;
    }
    if (this.barrier) {
      this.gate = 0;
      this.activateGate();
      return;
    }
    if (this.quest) {
      this.mode = 'explore';
      this.anchor = { ...this.quest, approachSide: this.playerX <= this.quest.x ? -1 : 1 };
      const a = this.anchor;
      // Keep the supporting figure clear of the object and of the player's
      // stopping mark, even if they share the same side of a prop.
      this.mateStand = this.mateX;
      if (!a.escort && a.prop !== 'mate' &&
          (Math.abs(this.mateX - a.x) < 148 || Math.abs(this.mateX - this.markX) < 179)) {
        this.mateStand = this.mateX < this.markX
          ? Math.min(a.x - 158, this.markX - 198)
          : Math.max(a.x + 158, this.markX + 198);
      }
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
    const a = this.anchor;
    if (a.prop === 'light') return a.x;
    return a.x + (a.approachSide || -1) * (a.prop === 'mate' ? 222 : a.prop === 'monk' ? 194 : 150);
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
  pickSilhouette(index) {
    const s = this.sil;
    if (!s || s.wrong.has(index) || s.picked >= 0) return;
    if (index === 1) {
      s.picked = index;
      this.actions.push('灯下认夫');
      this.sound(this.act === 2 ? 'finish' : 'qin1');
      this.goto('own');
      return;
    }
    s.wrong.add(index);
    s.flash = .5;
    this.mistakes++;
    this.sound('wood');
    this.notice('不是他');
  }
  paintSilhouette(c) {
    const s = this.sil, t = this.time, lamp = s.lamp;
    c.save();
    c.fillStyle = 'rgba(24,17,12,.34)';
    c.fillRect(0, 0, 1600, 900);
    // The lit paper screen.
    const x = 320, y = 200, w = 960, h = 452;
    const glow = c.createRadialGradient(lamp, 430, 40, lamp, 430, 430);
    glow.addColorStop(0, '#ffdf9f');
    glow.addColorStop(.55, '#eec37c');
    glow.addColorStop(1, '#b9834b');
    c.save();
    c.shadowColor = '#1a100b88';
    c.shadowBlur = 28;
    c.shadowOffsetY = 10;
    c.fillStyle = glow;
    c.fillRect(x, y, w, h);
    c.restore();
    // Paper grain and a soft edge.
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    for (let i = 0; i < 40; i++) {
      const yy = y + (i * 37 % h);
      line(c, x, yy, x + w, yy + 3, 'rgba(120,86,48,.05)', 1);
    }
    c.restore();
    c.strokeStyle = 'rgba(90,60,34,.45)';
    c.lineWidth = 2;
    c.strokeRect(x + 2, y + 2, w - 4, h - 4);
    // Frame posts.
    c.fillStyle = '#4b3123';
    c.fillRect(x - 14, y - 12, 16, h + 24);
    c.fillRect(x + w - 2, y - 12, 16, h + 24);
    c.fillRect(x - 18, y + h - 6, w + 36, 16);
    c.fillRect(x - 18, y - 14, w + 36, 12);
    // The pool of light lies on the paper; the men are cut out in front of it.
    c.globalCompositeOperation = 'lighter';
    const pool = c.createRadialGradient(lamp, 520, 10, lamp, 520, 250);
    pool.addColorStop(0, 'rgba(255,224,154,.40)');
    pool.addColorStop(.5, 'rgba(255,196,108,.12)');
    pool.addColorStop(1, 'rgba(255,180,90,0)');
    c.fillStyle = pool;
    c.fillRect(lamp - 260, 260, 520, 560);
    c.globalCompositeOperation = 'source-over';
    // Three candidates.
    for (let i = 0; i < 3; i++) {
      if (s.wrong.has(i)) {
        c.save();
        c.globalAlpha = .14;
        shadowMan2(c, shadowX[i], 646, 412, i, t, 0);
        c.restore();
        c.save();
        c.strokeStyle = 'rgba(146,58,44,.62)';
        c.lineWidth = 7;
        c.lineCap = 'round';
        line(c, shadowX[i] - 62, 286, shadowX[i] + 62, 598, 'rgba(146,58,44,.62)', 7);
        line(c, shadowX[i] + 62, 286, shadowX[i] - 62, 598, 'rgba(146,58,44,.62)', 7);
        c.restore();
        continue;
      }
      const lit = clamp(1 - Math.abs(lamp - shadowX[i]) / 240, 0, 1);
      shadowMan2(c, shadowX[i], 646, 412, i, t, lit);
    }
    // The lamp itself, held at the near edge of the screen.
    const lx = clamp(lamp, 340, 1260), ly = 648;
    line(c, lx + 34, ly + 48, lx + 10, ly + 4, '#5c3d28', 4);
    line(c, lx + 34, ly + 48, lx + 10, ly + 4, 'rgba(206,164,100,.35)', 1.2);
    oval(c, lx, ly - 2, 19, 9, '#b9894f', '#6b4328', 2);
    oval(c, lx, ly - 8, 16, 5, '#e7bd76', '#8b5a33', 1.4);
    oval(c, lx - 2, ly - 30, 5, 11, '#ffe6a8');
    c.fillStyle = 'rgba(255,228,154,.55)';
    c.beginPath();
    c.ellipse(lx - 2, ly - 32, 6 + Math.sin(t * 9) * .8, 13 + Math.sin(t * 7) * 1.6, 0, 0, Math.PI * 2);
    c.fill();
    // The clue travels with the lamp: the blue cloth in her hand.
    c.save();
    c.translate(lx - 58, ly + 30);
    c.rotate(-.16 + Math.sin(t * .8) * .03);
    line(c, 21, -30, 62, -36, 'rgba(120,84,48,.7)', 1.4);
    c.fillStyle = '#3f647f';
    c.fillRect(-21, -30, 42, 36);
    c.strokeStyle = '#9dc0d2';
    c.lineWidth = 1.4;
    c.strokeRect(-21, -30, 42, 36);
    for (let k = 0; k < 4; k++) line(c, 13, -25 + k * 9, 21, -24 + k * 9, '#e2eef0', 1);
    c.restore();
    // One short cue, no paragraph.
    c.fillStyle = 'rgba(247,230,193,.86)';
    c.font = isEn() ? '18px "Palatino Linotype","Book Antiqua",Georgia,serif' : '21px "Theatre Kai",KaiTi,STKaiti,serif';
    c.textAlign = 'center';
    c.fillText(L('移灯照影'), 800, 92, 900);
    c.restore();
  }
  interact() {
    this.tapPending = false;
    if (!this.canAct) {
      if (this.inReach) this.notice('等同伴走到身边');
      return;
    }
    this.garden.release(this.time);
    this.walkSpeed = 0;
    this.goal = null;
    this.rod = null;
    this.heading(this.anchor.x);
    this.flashHand = 0.9;
    if (this.barrier) {
      if (this.cool > 0) return;
      if (this.gateOpen < 0.46) {
        this.barrierMisses++;
        this.cool = 0.25;
        this.notice(touch.matches ? (isEn() ? 'Wait for the gap' : '等光收') : '钵光尚亮，等金线收短');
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
      if (this.quest.give || this.quest.take) {
        this.handoff = { at: this.time, give: this.quest.give, take: this.quest.take };
      }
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
        text: '梁兄，请续下句。',
        options: v.options
      };
    }
    return {
      who: n.who,
      text: (this.id==='baishe' && this.nodeId==='clear' && rainMemory(this.actions)) || read(n.text, this.flags),
      vertical: false,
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
    this.lines = this.node.kind === 'verse' ? [src.text] : passages(src.text, src.vertical ? 14 : 26);
    this.source = src;
    this.resetInk();
    if (this.node.effect === 'butterflies' && this.wingTime === null) this.wingTime = this.time;
  }
  resetInk() {
    this.ink = isEn() || touch.matches || this.node.kind === 'verse' ? textLength(this.card()) : 0;
    this.note(this.card().text);
  }
  card() {
    if (this.logOffset) return this.log[this.log.length - this.logOffset];
    // English speeches fit on one card. Their Chinese typesetting can span pages.
    if (isEn()) return this.source;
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
    return isEn() || this.node.kind === 'verse' || this.ink >= textLength(this.card());
  }
  next(index) {
    if (this.mode !== 'dialogue') return;
    if (this.logOffset) {
      this.logOffset = 0;
      return;
    }
    if (this.node.kind === 'verse' && this.verseState !== 'paired' && this.wrongChoices.has(index)) return;
    if (!this.ready()) {
      this.ink = textLength(this.card());
      return;
    }
    if (!isEn() && this.page < this.lines.length - 1) {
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
      if (v.options[index] !== v.last) {
        this.mistakes++;
        this.wrongChoices.add(index);
        this.wrongAt = this.time;
        let next = (index + 1) % v.options.length;
        while (this.wrongChoices.has(next) && next !== index) next = (next + 1) % v.options.length;
        this.choice = next;
        this.sound('wood');
        return;
      } else {
        this.archive();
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
    const selectingVerse = this.node.kind === 'verse' && !this.logOffset && this.verseState !== 'paired';
    const paired = this.node.kind === 'verse' && !this.logOffset && this.verseState === 'paired';
    const buttons = this.logOffset
      ? [{ id: 'resume', label: '回到当前' }]
      : options.length > 1
        ? options.map((label, index) => ({ id: 'option:' + index, label, disabled: selectingVerse && this.wrongChoices.has(index) }))
        : [{ id: 'next', label: options[0] ?? '继续' }];
    if (selectingVerse) buttons.push({ id: 'reading', label: this.readingExpanded ? (isEn() ? 'Close notes' : '收译') : (isEn() ? 'Read notes' : '译') });
    if (this.log.length > this.logOffset) buttons.push({ id: 'previous', label: '上句' });
    if (!this.logOffset) buttons.push({ id: 'leave', label: '暂离' });
    return {
      kind: selectingVerse ? 'verse' : paired ? 'paired' : 'dialogue',
      speaker: who, text: selectingVerse ? '' : text, quote, source,
      reading: (selectingVerse && this.readingExpanded) || (paired && isEn()),
      hint: selectingVerse && this.wrongChoices.size ? poems[this.node.index].hint : '',
      buttons
    };
  }
  get readingExpanded() {
    return this.readingLanguage === isEn() ? this.readingOpen : isEn();
  }
  toggleReading() {
    this.readingOpen = !this.readingExpanded;
    this.readingLanguage = isEn();
  }
  mobileAction(id) {
    if (!this.mobilePanel()?.buttons.some((button) => button.id === id && !button.disabled)) return;
    this.inputStyle = 'pointer';
    if (id === 'reading') this.toggleReading();
    else if (id === 'previous') this.previous();
    else if (id === 'resume') this.logOffset = 0;
    else if (id === 'leave') this.leave();
    else {
      this.ink = textLength(this.card());
      this.next(id === 'next' ? 0 : Number(id.slice('option:'.length)));
    }
  }
  get mateH() {
    return this.id === 'baishe' ? 330 : 319;
  }
  get heroH() {
    return this.id === 'baishe' ? 319 : 330;
  }
  get talkingTo() {
    return this.anchor.prop === 'mate' || this.anchor.prop === 'monk';
  }
  get cueY() {
    return this.talkingTo || (touch.matches && this.barrier)
      ? this.lane - 373 : this.barrier ? this.focus.y - 55 : this.lane + 55;
  }
  get pin() {
    const { prop: kind, x } = this.anchor;
    if (kind === 'mate') return this.matePose().front;
    if (kind === 'basket') return pt(x, this.lane - 88);
    if (kind === 'monk') return pt(x - 83, this.lane - 168);
    return pt(x, this.lane + Math.min(0, this.depth) - (kind === 'door' ? 111 : 95));
  }
  onProp(x, y) {
    return Math.abs(x - this.anchor.x) < 96 &&
      ((y > this.focus.y - 78 && y < this.lane + 36) || Math.abs(y - this.cueY) < 27);
  }
  touchHit(x, y) {
    // The mark stays over the meeting point while the other puppet walks there.
    // A finger on either the moving puppet or the mark means the same thing.
    if (this.barrier) return Math.abs(x - this.anchor.x) < 106 && y > this.lane - 285 && y < this.lane + 56;
    if (!this.talkingTo) return false;
    const body = this.anchor.prop === 'mate' ? this.mateX : this.monkX;
    return Math.abs(x - body) < 108 && y > this.lane - 360 && y < this.lane + 30;
  }
  tapTarget() {
    if (this.canAct) return this.interact();
    this.tapPending = true;
    // Stop on this side of the light. Arrival gets one attempt, never an
    // automatic wait for the safe window or an automatic repeat on failure.
    this.go(this.markX - (this.barrier ? 10 : 0));
  }
  cancelTap() {
    if (this.tapPending) this.goal = null;
    this.tapPending = false;
  }
  onRod(x, y) {
    const hand = this.heroPose().front;
    return gap(pt(x, y), hand) < 50 ||
      (Math.abs(x - this.playerX - this.face * 61) < 36 && y > hand.y && y < this.lane + 117) ||
      (Math.abs(x - this.playerX) < 60 && y > this.lane - this.heroH && y < this.lane - 117);
  }
  pullRod(source, x, y) {
    this.cancelTap();
    const aim = source === 'key' ? this.pin : pt(x + this.slowCamera, y);
    this.rod = { source, aim, grasped: false };
    this.goal = null;
    this.rodAim = this.heroPose().front;
  }
  moved(x, y) {
    if (this.interlude) return this.interlude.aim(x, y);
    if (this.drag?.garden) {
      this.garden.guide(x + this.slowCamera, y, this.time);
      return;
    }
    if (!this.drag?.source || this.mode !== 'explore' || this.barrier) return;
    if (!this.rod && Math.hypot(x - this.drag.fromX, y - this.drag.fromY) > (touch.matches ? 21 : 9))
      this.pullRod(this.drag.source, x, y);
    if (this.rod && this.rod.source !== 'key') this.rod.aim = pt(x + this.slowCamera, y);
  }
  up(x, y, drag) {
    if (this.interlude) return this.interlude.release();
    if (drag.garden) {
      this.garden.release(this.time);
      if (this.mode === 'explore' && this.onProp(x + this.slowCamera, y)) this.go(this.markX);
      return;
    }
    if (!drag.source || this.mode !== 'explore') return;
    if (this.rod) this.dropRod(Math.hypot(x - drag.fromX, y - drag.fromY) > 9);
    else if (drag.tapProp) touch.matches ? this.tapTarget() : this.interact();
    else if (drag.fromY > this.lane - 170) this.go(drag.world);
  }
  keyUp(code) {
    if (code === 'KeyK' && this.rod?.source === 'key') this.dropRod();
  }
  dropRod(swiped = false) {
    // Inventory and narrative can change only once, on a completed release.
    const direct = swiped && this.rod.source !== 'key' && gap(this.rod.aim, this.pin) < 38;
    const caught = this.canAct && (this.rod.grasped || direct);
    if (caught && direct) {
      this.rodAim = this.pin;
      this.rodWeight = 1;
    }
    this.rod = null;
    this.goal = null;
    if (caught) this.interact();
  }
  guideRod(dt, held) {
    const r = this.rod;
    const pin = this.pin;
    if (r.source === 'key') {
      if (horizontal(held) || vertical(held)) r.steered = true;
      if (!r.steered) r.aim = pin;
      else {
        r.aim.x = clamp(r.aim.x + horizontal(held) * dt * 255, this.playerX - 215, this.playerX + 215);
        r.aim.y = clamp(r.aim.y + vertical(held) * dt * 255, this.lane - 300, this.lane);
      }
    }
    // A held finger keeps its world target while the actor catches up, even
    // when walking shifts the camera. Only a new pointer move retargets it.
    const nearPin = gap(r.aim, pin) < 70 || this.onProp(r.aim.x, r.aim.y);
    const lifting = r.source === 'prop' && !r.grasped;
    const seeking = nearPin || lifting;
    if (seeking && Math.abs(this.markX - this.playerX) > 4) this.go(this.markX);
    else this.goal = null;
    if (Math.abs(this.walkSpeed) < 55) this.heading(seeking || r.grasped ? this.anchor.x : r.aim.x);
    const carrying = r.grasped && this.quest?.take && !this.talkingTo;
    const aim = seeking && !carrying ? pin : r.aim;
    this.rodAim = tween(this.rodAim, aim, 1 - Math.exp(-dt * 23));
    if (seeking && this.canAct && gap(this.heroPose().front, pin) < 26) r.grasped = true;
    else if (!carrying && !seeking) r.grasped = false;
    if (!this.canAct) r.grasped = false;
  }
  edge(code) {
    this.cancelTap();
    this.inputStyle = 'keyboard';
    if (this.interlude) return this.interlude.key(code);
    if (this.mode === 'silhouette') {
      const pick = /^(?:Digit|Numpad)([1-3])$/.exec(code);
      if (pick) this.pickSilhouette(Number(pick[1]) - 1);
      else if (actionKeys.includes(code)) {
        let nearest = 0;
        for (let i = 1; i < 3; i++)
          if (Math.abs(shadowX[i] - this.sil.lamp) < Math.abs(shadowX[nearest] - this.sil.lamp)) nearest = i;
        this.pickSilhouette(nearest);
      }
      return;
    }
    if (this.mode === 'explore') {
      if (code === 'KeyK' && !this.barrier && !this.rod) this.pullRod('key');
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
    const direction = ['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(code) ? -1 :
      ['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(code) ? 1 : 0;
    if (direction && count > 1 && this.ready()) {
      do {
        this.choice = (this.choice + direction + count) % count;
      } while (this.node.kind === 'verse' && this.wrongChoices.has(this.choice));
      return;
    }
    if (actionKeys.includes(code)) {
      this.next(this.choice);
      return;
    }
    const d = /^(?:Digit|Numpad)([1-3])$/.exec(code);
    if (d && this.ready() && this.card().options[Number(d[1]) - 1]) this.next(Number(d[1]) - 1);
  }
  down(x, y) {
    this.cancelTap();
    this.inputStyle = 'pointer';
    if (this.interlude) return this.interlude.press(x, y);
    if (this.mode === 'silhouette') {
      const index = shadowX.findIndex((sx) => Math.abs(sx - x) < 96 && y > 260 && y < 680);
      if (index >= 0) this.pickSilhouette(index);
      else this.sil.lamp = clamp(x, 340, 1260);
      return;
    }
    if (this.mode === 'dialogue') {
      const b = this.boxes.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (b?.id === 'reading') {
        this.toggleReading();
        return;
      }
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
    if (touch.matches && Math.abs(x - clamp(this.screen(this.anchor.x), 105, 1495)) < 90 &&
        Math.abs(y - this.cueY) < 72) return this.tapTarget();
    const w = x + this.slowCamera, tapProp = this.onProp(w, y) || (touch.matches && this.touchHit(w, y));
    if (!this.barrier && (this.onRod(w, y) || (tapProp && this.canAct))) {
      this.drag.since = this.time;
      this.drag.source = tapProp && this.canAct && !this.talkingTo && !this.onRod(w, y) ? 'prop' : 'hand';
      this.drag.tapProp = tapProp && (this.canAct || touch.matches);
      if (this.drag.tapProp || !tapProp) return;
      this.drag.source = null;
    }
    if (tapProp) {
      if (touch.matches) this.tapTarget();
      else if (this.inReach) this.interact();
      else this.go(this.markX);
      return;
    }
    if (y > this.lane - 170 && y < this.lane + 130) {
      this.go(w);
      this.depth = clamp(y - this.lane, -13, 13);
    } else if (!this.barrier && y >= 80 && y <= this.lane - 170) {
      this.drag.garden = true;
      this.garden.guide(w, y, this.time);
    }
  }
  hover(x, y) {
    if (this.interlude) return true;
    if (this.mode === 'explore') {
      const w = x + this.slowCamera;
      return this.onProp(w, y) || (!this.barrier && this.onRod(w, y));
    }
    if (this.mode === 'silhouette') {
      this.sil.lamp = clamp(x, 340, 1260);
      return (
        y > 260 &&
        y < 680 &&
        shadowX.some((sx, i) => !this.sil.wrong.has(i) && Math.abs(sx - x) < 96)
      );
    }
    if (this.mode !== 'dialogue' || this.logOffset) {
      this.hoverIndex = -1;
      return false;
    }
    const box = this.boxes.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    this.hoverIndex = box?.id === 'option' ? box.index : -1;
    return Boolean(box);
  }
  cancelAction() {
    this.cancelTap();
    this.interlude?.release();
    this.garden.release(this.time);
    this.goal = null;
    this.rod = null;
  }
  tick(dt, held) {
    if (this.interlude) {
      if (this.interlude.tick(dt, held)) {
        const target = this.interlude.destination;
        if (this.id==='baishe' && target!==null && this.interlude.count===this.interlude.total)
          this.actions.push(this.interlude.rain.joined?'共伞':'独撑');
        this.interlude = this.drag = null;
        if (target === null) {
          this.done = true;
          this.api.returnFromPreview?.();
        } else this.goto(target);
      }
      return;
    }
    this.flashHand = Math.max(0, (this.flashHand || 0) - dt);
    this.cool = Math.max(0, this.cool - dt);
    this.toastLife = Math.max(0, this.toastLife - dt);
    this.rodWeight = toward(this.rodWeight, this.rod ? 1 : 0, dt * (this.rod ? 10.5 : 5.8));
    if (this.mode === 'silhouette') {
      this.sil.lamp = clamp(this.sil.lamp + horizontal(held) * dt * 540, 340, 1260);
      this.sil.flash = Math.max(0, this.sil.flash - dt);
      this.walkSpeed = 0;
      return;
    }
    if (this.mode === 'explore') {
      const old = this.playerX;
      if (this.tapPending && (horizontal(held) || vertical(held))) this.cancelTap();
      if (!this.rod && this.drag?.source && this.time - this.drag.since > .18)
        this.pullRod(this.drag.source, this.drag.x, this.drag.y);
      if (this.rod) this.guideRod(dt, held);
      const steering = this.rod?.source === 'key';
      const stop = this.goal;
      this.walk(dt, steering ? noWalkKeys : held, 268);
      if (stop !== null && (steering || !horizontal(held)) && Math.abs(old - stop) <= 4) {
        this.playerX = stop;
        this.walkSpeed = 0;
      }
      if (this.barrier && this.playerX > this.anchor.x - 10) {
        this.playerX = this.anchor.x - 10;
        this.walkSpeed = (this.playerX - old) / dt;
      }
      this.actualTravel += Math.abs(this.playerX - old);
      if (!steering) this.depth = clamp(this.depth + vertical(held) * dt * 70, -13, 13);
      if (!this.rod && this.inReach && Math.abs(this.walkSpeed) < 1) this.heading(this.anchor.x);
    } else if (this.mode === 'dialogue') {
      this.walkSpeed = 0;
      if (!this.logOffset) this.ink = Math.min(textLength(this.card()), this.ink + dt * 48);
    }
    const oldMate = this.mateX;
    const approach = (goal, speed) => {
      const gap = Math.abs(this.mateX - goal);
      return toward(this.mateX, goal, Math.min(speed, Math.sqrt(2 * 1510 * gap)) * dt);
    };
    if (this.id === 'baishe' && this.nodeId !== 'start')
      this.monkX = toward(this.monkX, 1560, 195 * dt);
    if (this.mode === 'explore' && this.anchor.prop === 'mate')
      this.mateX = approach(this.anchor.x, 254);
    else if (this.mode === 'explore' && this.anchor.escort)
      this.mateX = approach(this.playerX + this.anchor.approachSide * 154, 286);
    else if (this.mode === 'explore' && !this.barrier)
      this.mateX = approach(this.mateStand, 221);
    else if (this.mode === 'dialogue' && this.wingTime === null && this.anchor.prop === 'mate')
      this.mateX = approach(this.playerX + (this.mateX < this.playerX ? -222 : 222), 178);
    this.mateSpeed = (this.mateX - oldMate) / dt;
    this.mateStride += Math.abs(this.mateX - oldMate) * 0.027;
    // Pass on a separate plane; avoid flipping the partner back and forth
    // when the feet cross. In an escort, both turn in the direction of travel.
    const apart = Math.abs(this.playerX - this.mateX);
    const passing = clamp((215 - apart) / 95, 0, 1);
    this.mateDepth = toward(this.mateDepth, -8 - 22 * passing, dt * 81);
    if (Math.abs(this.mateSpeed) > 70) this.mateFace = Math.sign(this.mateSpeed);
    else if (apart > 68) this.mateFace = Math.sign(this.playerX - this.mateX);
    if (this.mode === 'explore' && !this.barrier)
      this.garden.tick(dt, this.time, this.heroPose(), this.matePose(), this.rod);
    if (this.tapPending && this.goal === null && this.canAct) this.interact();
    if (this.mode === 'dialogue')
      this.heading(this.anchor.prop === 'monk' ? this.monkX : this.mateX);
  }
  matePose() {
    const x = this.mateX, y = this.lane + this.mateDepth, f = this.mateFace;
    const dip = this.node.effect === 'bow' ? Math.sin(Math.min(1, this.age / 1.6) * Math.PI) * 7 : 0;
    const step = Math.sin(this.mateStride) * Math.min(1, Math.abs(this.mateSpeed) / 165);
    const lean = clamp(this.mateSpeed * .007, -2.1, 2.1) + f * dip;
    const offer = this.anchor.prop === 'mate' && this.inReach ? .21 : 0;
    const angle = (this.id === 'liangzhu' ? .38 : .16) - offer + .24 * step + .03 * Math.sin(this.time * 2);
    const front = forearm(this.id, x, y, this.mateH, f, lean, angle);
    return { x, y, facing: f, front, lean, speed: this.mateSpeed, stride: this.mateStride };
  }
  heroPose() {
    const x = this.playerX, y = this.lane + this.depth, h = this.heroH, f = this.face;
    const step = Math.sin(this.stride) * Math.min(1, Math.abs(this.walkSpeed) / 165);
    const pulse = Math.sin(this.time * 1.6 + .8) * 2;
    const voice = this.id === 'wjiapo' && this.act === 2 && !this.rod && !this.handoff && !this.api.reducedMotion?.matches
      ? (this.api.music?.ariaLevel || 0) * (1 - Math.min(1, Math.abs(this.walkSpeed) / 160)) : 0;
    const reach = (this.flashHand || 0) * 27 + (this.node.effect === 'hands' ? 20 : 0) + voice * 13;
    let aim = pt(x + f * (81 + reach + 13 * step), y - h * .53 + pulse - reach * .62 + step * 5 - voice * 27);
    if (this.rodWeight && this.rodAim) aim = tween(aim, this.rodAim, this.rodWeight);
    const bow = clamp((aim.y - y + h * .48) / 56, 0, 1) * 19;
    const lean = clamp(this.walkSpeed * .007, -2.1, 2.1) + f * bow;
    // Shift the pivot up as the weight rolls onto the forward toe.
    const sole = y - 47 * Math.sin(bow * Math.PI / 180);
    const front = reachPose(this.id, x, sole, h, f, aim, lean);
    return { x, y: sole, facing: f, front, lean, speed: this.walkSpeed, stride: this.stride };
  }
  drawActor(c, who, pose, h, alpha) {
    const { y, facing, front, speed, stride, lean } = pose;
    const x = this.screen(pose.x);
    const foot = who === 'hero' ? this.lane + this.depth : y;
    oval(c, x, foot + 1, 30, 3.5, '#41362b29');
    return this.renderActor(c, who, x, y, h, {
      facing,
      front: pt(this.screen(front.x), front.y),
      rear: pt(x - facing * 16, y - h * 0.5),
      depth: clamp((this.lane - foot) / 55, 0, .6),
      speed,
      stride,
      lean,
      alpha,
      time: this.time
    });
  }

  paint(c) {
    sceneLight(c, this);
    if (this.interlude) return this.interlude.paint(c, this);
    const n = this.node,
      t = this.time,
      feet = this.lane,
      px = this.playerX,
      mx = this.mateX,
      screenX = this.screen(px),
      screenMate = this.screen(mx);
    if (this.mode === 'silhouette') {
      this.paintSilhouette(c);
      return;
    }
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
    const a = this.anchor, target = this.screen(a.x);
    const hero = this.heroPose(), mate = this.matePose(), { heroH, mateH } = this;
    // Echo the grip chosen in the rain when they meet again on Broken Bridge.
    const recall=sea && this.act===2 && ['clear','after'].includes(this.nodeId) &&
      this.mode!=='explore' && rainMemory(this.actions) && Math.abs(px-mx)<274;
    const together=recall && this.actions.includes('共伞');
    if(recall){
      const x=(px+mx)*.5;
      hero.front=pt(x,feet-208);
      if(together)mate.front=pt(x,feet-217);
    }
    const hand = pt(this.screen(hero.front.x), hero.front.y);
    const other = pt(this.screen(mate.front.x), mate.front.y);
    const lifted = a.take && (this.rod?.grasped || this.inventory.has(a.take));
    if (a.prop === 'book' || a.prop === 'table') {
      desk(c, target, feet + 1);
      if (a.prop === 'book' && !lifted) book(c, target, feet - 80, .87);
      if (a.prop === 'table' && !this.inventory.has('粗碗')) prop(c, 'hearth', target, feet - 70, t);
    } else if (a.prop !== 'light' && (!lifted || ['blossom','stela'].includes(a.prop))) {
      smallProp(c, a.prop, target, feet + 1, t);
    }
    if (this.mode === 'explore' && !this.barrier)
      this.garden.paint(c, t, this.slowCamera, feet);
    const h = () => this.drawActor(c, 'hero', hero, heroH, 1 - away);
    const m = () => this.drawActor(c, 'partner', mate, mateH, 1 - away);
    if (away < 1) {
      if (this.depth >= this.mateDepth) {
        m();
        h();
      } else {
        h();
        m();
      }
    }
    if(recall){
      const tilt=together?0:(screenMate-screenX)*.35;
      silkUmbrella(c,hand,hand.x+tilt,1.25);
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
    if (away === 0) {
      const swing = Math.sin(this.stride) * clamp(this.walkSpeed / 260, -1, 1) * .16;
      const progress = this.handoff ? clamp((t - this.handoff.at) / .52, 0, 1) : 0;
      const give = this.handoff?.give;
      const receiving = give && a.prop === 'mate';
      if (receiving) {
        const position = tween(hand, other, progress);
        position.y -= Math.sin(progress * Math.PI) * 19;
        heldItem(c, give, position, 0, t);
      } else if (n.kind === 'verse' && this.mode === 'dialogue') {
        book(c, other.x, other.y - 6, .62);
      }
      const item = this.rod?.grasped && this.quest?.take && !this.talkingTo
        ? this.quest.take : this.handoff?.take || (this.mode === 'explore' && this.quest?.give);
      if (item && !(receiving && progress < .8)) heldItem(c, item, hand, swing, t);
      if (this.rod && this.canAct) {
        const pin = this.pin;
        contact(c, this.rod.grasped ? hand : pt(this.screen(pin.x), pin.y), this.rod.grasped, t);
      }
    }
    if (this.transition || this.done) {
      this.boxes = [];
      return;
    }
    if (this.mode === 'explore') {
      this.boxes = [];
      if (!this.api.hasObjectiveHUD) drawTask(c, this.id, this.task);
      if (touch.matches && this.barrier && this.gateOpen >= .46)
        light(c, target, this.cueY, 42, t, '#ffe58e');
      if (!this.rod || !this.canAct)
        cueAt(c, target, this.cueY, this.suspended ? '续谈' : a.verb, !touch.matches && this.canAct, t,
          this.inputStyle, this.talkingTo, touch.matches ? 0 : this.age);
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
    const panel =
      !this.logOffset && n.kind === 'verse' && this.verseState === 'paired'
        ? drawPaired(c, this.id, ca, { time: this.time })
        : n.kind === 'verse' && ca.options?.length > 1
        ? drawVerse(c, this.id, ca, {
            selected: this.choice,
            hover: this.hoverIndex,
            wrong: this.wrongChoices,
            reading: this.readingExpanded,
            time: this.time,
            hint: this.node?.kind === 'verse' ? poems[this.node.index].hint : ''
          })
        : drawDialogue(c, this.id, ca, {
            shown: this.logOffset ? textLength(ca) : this.ink,
            selected: this.choice,
            hover: this.hoverIndex,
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
  get objective(){return this.mode==='explore'?this.task:undefined;}
  get task() {
    if (this.toastLife > 0) return this.toast;
    if (this.barrier) return touch.matches && this.gate ? '' : isEn() ? 'Cross as the light fades' : '光收时过';
    if (touch.matches) {
      if (this.rod?.grasped) return isEn() ? 'Release' : '松手';
      if (this.rod || this.tapPending || this.garden.aim || this.age < 6 || this.age > 10) return '';
      return L(this.suspended ? '续谈' : this.anchor.verb);
    }
    if (this.suspended) return isEn() ? 'Resume' : '续谈';
    if (this.garden.aim) return '';
    if (this.canAct) {
      if (this.rod?.grasped) return isEn() ? 'Release to ' + L(this.anchor.verb).toLowerCase() : '松手 · ' + this.anchor.verb;
      if (this.rod) return isEn() ? 'Aim for the glint' : '对准亮处';
      if (this.age < 4 || Math.abs(this.walkSpeed) > 8) return '';
      return this.inputStyle === 'keyboard'
        ? (isEn() ? 'Hold K + arrows' : '按住 K 调腕')
        : (isEn() ? 'Drag the wrist' : '拖动手腕');
    }
    if (!this.garden.used && this.age > 2.5 && this.age < 4.8 && this.beat === 1 && Math.abs(this.walkSpeed)<5) return this.garden.prompt;
    return this.age >= 7 && Math.abs(this.walkSpeed) < 5 ? this.anchor?.objective : '';
  }
  detail() {
    const talk = this.mode === 'dialogue',
      c = talk ? this.card() : null;
    const canExplore = this.mode === 'explore' && !this.transition && !this.done;
    const wrist = this.heroPose().front;
    return {
      // Keep the actors in frame as a normal conversation opens. The poem
      // slips still need the extra space above and below the full stage.
      cameraFull: !canExplore && !(touch.matches && talk && this.node.kind !== 'verse'),
      touchControls: canExplore ? 'story' : undefined,
      task: canExplore ? this.task : undefined,
      cameraActor: pt(this.screen(this.playerX), this.lane + this.depth - 165),
      cameraFocus: pt(this.screen(this.focus.x), this.focus.y),
      stageAction: this.mode,
      rod: canExplore && !this.barrier ? {
        x: this.screen(wrist.x), y: wrist.y,
        pinX: this.screen(this.pin.x), pinY: this.pin.y,
        source: this.rod?.source, grasped: !!this.rod?.grasped
      } : null,
      garden: canExplore && !this.barrier ? {
        kind: this.garden.kind, guiding: !!this.garden.aim,
        ripples: this.garden.traces.length,
        wings: this.id === 'liangzhu' ? this.garden.pair.map(p => pt(this.screen(p.x), p.y)) : undefined
      } : null,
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
            shown: this.logOffset || this.ready() ? textLength(c) : Math.floor(this.ink),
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
      ...(this.interlude ? this.interlude.detail() : {}),
      onBoat: false
    };
  }
}
