// node tools/verify-stage-layout.cjs [URL] [output directory]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const target=process.argv[2]||'http://127.0.0.1:8437/';
const directory=process.argv[3]||'output/场景玩法验收/layout';
fs.mkdirSync(directory,{recursive:true});
const state=p=>p.evaluate(()=>window.dengyingState());
async function click(p,x,y){
  const r=await p.locator('#screen').boundingBox();
  await p.mouse.click(r.x+x*r.width/1600,r.y+y*r.height/900);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const report=[];
  try{
    for(const [width,height,density] of [[1600,900,1],[1280,800,1.25],[1024,768,1.5],[2560,1080,2]]){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:density});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(target);
      await page.waitForFunction(()=>window.dengyingState?.().mode==='map');
      const geometry=await page.locator('#screen').evaluate(c=>{
        const r=c.getBoundingClientRect();
        return {x:r.x,y:r.y,width:r.width,height:r.height,backing:c.width/c.height,
          viewport:[innerWidth,innerHeight],loaded:[...document.fonts].some(f=>f.family==='Theatre Kai'&&f.status==='loaded')};
      });
      assert(Math.abs(geometry.width/geometry.height-16/9)<.0001);
      assert.equal(geometry.backing,16/9);
      assert(geometry.loaded,'Bundled Kai font is loaded');
      assert(Math.abs(2*geometry.x+geometry.width-width)<1);
      assert(Math.abs(2*geometry.y+geometry.height-height)<1);
      await click(page,430,758);
      await page.waitForFunction(()=>window.dengyingState().key==='xixiang'&&window.dengyingState().mode==='play');
      const approach=await state(page);
      await click(page,approach.focusX,approach.focusY);
      await page.waitForFunction(()=>window.dengyingState().nearTarget);
      const hint=(await state(page)).nearHint;
      await click(page,hint.x+hint.w/2,hint.y+hint.h/2);
      await page.waitForFunction(()=>window.dengyingState().phase==='ready');
      const start=(await state(page)).buttons.ready[0];
      await click(page,start.x+start.w/2,start.y+start.h/2);
      await page.waitForFunction(()=>window.dengyingState().phase==='play');
      await page.waitForFunction(()=>window.dengyingState().scoreTime>.3);
      const before=await state(page);
      assert.equal(before.audioClock,'AudioContext');
      await page.keyboard.press('p');
      const paused=await state(page);
      await page.waitForTimeout(250);
      assert(Math.abs((await state(page)).scoreTime-paused.scoreTime)<.025);
      await page.keyboard.press('p');
      await page.waitForTimeout(200);
      assert((await state(page)).scoreTime>paused.scoreTime+.05);
      await page.screenshot({path:path.join(directory,`xixiang-${width}-${height}.png`)});
      await page.keyboard.press('Backspace');
      await page.getByRole('button',{name:'回到戏图',exact:true}).click();
      await page.waitForFunction(()=>window.dengyingState().mode==='map');
      // Existing save format must survive the layout/scene upgrade.
      await page.evaluate(()=>localStorage.setItem('dengying.seals.v1',JSON.stringify(['wjiapo','baishe','xixiang'])));
      await page.reload();
      await page.waitForFunction(()=>window.dengyingState?.().mode==='map');
      assert.deepEqual((await state(page)).seals.sort(),['baishe','wjiapo','xixiang']);
      await page.screenshot({path:path.join(directory,`map-${width}-${height}.png`)});
      assert.deepEqual(errors,[]);
      report.push({width,height,density,geometry,audioPause:true,savedProgress:true,errors});
      await page.close();
    }
    fs.writeFileSync(path.join(directory,'results.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

