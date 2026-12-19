// node tools/verify-interludes.cjs [server or offline file URL] [screenshot directory] [mouse|touch|keys]
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), path=require('node:path');
const plays=['wjiapo','liangzhu','baishe'];
async function perform(page,key,device='mouse',shot=async()=>{}){
  const touch=device==='touch',keys=device==='keys';
  const cdp=touch?await page.context().newCDPSession(page):null;
  const box=await page.locator('#screen').boundingBox();
  const scale=touch?Math.min(box.width/700,box.height*.655/900):box.width/1600;
  const point=async(type,x,y,steps=1)=>{
    x=box.x+box.width/2+(x-800)*scale;
    y=box.y+box.height/2+(y-450)*scale;
    if(touch)return cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y,id:1}]});
    if(type==='End')return page.mouse.up();
    await page.mouse.move(x,y,{steps});
    if(type==='Start')await page.mouse.down();
  };
  const state=()=>page.evaluate(()=>window.dengyingState().interlude);
  const wait=ms=>page.waitForTimeout(ms);
  const deadline=Date.now()+27000;
  let down=false,previous=-1;
  for(;;){
    assert(Date.now()<deadline,'Timed out on '+key);
    const s=await state();
    assert(s&&s.preview,key+' disappeared before completion');
    if(!s.target){
      assert.equal(s.total,s.count);
      await shot('done');break;
    }
    const {x,y}=s.target;
    if(s.count!==previous){
      previous=s.count;
      await shot('hit'+s.count);
    }
    if(key==='wjiapo'){
      if(keys)await page.keyboard.press(x<800?'ArrowLeft':'ArrowRight');
      else await point(down?'Move':'Start',x,y,12);
      down=true;await wait(260);
    }else if(key==='liangzhu'){
      const up=s.y>y+20?true:s.y<y-20?false:down;
      if(down!==up){
        if(keys)await page.keyboard[up?'down':'up']('j');
        else await point(up?'Start':'End',855,676);
        down=up;
      }
      await wait(24);
    }else{
      if(keys)await page.keyboard.press(x<800?'ArrowLeft':'ArrowRight');
      else{
        await point('Start',x,520);
        await point('End',x,520);
      }
      await page.waitForFunction(n=>dengyingState().interlude?.count>n,s.count);
    }
  }
  if(down&&!keys)await point('End',800,642);
  if(down&&keys&&key==='liangzhu')await page.keyboard.up('j');
  await cdp?.detach();
}
module.exports={perform};
if(require.main===module)(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const device of process.argv[4]?[process.argv[4]]:['mouse','keys','touch']){
      const touch=device==='touch';
      const url=process.argv[2]||'http://127.0.0.1:8976/';
      const page=await b.newPage({viewport:touch?{width:390,height:844}:{width:1600,height:900},
        isMobile:touch,hasTouch:touch,offline:url.startsWith('file:')});
      const errors=[];
      page.on('pageerror',e=>{errors.push(e.message.slice(0,180));console.error(errors.at(-1));});
      page.setDefaultTimeout(8500);
      await page.goto(url);
      await page.waitForFunction(()=>window.dengyingState?.().mode==='map');
      const storage=()=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('checkpoint')||k.includes('seals')).map(k=>localStorage[k]));
      const before=await storage();
      for(const key of plays){
        const shot=async name=>{
          if(process.argv[3]&&['hit0','hit2','done'].includes(name))
            await page.screenshot({path:path.join(process.argv[3],device+'-'+key+'-'+name+'.jpg'),quality:93});
        };
        const open=async()=>{
          await page[touch?'tap':'click']('#selectPlay');
          await page[touch?'tap':'click']('[data-preview="'+key+'"]');
          await page.waitForFunction(()=>dengyingState().interlude?.preview);
          await page.waitForTimeout(230);
        };
        await open();
        await perform(page,key,device,shot);
        await page.waitForFunction(()=>dengyingState().mode==='map');
        await open();
        if(touch)await page.touchscreen.tap(347,236);
        else if(device==='keys')await page.keyboard.press('Space');
        else await page.mouse.click(1072,116);
        await page.waitForFunction(()=>dengyingState().mode==='map');
        assert.deepEqual(await storage(),before);
        console.log(device,key,'complete, skip, progress intact');
      }
      assert.deepEqual(errors,[]);await page.close();
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
