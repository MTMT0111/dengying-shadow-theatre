// Run after python tools/build_lantern_offline.py, with the web/ server running.
// node tools/verify-lantern.cjs http://127.0.0.1:8947/
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const web=process.argv[2]||'http://127.0.0.1:8947/';
const offline=pathToFileURL(path.resolve('output/灯影录-手绘游卷.html')).href;
const out=path.resolve(process.argv[3]||'output/playwright/灯影录-手绘游卷');
fs.mkdirSync(out,{recursive:true});
const ready=(p,mode,key)=>p.waitForFunction(([mode,key])=>{
  const g=window.dengyingState?.();
  return g?.mode===mode && (!key || g.key===key);
},[mode,key]);
const shot=async (p,name)=>{
  await p.waitForTimeout(550);
  await p.screenshot({path:path.join(out,name+'.png')});
};
const back=async p=>{
  await p.keyboard.press('Backspace');
  await p.locator('.pause-actions button').last().click();
  await ready(p,'map');
};
async function checkFile(browser,phone){
  const errors=[],requests=[],sounded=[];
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1600,height:900},
    hasTouch:phone,isMobile:phone,offline:true});
  page.setDefaultTimeout(12500);
  page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
  page.on('request',r=>{if(!r.url().startsWith('data:')&&r.url()!==offline)requests.push(r.url().slice(0,160));});
  await page.exposeFunction('noteDuration',d=>sounded.push(d));
  await page.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer)window.noteDuration(this.buffer.duration);
      return start.apply(this,args);
    };
  });
  const prefix=phone?'竖屏':'离线';
  await page.goto(offline);await ready(page,'map');
  await shot(page,prefix+'-山水戏图');
  const state=()=>page.evaluate(()=>window.dengyingState());
  assert.equal((await state()).featured,'nezha');
  if(phone)await page.tap('#viewArt');else await page.keyboard.press('v');
  await page.waitForSelector('#mapActions',{state:'hidden'});
  await shot(page,prefix+'-赏画');
  if(phone)await page.touchscreen.tap(194,404);
  else{
    await page.mouse.move(1190,516);
    await page.mouse.down();
    await page.mouse.move(1420,527,{steps:12});
    await page.mouse.up();
    assert.equal((await state()).viewing,true,'Drawing ripples must not enter a play');
    await page.keyboard.press('Escape');
  }
  assert.equal((await state()).viewing,false);
  for(const play of ['wukong','xixiang']){
    if(phone)await page.touchscreen.tap(318,484);else await page.mouse.click(932,516);
    assert.equal((await state()).featured,play);
  }
  await page.click('#startFirst');await ready(page,'play','xixiang');
  if(!phone){
    const seat=await state();
    await page.mouse.click(seat.focusX,seat.focusY);
    await page.waitForFunction(()=>window.dengyingState().trialRail);
    const {x,y,w,h}=(await state()).trialRail;
    await page.mouse.move(x+w*.1,y+h*.5);
    await page.mouse.down();
    await page.mouse.move(x+w*.9,y+h*.5,{steps:16});
    await page.mouse.up();
    const trial=await state();
    assert.equal(trial.trialCount,5);
    assert(trial.swallows);
    assert.equal(trial.scoreTime,0);
  }
  await back(page);
  await page.click('#hearAria');
  await page.waitForSelector('#hearAria[aria-pressed=true]');
  await page.waitForTimeout(950);
  await shot(page,prefix+'-听戏');
  assert(sounded.some(n=>Math.abs(n-13.5)<.12),'Recorded aria should start');
  await page.click('#hearAria');
  await page.waitForSelector('#hearAria[aria-pressed=false]');
  if(phone){
    await page.tap('#selectPlay');await page.tap('[data-play="jiehuodu"]');await ready(page,'play','jiehuodu');
    await shot(page,'竖屏-渡口');
    // Tap on the visible wick rack, without reading a debug hit box.
    await page.touchscreen.tap(320,488);
    await page.waitForFunction(()=>window.dengyingState().phase==='lightWick');
    const switchLanguage=async()=>{
      await page.tap('#menuToggle');
      await page.locator('.extra-tool').first().tap();
      await page.locator('#rest .pause-actions button').first().tap();
    };
    await switchLanguage();
    await page.waitForFunction(()=>/brazier|fire/i.test(document.querySelector('#touchObjective').innerText));
    await switchLanguage();
    await back(page);
    await page.tap('#selectPlay');
    await shot(page,'竖屏-戏单');
    await page.tap('[data-play="nezha"]');await ready(page,'play','nezha');
    await shot(page,'竖屏-哪吒');
    await page.tap('#touchControls [data-code="KeyJ"]');
    await page.setViewportSize({width:844,height:390});
    await shot(page,'横屏-哪吒');
    await page.setViewportSize({width:390,height:844});
    await page.waitForSelector('#touchControls .vitality:visible');
    assert.equal(await page.isVisible('#touchObjective'),false);
    assert.equal(await page.locator('#stageActions button:visible').count(),1);
  }else{
    await page.click('.lang-toggle');await page.click('#selectPlay');
    await shot(page,'离线-英文戏单');
    await page.keyboard.press('Escape');await page.click('.lang-toggle');
    const plays=['jiehuodu','nezha','wukong','liangzhu','xixiang','wjiapo','baishe'];
    for(const [i,[x,y]] of [[692,628],[1034,152],[565,149],[1029,676],[583,722],[393,413],[1178,410]].entries()){
      await page.mouse.move(x,y);
      await page.waitForFunction(i=>window.dengyingState().hovered===i,i);
      await page.waitForTimeout(420);
      await page.mouse.click(x,y);await ready(page,'play',plays[i]);
      if(i===0)await shot(page,'离线-借火渡');
      await back(page);
    }
    await page.click('#selectPlay');await shot(page,'离线-七折戏单');
    assert.equal(await page.locator('.play-ticket img').evaluateAll(imgs=>imgs.filter(m=>m.naturalWidth).length),7);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log(prefix,'OK', {externalRequests:requests.length,errors:errors.length,aria:true});
  await page.close();
}

async function checkFailure(browser){
  const page=await browser.newPage();
  page.setDefaultTimeout(9000);
  let retries=0,low=false;
  await page.route('**/sea-turtle.webp',r=>{retries++;return r.abort();});
  page.on('response',r=>{if(r.url().endsWith('sea-turtle-small.webp')&&r.ok())low=true;});
  await page.goto(web);await ready(page,'map');
  await page.keyboard.press('2');await ready(page,'play','nezha');
  assert(retries>=2 && low,'Failed large image should retry and use the matching small plate');
  await back(page);
  await page.route('**/liangzhu-bg-1.webp',r=>r.abort());
  await page.keyboard.press('4');await page.waitForSelector('#retry');
  await page.click('#backFromLoad');await ready(page,'map');
  await page.unroute('**/liangzhu-bg-1.webp');
  await page.keyboard.press('4');await ready(page,'play','liangzhu');
  console.log('Loading recovery OK',{retries,low});
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    await checkFile(browser,false);
    await checkFile(browser,true);
    await checkFailure(browser);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
