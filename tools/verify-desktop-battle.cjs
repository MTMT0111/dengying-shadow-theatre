// node tools/verify-desktop-battle.cjs [page URL] [screenshot directory] [nezha|wukong] [keys|mouse]
// Requires Playwright and desktop Chrome. CHROME_PATH may point to its executable.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {setTimeout: delay} = require('node:timers/promises');

function getPlaywright() {
  try { return require('playwright'); } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
  }
  const cache = process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'npm-cache', '_npx');
  if (cache && fs.existsSync(cache)) {
    for (const entry of fs.readdirSync(cache)) {
      const candidate = path.join(cache, entry, 'node_modules', 'playwright');
      if (fs.existsSync(path.join(candidate, 'package.json'))) return require(candidate);
    }
  }
  throw Error('Install playwright or add it to NODE_PATH, then run this check again.');
}
const pageURL = new URL(process.argv[2] || 'http://127.0.0.1:8437/');
const opera=process.argv[4]||'nezha';
assert(['nezha','wukong'].includes(opera),'Choose nezha or wukong');
const device=process.argv[5]||'keys';
assert(['keys','mouse'].includes(device),'Choose keys or mouse');
const directory = path.resolve(process.argv[3] || path.join(os.tmpdir(), 'dengying-desktop', pageURL.hostname,opera+'-'+device));
fs.mkdirSync(directory, {recursive:true});

async function openDesktop(chromium) {
  const defaults = {win32:path.join(process.env.ProgramFiles || 'C:/Program Files','Google/Chrome/Application/chrome.exe'),
    darwin:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', linux:'google-chrome'};
  const profile = fs.mkdtempSync(path.join(os.tmpdir(),'dengying-screen-'));
  const child = spawn(process.env.CHROME_PATH || defaults[process.platform],
    ['--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check',
      '--start-maximized','about:blank'], {stdio:'ignore'});
  let failure;
  child.once('error', error => {failure=error;});
  const ended = new Promise(resolve => child.once('close',resolve));
  let browser, session;
  async function close() {
    if (session) await session.send('Browser.close').catch(()=>{});
    if (browser) await browser.close().catch(()=>{});
    if (child.exitCode===null && !child.killed) child.kill();
    await Promise.race([ended,delay(3500)]);
    const relative=path.relative(path.resolve(os.tmpdir()),path.resolve(profile));
    if (/^dengying-screen-[a-zA-Z0-9]+$/.test(relative)) {
      try { await fs.promises.rm(profile,{recursive:true,force:true,maxRetries:8,retryDelay:200}); }
      catch(error) { if(error.code!=='EPERM'&&error.code!=='EBUSY')throw error;console.warn('Chrome is releasing its temporary profile:',profile); }
    }
  }
  try {
    const portFile=path.join(profile,'DevToolsActivePort'), until=Date.now()+20000;
    while(!fs.existsSync(portFile)) {
      if(failure)throw failure;
      if(child.exitCode!==null||Date.now()>=until) throw Error('Chrome did not open a desktop debugging endpoint');
      await delay(80);
    }
    const port=fs.readFileSync(portFile,'utf8').split(/\r?\n/)[0];
    // Keep native window focus and fullscreen transitions. The automation defaults emulate focus.
    browser=await chromium.connectOverCDP('http://127.0.0.1:'+port,{noDefaults:true});
    const context=browser.contexts()[0],page=context.pages()[0] || await context.newPage();
    session=await context.newCDPSession(page);
    return {page,session,close};
  } catch(error) {await close();throw error;}
}

// This pilot only observes the same episode state that the desktop host exposes.
// Every gameplay action below is sent through the page's real keyboard handlers.
function playKeys(s, t, timers) {
  const keys = new Set(), x = s.playerX - s.camera, fire=s.key==='wukong';
  if (s.transition || s.outcome!=='active') return keys;
  function turnToward(target, distance) {
    const dx = target - x, direction = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) > distance || direction !== s.facing) keys.add(direction > 0 ? 'KeyD' : 'KeyA');
  }
  if (s.phase === 'gate') {
    turnToward(s.focusX, 95);
    if (Math.abs(s.focusX - x) < 135 && Math.floor(t * 4) % 2 === 0) keys.add('KeyJ');
    return keys;
  }
  if ((s.phase === 'counter' && s.bossPhase===2) || s.phase === 'crests') {
    const target = s.crests.find(crest => crest.alive);
    const stand = target.x - (fire?104:177), gap = Math.abs(target.x - x);
    if (Math.abs(stand - x) > 28) keys.add(stand > x ? 'KeyD' : 'KeyA');
    else if (s.facing !== 1) keys.add('KeyD');
    if (gap < (fire?198:336)) {
      if (target.high && s.lift < 5 && t >= timers.jump) {
        keys.add('KeyW');
        timers.jump = t + .54;
      }
      if (!target.high || s.lift > 67) keys.add('KeyJ');
      if (gap < 215 && s.skillCooldown === 0 && s.energy >= s.skillCost) keys.add('KeyK');
    }
    return keys;
  }
  const enemy = s.foes.filter(foe => foe.hp > 0)
    .sort((a,b) => Math.abs(a.screenX - x) - Math.abs(b.screenX - x))[0];
  if (!enemy) return keys;
  const gap=Math.abs(enemy.screenX-x),near=gap<(fire?205:339);
  turnToward(enemy.screenX, fire?105:206);
  if(near && !keys.size && Math.floor(t/2)%3===0)keys.add('KeyS');
  if (near) keys.add('KeyJ');
  if (near && t >= timers.skill && s.energy >= s.skillCost && s.skillCooldown === 0) {
    keys.add('KeyK');
    timers.skill = t + 8;
  }
  const danger=s.foes.some(e=>e.hp&&(e.charging||e.tell)&&Math.abs(e.screenX-x)<340);
  if (danger && t >= timers.dodge && s.dodgeCooldown === 0) {
    timers.warnings++;
    if(timers.warnings%2===0){keys.delete('KeyS');keys.add('KeyL');}
    else timers.unanswered++;
    timers.dodge = t + 2.6;
  }
  return keys;
}
async function stageClick(page,x,y,hold=0){
  const r=await page.locator('#screen').boundingBox();
  await page.mouse.click(r.x+r.width*x/1600,r.y+r.height*y/900,{delay:hold});
}
async function playMouse(page,s,t,timers){
  if(s.transition||s.outcome!=='active'||t<timers.tap)return;
  timers.tap=t+.76;timers.clicks++;
  const hero=s.playerX-s.camera;
  if(timers.clicks%9===0){
    timers.misses++;await stageClick(page,Math.max(110,Math.min(1490,hero+88)),753);return;
  }
  let x,y;
  if(s.phase==='gate'){x=s.focusX;y=s.focusY;}
  else if(s.phase==='crests'||s.phase==='counter'&&s.bossPhase===2){
    const crest=s.crests.find(c=>c.alive);x=crest.x;y=crest.y;
  }else{
    const foe=s.foes.filter(e=>e.hp).sort((a,b)=>Math.abs(a.screenX-hero)-Math.abs(b.screenX-hero))[0];
    if(!foe)return;
    x=foe.screenX;y=foe.centerY;
  }
  if(x<82||x>1515){await stageClick(page,x<82?140:1470,747);return;}
  const hold=s.phase==='fight'&&timers.clicks%4===0?780:0;
  await stageClick(page,x+8*Math.sin(timers.clicks),y+7*Math.cos(timers.clicks),hold);
}

async function run() {
  const { chromium } = getPlaywright();
  const {page,session,close} = await openDesktop(chromium);
  try {
    const errors = [], captures = {}, states = new Set();
    page.on('pageerror', error => errors.push(error.message));
    // Observe both the visible canvas and the offscreen plate used on 16:10 monitors.
    await page.addInitScript(() => {
      window.battleWords = new Set();
      window.curtain = {end:null,returned:null,keys:[],result:null};
      document.addEventListener('DOMContentLoaded',()=>{
        const stage=document.querySelector('#stage');
        new MutationObserver(()=>{
          if(stage.dataset.mode==='end' && window.curtain.end===null) {
            window.curtain.end=performance.now();window.curtain.result=window.dengyingState();
          }
          if(stage.dataset.mode==='map'&&window.curtain.end!==null&&window.curtain.returned===null)
            window.curtain.returned=performance.now();
        }).observe(stage,{attributes:true,attributeFilter:['data-mode']});
        addEventListener('keydown',event=>{
          if(stage.dataset.mode==='end')window.curtain.keys.push(event.code);
        },true);
      },{once:true});
      for (const method of ['fillText', 'strokeText']) {
        const draw = CanvasRenderingContext2D.prototype[method];
        CanvasRenderingContext2D.prototype[method] = function(...args) {
          if (document.getElementById('stage')?.dataset.mode === 'play') window.battleWords.add(String(args[0]));
          return draw.apply(this, args);
        };
      }
    });
    await page.goto(pageURL.href, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.dengyingState?.().mode === 'map', null, {timeout:60000});
    await page.bringToFront();
    if(device==='mouse')await stageClick(page,opera==='nezha'?1272:352,opera==='nezha'?208:217);
    else await page.keyboard.press(opera==='nezha'?'Digit2':'Digit3');
    await page.waitForFunction(() => window.dengyingState().mode === 'play' &&
      document.fullscreenElement === document.documentElement && matchMedia('(display-mode:fullscreen)').matches &&
      Math.abs(innerHeight-screen.height)<=1 && Math.abs(innerWidth-screen.width)<=1, null, {timeout:60000});
    const actualView = await page.evaluate(() => {
      const canvas=document.querySelector('canvas'),r=canvas.getBoundingClientRect();
      return {canvas:[r.width,r.height], position:[r.x,r.y], backing:[canvas.width,canvas.height],
        viewport:[innerWidth,innerHeight],monitor:[screen.width,screen.height],full:document.fullscreenElement?.tagName,
        typeface:[...document.fonts].some(font=>font.family.replaceAll('"','')==='Theatre Kai'&&font.status==='loaded')};
    });
    actualView.nativeWindow=(await session.send('Browser.getWindowForTarget')).bounds;
    assert.equal(actualView.nativeWindow.windowState,'fullscreen');
    assert.equal(actualView.full,'HTML');
    const [vw,vh]=actualView.viewport,[cw,ch]=actualView.canvas,[left,top]=actualView.position;
    const fit=Math.min(vw/16,vh/9);
    assert(Math.abs(cw-16*fit)<1&&Math.abs(ch-9*fit)<1,'the stage should fit uniformly at 16:9');
    assert(Math.abs(2*left+cw-vw)<1&&Math.abs(2*top+ch-vh)<1,'centered letterboxing');
    assert.equal(actualView.backing[0]*9,actualView.backing[1]*16);
    assert(actualView.typeface,'Theatre Kai loaded');
    console.log('Fullscreen after map selection by '+device,JSON.stringify(actualView));

    const held = new Set(), timers = {skill:3, dodge:3, jump:0,tap:0,clicks:0,misses:0,warnings:0,unanswered:0};
    async function input(keys) {
      for (const code of [...held]) if (!keys.has(code)) { await page.keyboard.up(code); held.delete(code); }
      for (const code of keys) if (!held.has(code)) { await page.keyboard.down(code); held.add(code); }
    }
    async function capture(name, s) {
      if (captures[name]) return;
      assert.equal(await page.locator('#pad:visible, #keyLegend:visible').count(), 0, 'obsolete desktop key caps');
      assert(await page.evaluate(() => document.fullscreenElement === document.documentElement));
      await page.screenshot({path:path.join(directory, name+'.jpg'), quality:93});
      captures[name] = {act:s.act+1, phase:s.phase, boss:s.bossPhase, foes:s.defeated, hp:s.hp};
      console.log(name, JSON.stringify(captures[name]));
    }
    // Deliberately meet an enemy and offer no defense. Check that there is no automatic rescue or seal.
    let s;const failureDeadline=Date.now()+110000;
    do {
      if(Date.now()>=failureDeadline)throw Error('Expected the undefended player to fall');
      s=await page.evaluate(()=>dengyingState());
      if(s.outcome==='defeat')break;
      if(s.paused){await page.bringToFront();await page.keyboard.press('KeyP');continue;}
      const hero=s.playerX-s.camera;
      const foe=s.foes.filter(f=>f.hp).sort((a,b)=>Math.abs(a.screenX-hero)-Math.abs(b.screenX-hero))[0];
      const dx=foe.screenX-hero;
      if(device==='mouse'){
        await stageClick(page,Math.max(105,Math.min(1495,foe.screenX)),754);
        await page.waitForTimeout(380);
      }else{
        await input(Math.abs(dx)>23?new Set([dx>0?'KeyD':'KeyA']):new Set());
        await page.waitForTimeout(90);
      }
    } while(true);
    await input(new Set());await page.waitForTimeout(1400);
    s=await page.evaluate(()=>dengyingState());
    assert(s.outcome==='defeat'&&s.hp===0&&s.retryReady&&!s.seals.includes(opera));
    await capture('00-defeat',s);
    if(device==='keys')await page.keyboard.press('Enter');
    else {
      const r=await page.locator('#screen').boundingBox();
      await page.mouse.click(r.x+r.width*.5,r.y+r.height*.35);
    }
    await page.waitForFunction(()=>dengyingState().mode==='play'&&dengyingState().outcome==='active'&&dengyingState().hp===100);
    s=await page.evaluate(()=>dengyingState());
    assert(s.act===0&&s.defeated===0&&s.hits===0);
    const start=Date.now();let closing=false;
    while (Date.now() - start < 220000) {
      s = await page.evaluate(() => dengyingState());
      if (s.mode !== 'play') break;
      assert.notEqual(s.outcome,'defeat','active pilot lost '+JSON.stringify(s.combat));
      if (s.paused) {
        await input(new Set());
        await page.bringToFront();
        await page.waitForFunction(()=>document.visibilityState==='visible');
        await page.keyboard.press('KeyP');
        continue;
      }
      const t = (Date.now()-start)/1000;
      states.add(s.act);
      if(s.act===2&&s.phase==='gate'&&s.transition)closing=true;
      if(device==='mouse'){if(!closing)await playMouse(page,s,t,timers);}
      else await input(closing?new Set():playKeys(s,t,timers));
      if (s.act === 0 && s.phase === 'fight' && (s.combat.power || s.hits)) await capture('01-ring',s);
      if (s.act === 1 && s.phase === 'fight' && s.foes.some(e => e.hp && e.tell)) await capture('02-tide',s);
      if (s.bossPhase === 1 && s.foes.some(e => e.boss && e.tell)) await capture('03-drums',s);
      if (s.bossPhase === 2 && s.phase === 'counter') await capture('04-double-tide',s);
      if (s.bossPhase === 3 && s.phase === 'fight') await capture('05-last-drum',s);
      if(s.outcome==='victory') await capture('06-victory',s);
      await page.waitForTimeout(device==='mouse'?145:170);
    }
    await input(new Set());
    assert(await page.evaluate(()=>window.curtain.end!==null),JSON.stringify(s));
    s=await page.evaluate(()=>window.curtain.result);
    assert.deepEqual([...states], [0,1,2]);
    assert.deepEqual(s.combat.bossForms,[1,2,3]);
    assert.equal(s.combat.defeated,15);
    assert(s.combat.seals>=4&&s.combat.seals<=8);
    assert.equal(s.combat.breaksByCrests+s.combat.breaksByHits,2);
    assert(s.combat.hits>=2,'test should include mistakes and player damage');
    assert(device==='mouse'?timers.misses>=3:timers.unanswered>=2,'several imperfect inputs');
    assert.equal(s.outcome,'victory');
    assert.equal(Object.keys(captures).length,7);
    const end = Date.now();
    // Release controls, then send no input at all during the curtain call.
    await page.waitForFunction(() => dengyingState().mode === 'map', null, {timeout:12000});
    const result = await page.evaluate(() => ({seals:dengyingState().seals, words:[...window.battleWords],
      returnKeys:window.curtain.keys, returned:(window.curtain.returned-window.curtain.end)/1000}));
    const returned=result.returned;
    assert.deepEqual(result.returnKeys,[]);
    assert(returned >= 1.85 && returned < 7, 'automatic return duration: '+returned+'s');
    assert(result.seals.includes(opera));
    for(const word of ['得胜','败阵','点击戏幕或按回车重试'])assert(result.words.includes(word),word);
    assert(result.words.some(text=>/^气血\s*0\s*\/\s*100$/.test(text)));
    assert(result.words.some(text=>text.includes(opera==='nezha'?'套潮眼':'破火印')));
    assert.deepEqual(errors,[]);
    const report = {url:pageURL.href, opera, device, deliberateMisses:timers.misses,unansweredWarnings:timers.unanswered,
      actualView, realSeconds:(end-start)/1000,
      returnSeconds:returned, combat:s.combat, verdicts:['败阵','得胜'],captures};
    fs.writeFileSync(path.join(directory,'report.json'),JSON.stringify(report,null,2));
    console.log('Passed.', JSON.stringify(report));
  } finally { await close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
