// Test wrap-around and the 7/7 print with fixture saves in isolated browser profiles.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=process.argv[2]||require('node:url').pathToFileURL(path.resolve('output/灯影录-手绘游卷.html')).href,out=process.argv[3]||'output/新编七折验收';
fs.mkdirSync(out,{recursive:true});
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
 for(const complete of [true,false]){
 const p=await b.newPage({viewport:{width:1366,height:768},offline:url.startsWith('file:')});p.setDefaultTimeout(12500);
 const err=[];p.on('pageerror',e=>{console.error(e.message.slice(0,220));err.push(1)});
 await p.addInitScript(complete=>{
    const keys=['wukong','wjiapo','baishe','xixiang','jiehuodu'];if(complete)keys.push('nezha');
    localStorage.setItem('dengying.seals.v1',JSON.stringify(keys));
    localStorage.setItem('dengying.checkpoint.v2.liangzhu',JSON.stringify({version:1,key:'liangzhu',edition:'paper',act:2,mask:75,route:0}));
 },complete);
 await p.goto(url);await p.waitForFunction(()=>window.dengyingState?.().mode==='map');await p.keyboard.press('4');
 await p.waitForFunction(()=>dengyingState().phase==='seek');
 const q=await p.evaluate(()=>dengyingState().gold),r=await p.locator('#screen').boundingBox();
 await p.mouse.click(r.x+r.width*q.x/1600,r.y+r.height*q.y/900);
 await p.waitForFunction(()=>dengyingState().mode==='end');
 if(complete){
  await p.click('#allPlays');await p.waitForSelector('#finalScroll button:last-child:enabled');await p.waitForTimeout(500);
  const dl=p.waitForEvent('download');await p.click('#finalScroll button:last-child');
  await (await dl).saveAs(path.join(out,'七折同台.png'));
  await p.click('#finalScroll button:first-child');await p.click('#returnMap');await p.click('#menuToggle');await p.click('#seeScroll');
  await p.waitForSelector('#finalScroll button:last-child:enabled');
 }else{
  assert(!await p.isVisible('#allPlays'));await p.click('#nextPlay');await p.waitForFunction(()=>dengyingState().key==='nezha'&&dengyingState().mode==='play');
 }
 assert.deepEqual(err,[]);console.log(complete?'Scroll saved and reopened':'Wrapped to unseen play');await p.close()
 }
}finally{await b.close()}
})().catch(e=>{console.error(String(e).slice(0,600));process.exitCode=1})
