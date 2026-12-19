// Run against web/ or a file URL. Drives real browser pointer input in scene coordinates.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8969/';
const out=path.resolve(process.argv[3]||'output/playwright/剪影操偶');
fs.mkdirSync(out,{recursive:true});
async function check(browser,touch){
  const capture=!!process.env.FILM&&!touch;
  const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1600,height:900},
    hasTouch:touch,isMobile:touch,offline:base.startsWith('file:'),
    ...(capture?{recordVideo:{dir:out,size:{width:1600,height:900}}}:{})});
  const errors=[],prefix=touch?'竖屏':'实机';
  p.on('pageerror',e=>errors.push(e.message.slice(0,200)));p.setDefaultTimeout(14000);
  const state=()=>p.evaluate(()=>window.dengyingState?.());
  const shot=title=>p.screenshot({path:path.join(out,prefix+'-'+title+'.png')});
  const wait=ms=>p.waitForTimeout(ms);
  const until=phase=>p.waitForFunction(phase=>window.dengyingState?.().phase===phase,phase);
  try{
    await p.goto(base);await p.waitForFunction(()=>window.dengyingState?.().mode==='map');
    if(touch){await p.tap('#selectPlay');await p.tap('[data-play="jiehuodu"]');}else await p.keyboard.press('1');
    await until('takeWick');await wait(690);await shot('01渡口');
    const box=await p.locator('#screen').boundingBox();
    const cdp=await p.context().newCDPSession(p);
    const emit=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
    const release=()=>touch?emit('touchEnd'):p.mouse.up();
    async function guide(){
      await wait(430);
      const s=await state(),{hand,focusX,focusY}=s;
      const ends=[s.cameraActor.x,s.cameraFocus.x,s.cameraCompanion.x];
      const a=Math.min(...ends),b=Math.max(...ends);
      const scale=touch?Math.min(box.height*.655/900,box.width/Math.max(560,b-a+330)):box.width/1600;
      const left=touch?Math.max(0,Math.min(1600-box.width/scale,(a+b-box.width/scale)/2)):0;
      const pos=(x,y)=>[box.x+(x-left)*scale,box.y+box.height/2+(y-450)*scale];
      const at=pos(hand.x,hand.y);
      if(touch)await emit('touchStart',...at);
      else {await p.mouse.move(...at);await p.mouse.down();}
      await wait(75);assert((await state()).gripping,'Wrist must respond to the pointer');
      const count=capture?42:10;
      for(let i=1;i<=count;i++){
        const q=i/count, next=pos(hand.x+(focusX-hand.x)*q,hand.y+(focusY-hand.y)*q-55*Math.sin(q*Math.PI));
        if(touch)await emit('touchMove',...next);else await p.mouse.move(...next);
        if(capture)await wait(22);
      }
    }
    await guide();await p.waitForFunction(()=>window.dengyingState().aligned);await wait(180);
    await shot('02取芯');await release();await until('lightWick');
    await guide();await p.waitForFunction(()=>window.dengyingState().charge>=1);await shot('03点火');
    await until('shareLight');await release();assert.equal((await state()).charge,3);
    await guide();await p.waitForFunction(()=>window.dengyingState().aligned);await wait(210);
    await shot('04传灯');await release();await until('threadWater');
    await p.keyboard.down('d');await wait(780);await p.keyboard.press('j');
    await wait(570);await shot('05行舟');await p.keyboard.up('d');
    console.log(prefix,'take, three flares, handoff and paddle passed',errors);
    assert.deepEqual(errors,[]);
  }catch(e){
    await shot('检查');console.error(await state(),errors);throw e;
  }finally{
    await p.close();if(capture)await p.video().saveAs(path.join(out,'take.webm'));
  }
}
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{
  await check(browser,false);if(!process.env.FILM)await check(browser,true);
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
