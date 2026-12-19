// node tools/verify-story-dialogue.cjs [URL] [output directory] [liangzhu|wjiapo|baishe]
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  assert = require('assert/strict');
function getPlaywright() {
  try {
    return require('playwright');
  } catch (e) {
    if (e.code !== 'MODULE_NOT_FOUND') throw e;
  }
  const deps = path.join(
    os.homedir(),
    '.cache',
    'codex-runtimes',
    'codex-primary-runtime',
    'dependencies',
    'node',
    'node_modules',
    'playwright'
  );
  if (fs.existsSync(path.join(deps, 'package.json'))) return require(deps);
  throw Error('Install playwright or set NODE_PATH to the existing Playwright dependency.');
}
const { chromium } = getPlaywright();
const target = process.argv[2] || 'http://127.0.0.1:8437';
const dir = path.resolve(process.argv[3] || path.join(os.tmpdir(), 'dengying-libretto-review')),
  only = process.argv[4];
fs.mkdirSync(dir, { recursive: true });

const pairs = {
  青青子衿: '悠悠我心',
  我有嘉宾: '鼓瑟吹笙',
  昔我往矣: '杨柳依依',
  投我以木桃: '报之以琼瑶',
  执子之手: '与子偕老',
  如切如磋: '如琢如磨',
  江南可采莲: '莲叶何田田',
  关关雎鸠: '在河之洲',
  桃之夭夭: '灼灼其华',
  蒹葭苍苍: '白露为霜',
  悲莫悲兮生别离: '乐莫乐兮新相知',
  有美一人: '清扬婉兮'
};
const sceneState = (p) => p.evaluate(() => window.dengyingState());
async function rehearse(browser, key, input, branch) {
  if (key === 'wjiapo') return require('./verify-red-thread.cjs')(browser, target, dir, input);
  const dimensions = (process.env.VIEWPORT || '1440x810').split('x').map(Number);
  const p = await browser.newPage({ viewport: { width: dimensions[0], height: dimensions[1] }, locale: 'zh-CN' }),
    errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  const name = key + '-' + input,
    mouse = input === 'pointer';
  const shots = new Set(),
    wrong = new Set(),
    confirmed = new Set(),
    acts = new Set(),
    trace = [];
  let firstArrival = false,
    testedHistory = false,
    testedLeave = false,
    resumeCheck = null,
    ink = false,
    hold = '',
    early = false;
  async function photo(id) {
    if (shots.has(id)) return;
    shots.add(id);
    await p.screenshot({ path: path.join(dir, name + '-' + id + '.jpg'), type: 'jpeg', quality: 90 });
  }
  async function click(x, y) {
    const r = await p.locator('#screen').boundingBox();
    assert(r);
    await p.mouse.click(r.x + (x * r.width) / 1600, r.y + (y * r.height) / 900);
  }
  async function holdDir(code = '') {
    if (hold === code) return;
    if (hold) await p.keyboard.up(hold);
    if (code) await p.keyboard.down(code);
    hold = code;
  }
  async function control(s, id, index = 0) {
    if (mouse) {
      await p.waitForFunction(
        ([id, index]) =>
          dengyingState().responseBoxes?.some((r) => r.id === id && (id !== 'option' || r.index === index)),
        [id, index],
        { timeout: 4000 }
      );
      const b = (await sceneState(p)).responseBoxes.find(
        (r) => r.id === id && (id !== 'option' || r.index === index)
      );
      if (!b) return;
      await click(b.x, b.y);
    } else if (id === 'previous') await p.keyboard.press('k');
    else if (id === 'leave' || id === 'resume') await p.keyboard.press('l');
    else if (id === 'option') {
      const n = s.dialogue.options.length;
      for (let j = 0; j < (index - s.dialogue.selected + n) % n; j++) await p.keyboard.press('ArrowRight');
      await p.keyboard.press('Enter');
    } else await p.keyboard.press('j');
  }
  async function inspectHistory(s) {
    const before = {
      phase: s.phase,
      actions: s.actions.length,
      poems: s.poems.length,
      line: s.dialogue.text,
      inventory: s.inventory,
      branches: s.branches
    };
    await control(s, 'previous');
    await p.waitForTimeout(75);
    let after = await sceneState(p);
    assert(after.historyDepth > 0);
    assert.equal(after.phase, before.phase);
    assert.equal(after.actions.length, before.actions);
    assert.equal(after.poems.length, before.poems);
    assert.deepEqual(after.inventory, before.inventory);
    assert.deepEqual(after.branches, before.branches);
    await photo('history');
    await control(after, 'resume');
    await p.waitForFunction(() => !dengyingState().historyDepth);
    after = await sceneState(p);
    assert.equal(after.historyDepth, 0);
    assert.equal(after.dialogue.text, before.line);
    testedHistory = true;
  }
  await p.goto(target, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.dengyingState?.().mode === 'map');
  if (key==='liangzhu') {
    await p.click('#menuToggle');await p.click('#archive');await p.click('[data-classic=liangzhu]');
  } else if (mouse) await click(1178,410);
  else await p.keyboard.press('Digit7');
  await p.waitForFunction((k) => dengyingState().key === k && dengyingState().mode === 'play', key);
  const start = Date.now();
  let lastAct = -1,
    entered = {},
    lastPoi = '',
    intentAt = 0,
    lastProgress = '',
    progressAt = start;
  while (Date.now() - start < 210000) {
    const s = await sceneState(p);
    const checkpoint = [
      s.mode,
      s.act,
      s.phase,
      s.stageAction,
      s.poemState,
      s.dialogue?.text,
      s.historyCount,
      s.gateIndex
    ].join('/');
    if (checkpoint !== lastProgress) {
      lastProgress = checkpoint;
      progressAt = Date.now();
    } else if (Date.now() - progressAt > 16500) throw Error('No progress: ' + name + ' ' + JSON.stringify(s));
    if (s.mode === 'end') {
      assert(s.seals.includes(key));
      assert.deepEqual(errs, []);
      assert(ink && testedHistory && testedLeave && firstArrival);
      assert.equal(acts.size, 3);
      assert(s.actions.length >= 9);
      if (key === 'liangzhu') {
        assert.equal(s.poems.length, 12);
        assert.equal(confirmed.size, 12);
        assert.equal(s.retries, 12);
      }
      if (key === 'baishe') {
        assert.equal(s.barriersCrossed, 3);
        assert(s.barrierRetries >= 1);
        assert.equal(s.onBoat, false);
      }
      const secs = +((Date.now() - start) / 1000).toFixed(1);
      await p.locator('#returnMap').click();
      await p.waitForFunction(() => dengyingState().mode === 'map', undefined, { timeout: 11000 });
      assert((await sceneState(p)).seals.includes(key));
      await p.reload({ waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => dengyingState().mode === 'map');
      assert((await sceneState(p)).seals.includes(key));
      await p.close();
      return {
        key,
        input,
        secs,
        acts: [...acts],
        actions: s.actions,
        answers: [...confirmed],
        retries: s.retries,
        passes: s.barriersCrossed,
        barrierRetries: s.barrierRetries,
        inventory: s.inventory,
        flags: s.branches,
        typed: ink,
        viewedHistory: testedHistory,
        resumed: testedLeave,
        noAutoTrigger: firstArrival,
        returnedToMap: true,
        sealedAfterReload: true,
        shots: [...shots],
        errors: errs
      };
    }
    if (s.mode !== 'play' || s.transition) {
      await holdDir();
      await p.waitForTimeout(60);
      continue;
    }
    if (lastAct !== s.act) {
      acts.add(s.act);
      lastAct = s.act;
      assert.equal(s.dialogue, null);
      assert.equal(s.stageAction, 'explore');
      assert(Math.abs(s.playerX - s.physicalTarget) > 110);
      if (!mouse) await p.keyboard.press('Enter');
      else await click(s.focusX, s.focusY);
      await p.waitForTimeout(90);
      assert.equal((await sceneState(p)).dialogue, null);
      await photo('entry-' + s.act);
    }
    if (s.stageAction === 'interlude') {
      await holdDir();
      await p.keyboard.press('Space');
      await p.waitForTimeout(150);
      continue;
    }
    if (s.stageAction === 'explore') {
      const delta = s.physicalTarget - s.playerX,
        poi = s.act + '/' + s.phase + '/' + s.gateIndex + '/' + s.suspended;
      if (Math.abs(delta) >= 62 && !s.canInteract) {
        if (mouse) {
          if (poi !== lastPoi || Date.now() - intentAt > 650) {
            await click(Math.max(37, Math.min(1550, s.focusX)), s.feetY + 3);
            intentAt = Date.now();
            lastPoi = poi;
          }
        } else await holdDir(delta > 0 ? 'd' : 'a');
        await p.waitForTimeout(70);
        continue;
      }
      await holdDir();
      if (!s.canInteract) {
        await p.waitForTimeout(50);
        continue;
      }
      if (!firstArrival) {
        await p.waitForTimeout(270);
        assert.equal((await sceneState(p)).dialogue, null);
        firstArrival = true;
        await photo('near-press');
      }
      if (s.phase === 'cross') {
        if (!early && s.passable) {
          await p.waitForTimeout(38);
          continue;
        }
        if (early && s.barrierRetries < 1 && s.passable) {
          await p.waitForTimeout(38);
          continue;
        }
        if (s.barrierRetries > 0 && !s.passable) {
          await p.waitForTimeout(38);
          continue;
        }
        early = true;
        await photo('fahai-barrier');
      }
      if (mouse) await click(s.focusX, s.focusY);
      else await p.keyboard.press('Enter');
      await p.waitForTimeout(50);
      continue;
    }
    await holdDir();
    if (!s.dialogue) {
      await p.waitForTimeout(45);
      continue;
    }
    const d = s.dialogue,
      label = s.act + '/' + s.phase + '/' + s.poemState;
    if (resumeCheck) {
      assert.equal(s.phase, resumeCheck.phase);
      assert.equal(d.text, resumeCheck.text);
      assert.equal(s.actions.length, resumeCheck.actions);
      assert.deepEqual(s.inventory, resumeCheck.inventory);
      resumeCheck = null;
    }
    if (trace.at(-1) !== label) trace.push(label);
    if (!testedHistory && s.historyCount > 0 && s.responseBoxes.some((r) => r.id === 'previous')) {
      await inspectHistory(s);
      continue;
    }
    if (!testedLeave && s.historyCount > 0 && s.responseBoxes.some((r) => r.id === 'leave')) {
      const before = s.actions.length,
        phase = s.phase;
      await control(s, 'leave');
      await p.waitForTimeout(80);
      const q = await sceneState(p);
      assert.equal(q.dialogue, null);
      assert(q.suspended);
      assert.equal(q.actions.length, before);
      assert.equal(q.phase, phase);
      const direction = q.playerX > 480 ? -1 : 1;
      if (mouse) await click(q.playerX - q.camera + direction * 210, q.feetY + 66);
      else await holdDir(direction < 0 ? 'a' : 'd');
      await p.waitForFunction(x => Math.abs(dengyingState().playerX-x)>156, q.playerX, {timeout:5000});
      await holdDir();
      const away = await sceneState(p);
      assert(!away.canInteract && !away.dialogue);
      if (!mouse) await p.keyboard.press('Enter');
      assert.equal((await sceneState(p)).dialogue, null);
      resumeCheck = {phase, text:d.text, actions:before, inventory:q.inventory};
      testedLeave = true;
      continue;
    }
    if (!d.ready) {
      if (d.shown > 0 && d.shown < d.total) ink = true;
      await control(s, 'next');
      await p.waitForTimeout(43);
      continue;
    }
    if (key === 'liangzhu' && s.poemState === 'paired' && d.quote) {
      const upper = d.quote.split('，')[0];
      assert(d.quote.includes(pairs[upper]));
      confirmed.add(d.quote);
      if (confirmed.size === 1) await photo('vertical-pair');
    }
    if (['identify', 'clear', 'sky'].includes(s.phase)) await photo('recognition');
    if (d.options.length > 1) {
      let i = branch;
      if (key === 'liangzhu' && (s.poemState === 'ask' || s.poemState === 'retry')) {
        // On a long hint, the question is still identified by its phase when the final line is visible.
        const quizKey = s.act + '/' + s.phase;
        const known = d.quote.split('，')[0];
        if (known) entered[quizKey] = known;
        const correct = d.options.indexOf(pairs[entered[quizKey]]);
        assert(correct >= 0, JSON.stringify(d));
        if (!wrong.has(quizKey)) {
          wrong.add(quizKey);
          i = (correct + 1) % d.options.length;
        } else {
          i = correct;
          if (wrong.size === 1) await photo('gentle-retry');
        }
      }
      await control(s, 'option', i);
    } else await control(s, 'next');
    await p.waitForTimeout(45);
  }
  throw new Error('Timeout ' + name + ' ' + JSON.stringify(await sceneState(p)) + ' visited ' + trace);
}
(async () => {
  const b = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
    headless: true
  });
  try {
    for (const key of ['liangzhu', 'wjiapo', 'baishe'].filter((k) => !only || k === only)) {
      const out = await Promise.all([rehearse(b, key, 'keys', 0), rehearse(b, key, 'pointer', 1)]);
      fs.writeFileSync(path.join(dir, 'results-' + key + '.json'), JSON.stringify(out, null, 2));
      console.log(
        key,
        out.map((r) => ({
          input: r.input,
          time: r.secs,
          actions: r.actions?.length ?? r.swaps,
          poems: r.answers?.length ?? 0,
          returned: r.returnedToMap
        }))
      );
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
