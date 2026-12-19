// node tools/verify-voice.cjs [URL] [screenshot directory]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const target=process.argv[2]||'http://127.0.0.1:8976/',dir=process.argv[3]||require('node:os').tmpdir();
async function run(browser,input){
 const touch=input!=='keyboard',tall=input==='portrait',width=tall?390:touch?844:1366,height=tall?844:touch?390:768;
 const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:target.startsWith('file:')});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,140))});
 const snap=n=>p.screenshot({path:path.join(dir,'voice-'+input+n+'.png')});
 const wait=phase=>p.waitForFunction(v=>window.dengyingState?.().phase===v,phase,{timeout:12000});
 const state=()=>p.evaluate(()=>dengyingState());
 const open=async()=>{
  await p.goto(target);
  await p.waitForFunction(()=>window.dengyingState?.().mode==='map');
  if(touch){await p.tap('#selectPlay');await p.tap('[data-play=wjiapo]');}
  else await p.keyboard.press('6');
  await p.waitForFunction(()=>window.dengyingState?.().performance);
 };
 const tap=async (x,y)=>{
   const r=await p.locator('#screen').boundingBox(),k=tall?Math.min(width/700,height*.655/900):r.width/1600;
   await p.touchscreen.tap(r.x+r.width/2+(x-800)*k,r.y+r.height/2+(y-450)*k);
 };
 try{
   await open();await wait('send-letter');await p.waitForTimeout(750);await snap(1);
   if(touch){const {x,y}=(await state()).performance.goose;await tap(x,y-48)}else await p.keyboard.press('ArrowUp');
   await wait('take-letter');if(tall){await open();await wait('take-letter');}
   await p.waitForTimeout(610);await snap(2);
   if(touch){const {x,y}=(await state()).performance.letter;await tap(x,y);}else await p.keyboard.press('ArrowRight');
   await wait('voice');await p.waitForTimeout(2050);
   if(touch)await tap(tall?630:1006,804);else await p.keyboard.press('Space');
   await p.waitForTimeout(780);await snap(3);
   const s=await state();
   assert.equal(s.performance.stance,tall?'withdraw':touch?'offer':'listen');
   assert(s.performance.voiceAt>0);assert(s.performance.heard,'aria started');console.log(input,s.performance);
   await p.waitForFunction(()=>dengyingState().phase==='answer',null,{timeout:20000});
   await p.waitForTimeout(2800);await snap(4);await p.waitForFunction(()=>dengyingState().mode==='end');
   assert((await state()).seals.includes('wjiapo'));
   assert.equal(await p.evaluate(()=>localStorage.getItem('dengying.checkpoint.v2.wjiapo')),null);
   assert.deepEqual(errors,[]);console.log(input,'ok');
 }finally{await p.close()}
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
 const results=await Promise.allSettled(['keyboard','portrait','landscape'].map(i=>run(b,i)));
 for(const r of results)if(r.status==='rejected')throw r.reason;
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
