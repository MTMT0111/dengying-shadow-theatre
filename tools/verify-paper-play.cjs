// node tools/verify-paper-play.cjs [page URL] [output directory]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const url=process.argv[2]||'http://127.0.0.1:8791/web/',out=process.argv[3]||'output/新编七折验收';
fs.mkdirSync(out,{recursive:true});
async function play(b,w,h,route,touch){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,offline:url.startsWith('file:')});
 const prefix=w+'-',err=[];
 p.on('pageerror',e=>{console.error(prefix,e.message.slice(0,180));err.push(e.message.slice(0,140))});
 const goto=async()=>{await p.goto(url);await p.waitForFunction(()=>window.dengyingState?.().mode==='map')};
 const snap=async n=>{await p.waitForTimeout(300);await p.screenshot({path:path.join(out,prefix+n+'.png')})};
 const state=()=>p.evaluate(()=>dengyingState()),wait=phase=>p.waitForFunction(x=>dengyingState().phase===x,phase);
 p.setDefaultTimeout(14500);
 const pos=async(x,y)=>p.evaluate(([x,y])=>{
   const r=document.querySelector('#screen').getBoundingClientRect(),portrait=matchMedia('(pointer:coarse) and (orientation:portrait)').matches;
   const s=portrait?Math.min(r.width/746,r.height*.655/900):r.width/1600;
   return [r.x+r.width/2+(x-800)*s,r.y+r.height/2+(y-450)*s];
 },[x,y]);
 const tap=async(x,y)=>touch?p.touchscreen.tap(...await pos(x,y)):p.mouse.click(...await pos(x,y));
 const open=async()=>{
  if(touch){await p.tap('#selectPlay');await p.tap('[data-play="liangzhu"]')}else await p.keyboard.press('4')
 };
 try{
 await goto();await open();await wait('cut');await snap('cut');
 const old=(await state()).mask;
 await tap(578,810);await p.waitForTimeout(580);await snap('fold');
 const s=h>w?1.09:1.32;
 await tap(800+(198-129)*s,390-85*s);
 assert.equal((await state()).mask,old^2);
 await tap(783,810);assert.equal((await state()).mask,old);
 await tap(800+(198-129)*s,390-85*s);
 await tap(578,810);await p.waitForTimeout(500);await tap(1010,810);
 await wait('offer');await snap('offer');
 if(!touch){
   await goto();await open();await wait('offer');assert.equal((await state()).mask,old^2);
   await p.mouse.move(...await pos(857,474));await p.mouse.down();await p.mouse.move(...await pos(805,322),{steps:8});await p.mouse.up();
 }else{let q=(await state()).pins[route];await tap(q.x,q.y)}
 await wait('farewell');assert.equal((await state()).route,route);await p.waitForTimeout(700);await snap('give');
 await wait('remember');await snap('remember');await tap(944,810);await wait('seek');
 await p.waitForTimeout(720);await snap('seek');let q=(await state()).decoy;await tap(q.x,q.y);await p.waitForTimeout(960);
 assert.equal((await state()).joined,false);q=(await state()).gold;await tap(q.x,q.y);await wait('together');await p.waitForTimeout(1950);await snap('wings');
 await p.waitForFunction(()=>dengyingState().mode==='end');await snap('end');
 assert((await state()).seals.includes('liangzhu'));assert.deepEqual(err,[]);
 if(await p.isVisible('#printWings')){
   await p.evaluate(()=>{window.print=()=>{}});
   await p.click('#printWings');await p.emulateMedia({media:'print'});
   await p.pdf({path:path.join(out,prefix+'sheet.pdf'),preferCSSPageSize:true});
   await p.emulateMedia({media:'screen'});
   const download=p.waitForEvent('download');await p.click('#saveStill');const file=await download;
   await file.saveAs(path.join(out,prefix+'still.png'));
 }
 await p.click('#returnMap');await p.waitForFunction(()=>dengyingState().mode==='map');
 await p.click('#menuToggle');await p.click('#archive');await p.click('[data-classic="liangzhu"]');await p.waitForFunction(()=>dengyingState().mode==='play');
 assert((await state()).classic);console.log(prefix,'pass');
 }catch(e){await snap('fail');console.log(prefix,JSON.stringify(await state().catch(()=>null)).slice(0,620));throw e}finally{await p.close()}
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const results=await Promise.allSettled([[1366,768,1,false],[390,844,0,true],[844,390,2,true]].map(a=>play(b,...a)));
for(const r of results)if(r.status==='rejected'){console.error(String(r.reason).slice(0,580));process.exitCode=1}
}finally{await b.close()}})()
