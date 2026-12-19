// node tools/verify-red-thread.cjs [server or offline URL] [screenshot directory]
const {chromium}=require('playwright'), fs=require('node:fs'), assert=require('node:assert/strict'),path=require('node:path');
const moves=[[[0,1]],[[0,1],[5,0]],[[0,1],[6,0],[6,2]]];

async function thread(browser,target,dir,input){
  const touch=input==='touch',width=touch?390:1366,height=touch?844:768;
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,offline:target.startsWith('file:')});
  const errors=[],state=()=>page.evaluate(()=>dengyingState());
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  const shot=name=>page.screenshot({path:path.join(dir,input+'-'+name+'.png')});
  const open=async()=>{
    await page.goto(target);await page.waitForFunction(()=>window.dengyingState?.().mode==='map');
    for(const button of ['#menuToggle','#archive','[data-classic=wjiapo]']){
      if(touch)await page.tap(button);else await page.click(button);
    }
    await page.waitForFunction(()=>window.dengyingState().knots);
  };
  const start=Date.now();
  try{
    await open();
    for(const [act,swaps] of moves.entries()){
      await page.waitForFunction(n=>dengyingState().act===n,act);
      if(act===1&&touch){
        await open();
        assert.equal((await state()).act,1,'resume from the second act');
      }
      await page.waitForTimeout(560);await shot('幕'+act);
      const s=await state(),r=await page.locator('#screen').boundingBox();
      assert.equal(s.knots.crossings,1+act*2);
      assert.equal(s.knots.seats.length,4+act*2);
      const point=i=>{
        const {x,y}=s.knots.seats[i],k=touch?Math.min(width/700,height*.655/900):r.width/1600;
        return [r.x+r.width/2+(x-800)*k,r.y+r.height/2+(y-450)*k];
      };
      if(touch&&act===0){
        await page.touchscreen.tap(...point(2));await page.tap('#menuToggle');
        assert.equal((await state()).knots.selected,-1);
        await page.locator('#rest .pause-actions button').first().tap();
        assert.deepEqual((await state()).knots.order,s.knots.order);
      }
      for(const [a,b] of swaps){
        if(input==='keys'){
          for(const i of [a,b]){
            const before=(await state()).choice,columns=s.knots.seats.length/2;
            for(let k=0;k<((i>>1)-(before>>1)+columns)%columns;k++)await page.keyboard.press('ArrowRight');
            if((i&1)!==(before&1))await page.keyboard.press('ArrowDown');
            await page.keyboard.press('Enter');
          }
        }else if(touch){
          await page.touchscreen.tap(...point(a));await page.touchscreen.tap(...point(b));
        }else{
          await page.mouse.move(...point(a));await page.mouse.down();
          await page.mouse.move(...point(b),{steps:9});await page.mouse.up();
        }
        await page.waitForTimeout(230);
      }
      assert.equal((await state()).phase,'reunion');
      assert.equal((await state()).knots.crossings,0);
      await page.waitForTimeout(1450);await shot('解'+act);
    }
    await page.waitForFunction(()=>dengyingState().mode==='end');
    assert.ok((await state()).seals.includes('wjiapo'));
    assert.equal(await page.evaluate(()=>localStorage.getItem('dengying.checkpoint.v1.wjiapo')),null);
    await page.locator('#returnMap').click();
    await page.waitForFunction(()=>dengyingState().mode==='map');
    assert.deepEqual(errors,[]);
    return {key:'wjiapo',input,secs:(Date.now()-start)/1000,acts:[0,1,2],swaps:6,returnedToMap:true};
  }finally{await page.close();}
}
module.exports=thread;
if(require.main===module)(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  const dir=path.resolve(process.argv[3]||'output/playwright/解结');fs.mkdirSync(dir,{recursive:true});
  try{
    for(const method of ['touch','pointer','keys'])console.log(await thread(b,process.argv[2]||'http://127.0.0.1:8000/',dir,method));
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
