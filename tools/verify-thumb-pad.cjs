// node tools/verify-thumb-pad.cjs [web or file URL] [screenshot directory]
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const target=process.argv[2]||'http://127.0.0.1:8000/';
const dir=path.resolve(process.argv[3]||'output/playwright/触摸');
fs.mkdirSync(dir,{recursive:true});
async function controls(browser,width,height,key){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,offline:target.startsWith('file:')});
  const state=()=>p.evaluate(()=>window.dengyingState());
  const cdp=await p.context().newCDPSession(p),errors=[];
  const gesture=(kind,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints});
  const centre=async(selector,id)=>{
    const r=await p.locator(selector).boundingBox();
    assert(r.width>=43&&r.height>=43);
    return {id,x:r.x+r.width/2,y:r.y+r.height/2};
  };
  const shot=id=>p.screenshot({path:path.join(dir,key+'-'+width+'-'+id+'.png')});
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.goto(target);await p.waitForFunction(()=>window.dengyingState?.().mode==='map');
    await p.tap('#selectPlay');await p.tap('[data-play="'+key+'"]');
    await p.waitForSelector('#touchControls .steer');
    await p.waitForTimeout(540);
    assert.equal(await p.locator('#stageActions button:visible').count(),1);
    assert.equal(await p.locator('#touchControls button:visible').count(),3);
    const stick=await centre('.steer',1),attack=await centre('[data-code=KeyJ]',2);
    const pos=(x,y)=>({...stick,x:stick.x+x,y:stick.y+y});
    const before=await state();
    await gesture('Start',stick);
    await gesture('Move',pos(32,0));await p.waitForTimeout(215);
    await gesture('Start',pos(32,0),attack);
    await p.waitForFunction(()=>window.dengyingState().combat.attacks>0);
    await shot('dual');
    assert((await state()).playerX>before.playerX+20,'moving while holding attack');
    await gesture('End',attack);
    await p.waitForSelector('.steer.active');
    await gesture('Move',pos(23,-30));
    await p.waitForFunction(()=>dengyingState().lift>15);
    await gesture('End');
    await p.waitForTimeout(300);
    assert.equal(await p.locator('.steer.active,.moves .held').count(),0);
    await p.waitForFunction(()=>!dengyingState().lift);
    await gesture('Start',pos(-33,0));await p.waitForTimeout(120);
    await gesture('Cancel');await p.waitForTimeout(200);
    assert.equal(await p.locator('.steer.active').count(),0);
    // Hits can push a stationary actor back by 42 units. Compare a quiet span.
    let rest=await state();
    for(let n=0;n<3;n++){
      await p.waitForTimeout(150);
      const after=await state();
      if(rest.hits===after.hits){
        assert.equal(after.playerX,rest.playerX,'cancel should stop the stick');
        break;
      }
      assert(n<2,'need a quiet span to observe the stick');
      rest=after;
    }
    await p.tap('[data-code=KeyK]');
    await p.waitForFunction(()=>dengyingState().skillCooldown>0);
    await p.tap('[data-code=KeyL]');
    await p.waitForFunction(()=>dengyingState().dodgeCooldown>0);
    await gesture('Start',pos(27,0));
    await p.setViewportSize({width:height,height:width});
    await p.waitForTimeout(300);await gesture('End');
    assert.equal(await p.locator('.steer.active,.moves .held').count(),0);
    await p.tap('#menuToggle');
    assert((await state()).paused);
    await p.waitForSelector('#touchControls',{state:'hidden'});
    await p.locator('#rest .pause-actions button').first().tap();
    await p.waitForSelector('.steer');await shot('rotated');
    assert.deepEqual(errors,[]);
    console.log(width,height,key,'PASS dual touch, jump, cancel, skill, dodge, rotate, pause');
  }finally{await p.close();}
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{
    for(const [w,h,key] of [[390,844,'nezha'],[844,390,'wukong'],[320,568,'wukong'],[568,320,'nezha']])
      await controls(b,w,h,key);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
