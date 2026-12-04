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
const accepted = ['悠悠我心', '鼓瑟吹笙', '杨柳依依', '报之以琼瑶', '与子偕老'];
const state = (p) => p.evaluate(() => window.dengyingState());
async function run(browser, key, mode, alt = 0) {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 810 },
    locale: 'zh-CN',
    deviceScaleFactor: 1
  });
  const err = [];
  p.on('pageerror', (e) => err.push(String(e)));
  await p.goto(target);
  await p.waitForFunction(() => window.dengyingState?.().mode === 'map');
  if (mode === 'pointer') {
    const marks = { liangzhu: [1184, 633], wjiapo: [258, 441], baishe: [1341, 448] };
    await p.mouse.click(marks[key][0] * 0.9, marks[key][1] * 0.9);
  } else await p.keyboard.press({ liangzhu: 'Digit4', wjiapo: 'Digit6', baishe: 'Digit7' }[key]);
  await p.waitForFunction((k) => dengyingState().mode === 'play' && dengyingState().key === k, key);
  await p.waitForFunction(() => dengyingState().responseBoxes?.length);
  const started = Date.now(),
    snaps = new Set(),
    phases = [],
    answers = [],
    ending = [],
    bad = new Set();
  let walking = false,
    events = 0,
    misfire = false;
  const suffix = key + '-' + mode + '-' + alt;
  async function snap(name) {
    if (snaps.has(name)) return;
    snaps.add(name);
    await p.screenshot({ path: path.join(dir, suffix + '-' + name + '.jpg'), type: 'jpeg', quality: 90 });
  }
  async function select(i, s) {
    if (mode === 'pointer') {
      const box = s.responseBoxes[i];
      if (!box) return;
      await p.mouse.click(box.x * 0.9, box.y * 0.9);
    } else {
      // The host receives only directional key events and J/Space; no scene mutations.
      for (let j = 0; j < (i - s.dialogue.selected + s.dialogue.options.length) % s.dialogue.options.length; j++)
        await p.keyboard.press('ArrowRight');
      await p.keyboard.press(events % 2 ? 'j' : 'Space');
    }
    events++;
  }
  while (Date.now() - started < 117000) {
    const s = await state(p);
    if (s.mode === 'end') {
      assert(s.seals.includes(key));
      assert.deepEqual(err, []);
      if (key === 'liangzhu') {
        assert.equal(s.poems.length, 5);
        assert.equal(s.retries, 5);
        assert.equal(answers.length, 5);
      }
      if (key === 'baishe') {
        assert.equal(s.barriersCrossed, 3);
        assert(s.barrierRetries >= 1);
        assert(!s.onBoat);
      }
      if (key === 'wjiapo') assert.equal(s.branches.home, alt ? 'warm' : 'account');
      const time = +((Date.now() - started) / 1000).toFixed(1);
      await p.waitForFunction(() => dengyingState().mode === 'map', undefined, { timeout: 9000 });
      assert((await state(p)).seals.includes(key));
      await p.close();
      return {
        key,
        mode,
        alt,
        time,
        returnedToMap: true,
        events,
        phases,
        answers,
        branches: s.branches,
        passed: s.barriersCrossed,
        barrierRetries: s.barrierRetries,
        retries: s.retries,
        ending,
        snaps: [...snaps],
        errors: err
      };
    }
    if (s.mode !== 'play' || s.transition || !s.responseBoxes?.length) {
      await p.waitForTimeout(40);
      continue;
    }
    const label = s.act + '/' + s.phase + '/' + s.poemState;
    if (phases.at(-1) !== label) phases.push(label);
    if (s.phase === 'start' && s.act === 0) await snap('01-opening');
    if (key === 'wjiapo' && s.phase === 'night') await snap('02-confident');
    if (key === 'baishe' && s.phase === 'cross') await snap('02-cross');
    if ((s.phase === 'sky' || s.phase === 'home' || s.phase === 'after') && s.act === 2) {
      await p.waitForTimeout(key === 'liangzhu' ? 1200 : 270);
      await snap('04-end');
      if (ending.at(-1) !== s.dialogue.text) ending.push(s.dialogue.text);
    }
    if (s.stageAction === 'verse') {
      const verse = s.poems.length;
      if (s.poemState === 'paired') {
        const full = s.dialogue.quote;
        assert(full.includes(accepted[verse - 1]));
        assert(s.dialogue.source.includes('诗经'));
        if (!answers.includes(full)) answers.push(full);
        if (verse === 1) await snap('03-paired');
        await select(0, s);
      } else {
        const correct = s.dialogue.options.indexOf(accepted[verse]);
        assert(correct >= 0);
        if (!bad.has(verse)) {
          bad.add(verse);
          await select((correct + 1) % 3, s);
        } else {
          assert.equal(s.poemState, 'retry');
          if (verse === 0) await snap('02-retry');
          await select(correct, s);
        }
      }
    } else if (s.stageAction === 'walk' || s.stageAction === 'barrier') {
      const reach = Math.abs(s.playerX - s.physicalTarget);
      if (mode === 'keys' && reach >= 60) {
        if (!walking) {
          await p.keyboard.down('d');
          walking = true;
        }
        await p.waitForTimeout(65);
        continue;
      }
      if (walking) {
        await p.keyboard.up('d');
        walking = false;
      }
      if (s.stageAction === 'barrier') {
        // Deliberately make one early crossing then wait for the opportunity.
        if (!misfire && reach < 64) {
          if (s.passable) {
            await p.waitForTimeout(48);
            continue;
          }
          misfire = true;
        } else if (misfire && s.barrierRetries < 1 && s.passable) {
          await p.waitForTimeout(40);
          continue;
        } else if (s.barrierRetries >= 1 && !s.passable) {
          await p.waitForTimeout(44);
          continue;
        }
      }
      if (mode === 'pointer' && (s.stageAction === 'walk' || reach > 67)) {
        // Click within the actual painted object or the first curtain of golden light.
        await p.mouse.click(s.focusX * 0.9, s.focusY * 0.9);
        events++;
        await p.waitForTimeout(140);
      } else await select(0, s);
    } else {
      const i = s.dialogue.options.length > 1 ? alt : 0;
      await select(i, s);
    }
    await p.waitForTimeout(45);
  }
  throw Error(key + ' ' + mode + ' timeout: ' + JSON.stringify(await state(p)));
}
(async () => {
  const b = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
    headless: true
  });
  try {
    const roster = [
      ['liangzhu', 'keys', 0],
      ['wjiapo', 'keys', 0],
      ['baishe', 'keys', 0],
      ['liangzhu', 'pointer', 1],
      ['wjiapo', 'pointer', 1],
      ['baishe', 'pointer', 1]
    ];
    const results = [];
    for (const args of roster.filter((a) => !only || only === a[0] || only === a[1])) {
      const r = await run(b, ...args);
      results.push(r);
      console.log(r.key, r.mode, r.time, r.events, JSON.stringify(r.branches));
      fs.writeFileSync(path.join(dir, 'results-' + (only || 'all') + '.json'), JSON.stringify(results, null, 2));
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
