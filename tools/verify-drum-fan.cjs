// node tools/verify-drum-fan.cjs http://127.0.0.1:8976/
// The scene pilot uses only its public controls and reads back getState.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const target=new URL(process.argv[2]||'http://127.0.0.1:8976/');
target.searchParams.set('debug','1');
const directory=path.resolve(process.argv[3]||'output/playwright/武场');
fs.mkdirSync(directory,{recursive:true});

async function play({key,coarse}){
  const {Battle}=await import('./theatre-battles.js');
  const sounds=[];
  const b=new Battle(key,{sfx:s=>sounds.push(s)});
  b.start();
  let timer=0,prior='',phases=[],taps=0,misses=0;
  for(let i=0;i<7600&&!b.done;i++){
    const state=b.getState(),player=state.playerX-state.camera,held=new Set();
    if(state.phase==='defeat')throw new Error('Defeat '+JSON.stringify(state));
    if(!state.transition){
      if(state.passage){
        const p=state.passage,id=state.act+'-'+p.step;
        if(!phases.includes(p.kind))phases.push(p.kind);
        if(!p.playing&&b.age>.55){
          const wrong=prior!==id&&p.step===0;
          if(wrong||p.now){
            prior=id;
            const dir=wrong?-p.dir:p.dir;
            if(wrong)misses++;
            if(coarse){
              const x=p.dir?800+dir*300:state.focusX;
              const from=p.kind==='wind'?800:x;
              b.press(from,450);b.move(x,450);b.release(x,450);
            }else held.add(p.dir?dir>0?'ArrowRight':'ArrowLeft':'KeyJ');
          }
        }
      }else if(state.phase==='gate'){
        if(coarse){b.press(state.focusX,state.focusY);b.release(state.focusX,state.focusY);}
        else if(Math.abs(state.focusX-player)>108)held.add('KeyD');
        else if(i%2)held.add('KeyJ');
      }else {
        const foe=state.foes.filter(e=>e.hp).sort((a,b)=>Math.abs(a.screenX-player)-Math.abs(b.screenX-player))[0];
        if(!foe)throw new Error('No target '+state.phase);
        const d=foe.screenX-player;
        if(coarse){
          if(timer<=0){b.press(foe.screenX,foe.centerY);timer=.82;taps++;}
          if(timer<.1)b.release(foe.screenX,foe.centerY);
          timer-=.04;
        }else{
          const gap=Math.abs(d);
          if(gap>(key==='nezha'?206:104)||Math.sign(d)!==b.face)held.add(d<0?'KeyA':'KeyD');
          if(gap<(key==='nezha'?338:197)){
            held.add('KeyJ');
            if(state.skillState==='ready')held.add('KeyK');
          }
        }
      }
    }
    b.update(.04,held);
  }
  const state=b.getState();
  if(!state.done)throw new Error('Pilot stuck '+JSON.stringify(state));
  return {combat:state.combat,hp:state.hp,phases,misses,taps,clock:b.time,sounds:sounds.length};
}

async function test(browser,key,width,height){
  const touch=width<1000;
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
  const errors=[];
  const state=()=>p.evaluate(()=>dengyingState());
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  p.setDefaultTimeout(30000);
  try{
    await p.goto(target.href);await p.waitForFunction(()=>window.dengyingState?.().mode==='map');
    const pilot=await p.evaluate(play,{key,coarse:touch});
    assert.deepEqual(pilot.phases,key==='nezha'?['drum']:['wind','fans','embers']);
    assert.equal(pilot.combat.defeated,15);assert.deepEqual(pilot.combat.bossForms,[1,2,3]);
    if(key==='nezha')assert.equal(pilot.combat.onBeat,4);
    else {assert.equal(pilot.combat.borrowedWind,4);assert.equal(pilot.combat.roadSaved,2);}
    console.log('Pilot',key,width,pilot);
    if(touch){await p.tap('#selectPlay');await p.tap('[data-play="'+key+'"]');}
    else await p.keyboard.press(key==='nezha'?'Digit2':'Digit3');
    await p.waitForFunction(()=>window.__dengyingScene?.phase==='fight');
    for(let act=0;act<(key==='nezha'?2:3);act++){
      // Enter the same beat directly to exercise real canvas and button events.
      await p.evaluate(act=>{
        const b=window.__dengyingScene;b.act=act;b.begin();b.foes.forEach(e=>e.hp=0);b.startCrests();
      },act);
      await p.waitForTimeout(720);
      await p.screenshot({path:path.join(directory,key+'-'+act+'-'+width+'.png')});
      if(touch)assert(!await p.isVisible('#touchControls'));
      for(let i=0;i<2;i++){
        await p.waitForFunction(i=>dengyingState().passage?.step===i&&dengyingState().passage.now,i);
        const s=await state(),dir=s.passage.dir;
        if(!touch)await p.keyboard.press(dir?dir>0?'ArrowRight':'ArrowLeft':'KeyJ');
        else {
          const rect=await p.locator('#screen').boundingBox(),portrait=width<height;
          const scale=portrait?Math.min(rect.width/1278,rect.height*.655/900):rect.width/1600;
          const x=rect.x+rect.width/2+(s.focusX-800)*scale;
          const y=rect.y+rect.height/2+(s.focusY-450)*(portrait?scale:rect.height/900);
          if(dir&&s.passage.kind!=='fans'){
            const cdp=await p.context().newCDPSession(p);
            const swipe=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
            await swipe('touchStart',[{x:rect.x+rect.width/2,y,id:1}]);
            await swipe('touchMove',[{x,y,id:1}]);
            await swipe('touchEnd',[]);await cdp.detach();
          }else await p.touchscreen.tap(x,y);
        }
        await p.waitForFunction(i=>dengyingState().passage?.step===i+1,i);
      }
      await p.waitForFunction(()=>dengyingState().phase==='fight'&&dengyingState().wave===1);
      if(touch)await p.waitForSelector('#touchControls .steer');
    }
    assert.deepEqual(errors,[]);console.log(key,width,'passed real inputs');
  }finally{await p.close();}
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try{
    for(const [key,w,h] of [['nezha',390,844],['wukong',844,390],['nezha',1366,768],['wukong',1366,768]])
      await test(b,key,w,h);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
