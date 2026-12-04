// node tools/verify-zheng.cjs [page URL] [output directory] [keys|miss|listen|all]
// Three isolated desktop Chrome sessions use genuine input. Only the optional directory receives artifacts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function getPlaywright() {
  try { return require('playwright'); } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
  }
  const bundled = path.join(os.homedir(), '.cache', 'codex-runtimes', 'codex-primary-runtime',
    'dependencies', 'node', 'node_modules', 'playwright');
  if (fs.existsSync(path.join(bundled, 'package.json'))) return require(bundled);
  throw Error('Install playwright or expose its existing installation through NODE_PATH.');
}
const url = new URL(process.argv[2] || 'http://127.0.0.1:8437/').href;
const output = process.argv[3] ? path.resolve(process.argv[3]) : null;
const selected = process.argv[4] || 'all';
const variants = ['keys','miss','listen'];
assert(selected === 'all' || variants.includes(selected), 'Unknown test variant');
if (output) fs.mkdirSync(output, {recursive:true});

async function run(browser, variant) {
  const context = await browser.newContext({viewport:{width:1280,height:720},locale:'zh-CN'});
  try {
    const page = await context.newPage();
    const errors = [], files = new Map(), acts = new Set();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      const name = new URL(response.url()).pathname.split('/').pop();
      if (/^zheng-(a3|g4|d5)\.mp3$/.test(name)) files.set(name,response.status());
    });
    // Count genuinely scheduled audio, including notes far beyond the current video frame.
    await page.addInitScript(() => {
      window.futureZhengNotes = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(when = 0,...args) {
        if (this.buffer?.duration > 2 && this.buffer.duration < 4.25 && when > this.context.currentTime+3) {
          window.futureZhengNotes++;
        }
        return start.call(this,when,...args);
      };
    });
    const state = () => page.evaluate(() => window.dengyingState());
    const shot = name => output ? page.screenshot({path:path.join(output,variant+'-'+name+'.jpg'),quality:86}) : Promise.resolve();
    async function click(x,y) {
      const rect = await page.locator('#screen').boundingBox();
      await page.mouse.click(rect.x+x*rect.width/1600,rect.y+y*rect.height/900);
    }
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.dengyingState?.().mode === 'map');
    await page.keyboard.press('Digit5');
    await page.waitForFunction(() => dengyingState().key === 'xixiang' && dengyingState().phase === 'ready');
    assert(!(await state()).seals.includes('xixiang'), 'Test must begin without a completion stamp');
    if (variant === 'keys') await shot('ready');
    if (variant === 'listen') await page.keyboard.press('KeyK');
    else if (variant === 'miss') await click(232,376);
    else await page.keyboard.press('Enter');
    await page.waitForFunction(() => ['play','listen','audioError'].includes(dengyingState().phase));
    assert.notEqual((await state()).phase,'audioError','Samples did not decode');

    const began = Date.now(), timeout = variant === 'miss' ? 195000 : 100000;
    let result = null, failedTake = null, retried = false, paused = false, captured = false;
    let lastNote = -1, earlyStrike = false;
    while (Date.now()-began < timeout && !result) {
      const s = await state();
      acts.add(s.act);
      if (variant === 'listen' && s.phase === 'ready') {
        assert(!s.seals.includes('xixiang'));
        result = {listenOnly:true};
        break;
      }
      if (s.phase === 'result') {
        if (variant === 'miss' && !retried) {
          await shot('missed');
          assert.equal(s.passed,false);
          assert.equal(s.misses,s.total);
          assert.equal(s.accuracy,0);
          assert(s.extras >= 1);
          assert(!s.seals.includes('xixiang'));
          failedTake = {missed:s.misses,extra:s.extras,accuracy:s.accuracy};
          await page.keyboard.press('Enter');
          await page.waitForFunction(() => dengyingState().phase === 'play');
          const fresh = await state();
          assert.deepEqual([fresh.misses,fresh.extras,fresh.step],[0,0,0]);
          retried = true;
          lastNote = -1;
          continue;
        }
        assert(s.passed && s.accuracy > .88 && s.maxCombo >= 20);
        assert.equal(s.perfect+s.good+s.near+s.misses,s.total);
        assert.equal(s.audioClock,'AudioContext');
        await shot('result');
        result = {scoreSeconds:s.duration,total:s.total,perfect:s.perfect,good:s.good,near:s.near,
          missed:s.misses,extra:s.extras,accuracy:s.accuracy,longest:s.maxCombo};
        if (variant === 'keys') await page.keyboard.press('Enter');
        else await click(910,568);
        await page.waitForFunction(() => dengyingState().seals.includes('xixiang'));
        break;
      }
      if (s.phase === 'play' && variant === 'keys' && !paused && s.scoreTime > 3.6) {
        await page.keyboard.press('KeyP');
        await page.waitForFunction(() => dengyingState().paused);
        const frozen = (await state()).scoreTime;
        await page.waitForTimeout(850);
        assert.equal((await state()).scoreTime,frozen);
        await page.keyboard.press('KeyP');
        await page.waitForTimeout(100);
        const step = (await state()).scoreTime-frozen;
        assert(step >= 0 && step < .24, 'Audio and chart jumped across pause');
        paused = true;
        continue;
      }
      if (variant === 'miss' && !retried) {
        if (!earlyStrike && s.scoreTime < 1.3) {await click(535,548);earlyStrike=true;}
      } else if (s.phase === 'play' && s.nextNote && lastNote !== s.step) {
        const delta = s.scoreTime-s.nextNote.time;
        // Deliberately anticipate two notes on the keyboard take to exercise both timing grades.
        const due = variant === 'keys' && [5,10].includes(s.step) ? -.112
          : variant === 'keys' && [8,12].includes(s.step) ? -.190 : -.025;
        if (delta >= due && delta < .14) {
          const lane = s.nextNote.lane;
          if (variant === 'miss') await click(s.lanes[lane].x,s.lanes[lane].y);
          else await page.keyboard.press('Digit'+(lane+1));
          lastNote=s.step;
        }
      }
      if (!captured && s.scoreTime > 12 && variant !== 'miss') {await shot('playing');captured=true;}
      await page.waitForTimeout(10);
    }
    assert(result,'Performance timed out');
    assert.deepEqual([...acts].sort(),[0,1,2]);
    assert.deepEqual([...files.keys()].sort(),['zheng-a3.mp3','zheng-d5.mp3','zheng-g4.mp3']);
    assert([...files.values()].every(status=>status===200));
    assert.deepEqual(errors,[]);
    if (variant === 'keys') assert(paused && result.good > 0 && result.near > 0);
    if (variant === 'miss') assert(retried && failedTake);
    const scheduled = await page.evaluate(() => window.futureZhengNotes);
    assert(scheduled >= (variant === 'listen' ? 100 : 40));
    const record = {variant,url,wallSeconds:(Date.now()-began)/1000,paused,retried,failedTake,result,
      scheduledNotes:scheduled,files:Object.fromEntries(files),errors};
    if (output) fs.writeFileSync(path.join(output,variant+'.json'),JSON.stringify(record,null,2));
    return record;
  } finally {
    await context.close();
  }
}
(async () => {
  const {chromium} = getPlaywright();
  const browser = await chromium.launch({channel:'chrome',executablePath:process.env.CHROME_PATH||undefined,headless:true,
    args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  try {
    const reports = await Promise.all((selected === 'all' ? variants : [selected]).map(v=>run(browser,v)));
    console.log(JSON.stringify(reports,null,2));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
