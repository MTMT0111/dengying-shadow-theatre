// node tools/verify-duet.cjs [URL] [optional screenshot folder] [keys|touch|landscape]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=process.argv[2]||'http://127.0.0.1:8976/';
const out=process.argv[3];
async function exercise(browser,kind){
  const touch=kind!=='keys',portrait=kind==='touch';
  const p=await browser.newPage({isMobile:touch,hasTouch:touch,offline:url.startsWith('file:'),
    viewport:portrait?{width:390,height:844}:touch?{width:844,height:390}:{width:1366,height:768}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(kind,e.message.slice(0,130));});
  p.setDefaultTimeout(8000);
  const s=()=>p.evaluate(()=>dengyingState());
  const snap=async name=>{if(out)await p.screenshot({path:path.join(out,kind+'-duet-'+name+'.png')});};
  const tap=async (x,y,framed=false)=>{
    const r=await p.locator('#screen').boundingBox();
    const zoom=framed?Math.min(r.width/700,r.height*.655/900):r.width/1600;
    x=r.x+r.width/2+(x-800)*zoom;y=r.y+r.height/2+(y-450)*zoom;
    if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
  };
  const click=({x,y,w,h})=>tap(x+w/2,y+h/2);
  const button=async id=>p.tap('#mobilePanel button[data-action="'+id+'"]');
  const phase=name=>p.waitForFunction(n=>dengyingState().phase===n,name);
  const key=k=>p.keyboard.press(k);
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.dengyingState?.().mode==='map');
    await p[touch?'tap':'click']('#selectPlay');
    await p[touch?'tap':'click']('[data-preview="baishe"]');
    await p.waitForFunction(()=>dengyingState().interlude?.preview);
    await snap('rain');
    for(let n=0;n<4;n++){
      const target=(await s()).interlude.target;
      if(n===2&&kind!=='landscape'){
        if(touch)await tap(800,532,portrait);
        else await key('j');
        await p.waitForFunction(()=>dengyingState().interlude?.shared);
        await snap('share');
      }else if(touch)await tap(target.x,522,portrait);
      else await key(target.x<800?'ArrowLeft':'ArrowRight');
      await p.waitForFunction(v=>dengyingState().interlude?.count>v,n);
      if(n===1)await snap('offer');
    }
    assert.equal((await s()).interlude.shared,kind!=='landscape');
    await p.waitForFunction(()=>dengyingState().mode==='map');
    assert(!(await s()).seals.includes('baishe'));
    await key('Digit5');await phase('approach');
    const approach=async next=>{
      const st=await s();
      if(touch){
        // In portrait the stage camera frames both the person and the goal.
        const w=Math.max(560,Math.abs(st.cameraActor.x-st.cameraFocus.x)+330);
        if(portrait){
          const r=await p.locator('#screen').boundingBox();
          const scale=Math.min(r.width/w,r.height*.655/900);
          const x=r.x+r.width/2+(st.focusX-st.cameraActor.x)*scale/2;
          await p.touchscreen.tap(x,r.y+r.height/2+(st.focusY-450)*scale);
        }else await tap(st.focusX,st.focusY);
      }else{
        await p.keyboard.down('d');await p.waitForFunction(()=>dengyingState().nearTarget);
        await p.keyboard.up('d');await key('j');
      }
      await phase(next);
    };
    await approach('ready');
    await p.waitForTimeout(200);await snap('ready');
    if(portrait)await button('duet');else if(touch)await click((await s()).buttons.ready[1]);
    else{await key('ArrowRight');await key('Enter');}
    await phase('duet');await p.waitForTimeout(760);await snap('call');
    const strike=async lane=>{
      if(portrait)await button('lane-'+(lane+1));
      else if(!touch)await key('Digit'+(lane+1));
      else {const {x,y}=(await s()).lanes[lane];await tap(x,y);}
      await p.waitForTimeout(130);
    };
    const special=async id=>{
      if(portrait)await button(id);
      else if(!touch)await key('Enter');
      else await click((await s()).buttons.echo);
    };
    const waitAnswer=round=>p.waitForFunction(r=>{
      const q=dengyingState().duet;return q?.round===r&&q.stage==='answer';
    },round);
    for(let round=0;round<3;round++){
      await waitAnswer(round);
      const phrase=(await s()).duet.phrase;
      if(!round){
        await strike(4);assert.equal((await s()).duet.index,0);
        if(!touch){await special('again');await waitAnswer(0);}
      }
      for(const note of phrase.slice(0,-1))await strike(note);
      assert((await s()).duet.last);
      if(round===1)await snap('choice');
      if(kind!=='keys')await special('leave-note');else await strike(phrase.at(-1));
      assert.equal((await s()).duet.replies.length,round+1);
    }
    await phase('courtyard');
    if(portrait){
      const replies=(await s()).duet.replies;
      await p.reload();await p.waitForFunction(()=>window.dengyingState?.().mode==='map');
      await p.tap('#selectPlay');await p.tap('[data-play="xixiang"]');
      await phase('courtyard');assert.deepEqual((await s()).duet.replies,replies);
    }
    assert.equal((await s()).act,2);
    await approach('reply');
    await p.waitForTimeout(250);await snap('reply');
    for(let i=0;i<7;i++){
      if((await s()).mode==='end')break;
      if(portrait)await button('next');else await key('j');
      await p.waitForTimeout(120);
    }
    await p.waitForFunction(()=>dengyingState().mode==='end');
    assert((await s()).seals.includes('xixiang'));
    assert.deepEqual(errors,[]);
    console.log(kind,'rain, duet, ending, seal OK');
  }catch(e){await snap('failure');console.log(kind,(await s()).phase,(await s()).duet);throw e;}
  finally{await p.close();}
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  try{
    const modes=process.argv[4]?[process.argv[4]]:['keys','touch','landscape'];
    for(const kind of modes)await exercise(b,kind);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
