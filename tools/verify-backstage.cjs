// Offline rehearsal, rotation, still and short film export. No camera or microphone access.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=process.argv[2]||require('node:url').pathToFileURL(path.resolve('output/灯影录-手绘游卷.html')).href;
const out=process.argv[3]||'output/新编七折验收';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome'});try{
 for(const touch of [true,false]){
 const w=touch?390:1366,h=touch?844:768,tag=touch?'phone':'desk';
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,offline:url.startsWith('file:')});
 const err=[];
 const click=async s=>touch?p.tap(s):p.click(s);
 const snap=async n=>{await p.waitForTimeout(370);await p.screenshot({path:path.join(out,tag+'-'+n+'.png')})};
 const save=async(s,filename)=>{let download=p.waitForEvent('download');await click(s);const f=await download;await f.saveAs(path.join(out,tag+'-'+filename));};
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>{console.log(e.message.slice(0,160));err.push(e.message.slice(0,120))});
 try{
 for(const name of (touch?['liangzhu','nezha','wukong','baishe','wjiapo','xixiang','jiehuodu']:['liangzhu'])){
  await p.goto(url);await p.waitForFunction(()=>window.dengyingState?.().mode==='map');
  await click('#selectPlay');await click('[data-play="'+name+'"]');await p.waitForFunction(()=>dengyingState().mode==='play');
  await click('#menuToggle');await click('#stageStudio');await p.waitForSelector('#studio[open]');await snap(name+'-work');
  if(name==='liangzhu'){
    await click('#folioOpen');await snap('notes');assert(await p.isVisible('#folio'));await click('#folioOpen');
    await click('#mirrorRod');await click('#swapLight');await snap('silhouette');
    await click('#swapLight');await click('#filmRod');
    if(touch){
       await p.touchscreen.tap(92,334);await p.waitForTimeout(480);await p.touchscreen.tap(215,514);
    }else{
       await p.mouse.move(831,363);await p.mouse.down();await p.mouse.move(593,216,{steps:30});await p.mouse.up();
       await p.keyboard.down('KeyD');await p.waitForTimeout(620);await p.keyboard.up('KeyD');
    }
    await click('#mirrorRod');await p.waitForTimeout(370);
    await save('#photoRod','picture.png');
    await p.waitForSelector('#takeFilm:visible');await save('#takeFilm','motion.webm');
    assert(fs.statSync(path.join(out,tag+'-motion.webm')).size>12000);
    if(touch){await p.setViewportSize({width:844,height:390});await snap('rotated');assert(await p.evaluate(()=>{const v=document.querySelector('#workbench');return v.width>v.height&&v.clientHeight===innerHeight}));await p.setViewportSize({width:w,height:h});}
  }
  await click('#studioClose');await p.waitForFunction(()=>!document.querySelector('#studio').open);
  assert.equal((await p.evaluate(()=>dengyingState())).paused,true);
  await click('.pause-actions button:first-child');await p.waitForFunction(()=>!dengyingState().paused);
  assert.deepEqual(err,[]);console.log(tag,name,'OK');
 }
 }catch(e){await snap('failed');throw e}finally{await p.close()}
 }
 }finally{await b.close()}
})().catch(e=>{console.error(String(e).slice(0,800));process.exitCode=1})
