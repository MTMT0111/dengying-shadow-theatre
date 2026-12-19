// node tools/verify-ferry-tale.cjs [web/ URL] [screenshot directory]
// The phone route only uses touch input and the read-only observability API.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const target=process.argv[2]||'http://127.0.0.1:8791/web/?debug';
const dir=process.argv[3];
if(dir)fs.mkdirSync(dir,{recursive:true});

async function sail(browser,portrait){
  const width=portrait?390:844,height=portrait?844:390;
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,
    offline:target.startsWith('file:')});
  const id=portrait?'tall':'wide',errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(11500);
  const state=()=>p.evaluate(()=>window.dengyingState());
  const shot=n=>dir&&p.screenshot({path:path.join(dir,'ferry-'+id+'-'+n+'.png')});
  const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dengying.checkpoint.v1.jiehuodu')));
  const wait=v=>p.waitForFunction(name=>window.dengyingState().phase===name,v);
  const enter=async()=>{
    await p.goto(target);await p.waitForFunction(()=>window.dengyingState?.().mode==='map');
    await p.tap('#selectPlay');await p.tap('[data-play=jiehuodu]');
    await p.waitForFunction(()=>window.dengyingState().mode==='play');
  };
  const tapTarget=async()=>{
    // Match the portrait camera's actor/prop/companion bounds, or use the
    // CSS letterboxed play surface in landscape. Never write game state.
    const [x,y,hit]=await p.evaluate(portrait=>{
      const s=window.dengyingState(),r=document.querySelector('#screen').getBoundingClientRect();
      let scale=r.width/1600,left=0;
      if(portrait){
        const actor=s.cameraActor.x;
        const points=[actor,s.cameraFocus.x,s.cameraCompanion?.x??actor].map(x=>Math.min(1510,Math.max(120,x)));
        const lo=Math.min(...points)-165,hi=Math.max(...points)+165;
        const span=Math.min(1600,Math.max(560,hi-lo));
        scale=Math.min(r.width/span,r.height*.655/900);
        left=Math.max(0,Math.min(1600-r.width/scale,(hi+lo-r.width/scale)/2));
      }
      const x=r.x+(s.cameraFocus.x-left)*scale,y=r.y+r.height/2+(s.cameraFocus.y-450)*scale;
      return [x,y,document.elementFromPoint(x,y)?.id];
    },portrait);
    assert.equal(hit,'screen','control occludes '+JSON.stringify({x,y,hit}));
    await p.touchscreen.tap(x,y);
  };
  try{
    await enter();await wait('takeWick');await tapTarget();await wait('lightWick');
    for(let charge=1;charge<=3;charge++){
      await tapTarget();await p.waitForFunction(n=>dengyingState().charge===n,charge);
    }
    await wait('shareLight');await tapTarget();await wait('threadWater');
    assert.equal((await save()).act,1);await enter();await wait('threadWater');
    for(let i=0;i<6;i++){
      // A new gate can pan the portrait camera while the boat decelerates.
      if(portrait&&i)await p.waitForTimeout(1120);
      await p.waitForFunction(()=>dengyingState().wind>.60);
      await tapTarget();
      await p.waitForFunction(()=>dengyingState().caught);
      if(i===1)await shot('wind');
      await p.waitForFunction(n=>dengyingState().checkpoint===n,i+1);
      const s=await state();assert.equal(s.lanterns,i+1);assert.equal(s.bumps,0);
      if(i===2){
        await wait('reachReeds');await tapTarget();await wait('hookLantern');await shot('hook');
        await tapTarget();await wait('landLantern');await tapTarget();await wait('threadWater');
        assert((await state()).rescued);
      }
    }
    await wait('takeLight');const cp=await save();assert.equal(cp.act,2);assert.equal(cp.lights,6);
    await enter();await wait('takeLight');assert.equal((await state()).lanterns,6);await shot('bridge');
    for(let i=0;i<3;i++){
      await wait('takeLight');await tapTarget();await wait('liftToHook');await tapTarget();
      await p.waitForFunction(n=>dengyingState().lit===n,i+1);
    }
    await p.waitForFunction(()=>dengyingState().mode==='end');
    assert((await state()).seals.includes('jiehuodu'));assert.equal(await save(),null);
    assert.deepEqual(errors,[]);console.log(id,'touch cleared, 6 lights, 3 hooks, both resumes');
  }catch(e){
    await shot('error');console.error(id,e.message,errors,await state().catch(()=>null));throw e;
  }finally{await p.close()}
}
async function keyboard(browser){
  if(target.startsWith('file:'))return; // Bundled modules have no external URLs.
  const page=await browser.newPage();
  try{
    await page.goto(target);
    const report=await page.evaluate(async()=>{
      const {Ferry}=await import(new URL('./theatre-ferry.js',location.href));
      const saves=[];let done=0;
      const s=new Ferry('jiehuodu',{saveCheckpoint:c=>saves.push(c),finish:()=>done++});
      s.start();
      const tick=(n=1)=>{for(let i=0;i<n;i++)s.update(1/60)};
      function wait(test,label,steer=()=>{}){
        for(let i=0;i<60*22;i++){if(test())return;steer();tick()}
        throw Error(label+' '+JSON.stringify(s.getState()));
      }
      const press=(key='KeyJ')=>{s.key(key,true);s.key(key,false)};
      const move=(dx,dy)=>{
        s.key('ArrowRight',dx>0);s.key('ArrowLeft',dx<0);
        s.key('ArrowDown',dy>0);s.key('ArrowUp',dy<0);
      };
      const walk=()=>{
        wait(()=>Math.abs(s.playerX-s.target().x)<86,'walk',()=>move(s.target().x-s.playerX,0));
        move(0,0);tick(7);
      };
      walk();press();walk();
      for(let i=0;i<3;i++){
        wait(()=>s.heat()>.57&&s.flameBeat()!==s.lastFlame,'flare');press();
      }
      walk();press();wait(()=>s.phase==='threadWater','board');
      wait(()=>s.wind<-.68,'headwind');press();
      if(!s.flicker||s.caught)throw Error('headwind stroke should slow the boat');
      wait(()=>s.caught,'a still oar in a headwind should protect a light');
      for(let gate=0;gate<6;gate++){
        if(gate>0){wait(()=>s.wind>.42,'tailwind');press();if(!s.rush||!s.caught)throw Error('no tailwind boost')}
        wait(()=>s.checkpoint===gate+1,'gate '+gate,()=>{
          const dy=s.target().y-s.waterY;move(1,Math.abs(dy)>4?dy:0);
        });
        move(0,0);
        if(gate===2){
          wait(()=>s.atReeds(),'dock',()=>move(-1,s.target().y-s.waterY));
          move(0,0);press();
          for(const phase of ['hookLantern','landLantern']){
            if(s.phase!==phase)throw Error('expected '+phase);
            wait(()=>Math.hypot(s.target().x-s.tip.x,s.target().y-s.tip.y)<8,phase,()=>{
              const dx=s.target().x-s.tip.x,dy=s.target().y-s.tip.y;
              move(Math.abs(dx)>2?dx:0,Math.abs(dy)>2?dy:0);
            });
            move(0,0);press();
          }
        }
      }
      wait(()=>s.phase==='takeLight','bridge');
      for(let i=0;i<3;i++){
        walk();press();walk();
        move(0,-1);wait(()=>Math.abs(s.target().y-s.lampRing())<8,'raise');move(0,0);press();
      }
      wait(()=>done,'curtain');
      return {lights:s.lights,rescued:s.rescued,lit:s.lit,done,acts:saves.map(c=>c.act)};
    });
    assert.deepEqual(report,{lights:6,rescued:true,lit:3,done:1,acts:[1,2]});
    console.log('keyboard logic cleared',report);
  }finally{await page.close()}
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{
    const results=await Promise.allSettled([keyboard(b),sail(b,true),sail(b,false)]);
    for(const r of results)if(r.status==='rejected')throw r.reason;
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
