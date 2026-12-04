// node tools/verify-pause-menu.cjs [URL] [output directory]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const url=process.argv[2]||'http://127.0.0.1:8437/';
const dir=process.argv[3]||'output/探索版验收/menu';
const order=['jiehuodu','nezha','wukong','liangzhu','xixiang','wjiapo','baishe'];
const state=p=>p.evaluate(()=>window.dengyingState());
(async()=>{
  fs.mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[],results=[];
  page.on('pageerror',e=>errors.push(e.message));
  const button=name=>page.getByRole('button',{name,exact:true});
  try{
    await page.goto(url);await page.waitForFunction(()=>window.dengyingState?.().mode==='map');
    // Existing earned seals survive quitting unfinished performances and switching scenes.
    await page.evaluate(()=>localStorage.setItem('dengying.seals.v1',JSON.stringify(['wjiapo','xixiang'])));
    await page.reload();await page.waitForFunction(()=>window.dengyingState?.().mode==='map');
    for(let i=0;i<order.length;i++){
      await page.keyboard.press(String(i+1));
      await page.waitForFunction(key=>window.dengyingState().key===key&&window.dengyingState().mode==='play',order[i]);
      await page.keyboard.down('d');await page.waitForTimeout(200);
      await page.keyboard.press('Escape');await page.keyboard.up('d');
      assert((await state(page)).paused);
      const frozen=await state(page);await page.waitForTimeout(240);
      assert.deepEqual(await state(page),frozen,'Scene advanced behind pause menu');
      await button('换一折').click();assert.equal((await state(page)).menu.view,'switch');
      await page.keyboard.press('Escape');assert.equal((await state(page)).menu.view,'main');
      await button('回到戏图').click();assert.equal((await state(page)).menu.pending,'map');
      await button('再想想').click();assert.equal((await state(page)).key,order[i]);
      await button('继续此刻').click();assert.equal((await state(page)).paused,false);
      await button('暂停菜单').click();await button('重演本折').click();
      await button('再想想').click();await page.keyboard.press('Escape');
      assert.equal((await state(page)).paused,false);
      await page.keyboard.press('Backspace');assert.equal((await state(page)).menu.view,'confirm');
      await page.screenshot({path:path.join(dir,order[i]+'-exit.png')});
      await button('回到戏图').click();
      await page.waitForFunction(()=>window.dengyingState().mode==='map');
      assert.deepEqual((await state(page)).seals.sort(),['wjiapo','xixiang']);
      results.push({key:order[i],paused:true,cancelExit:true,exitToMap:true,progressPreserved:true});
    }
    await page.keyboard.press('6');await page.waitForFunction(()=>window.dengyingState().mode==='play');
    await page.keyboard.press('p');await button('换一折').click();
    await button('哪吒闹海').click();assert.equal((await state(page)).menu.pending,'nezha');
    await button('入戏').click();
    await page.waitForFunction(()=>window.dengyingState().key==='nezha'&&window.dengyingState().mode==='play');
    await page.keyboard.press('p');await button('重演本折').click();await button('重演').click();
    await page.waitForFunction(()=>window.dengyingState().key==='nezha'&&window.dengyingState().mode==='play'&&!window.dengyingState().paused);
    await page.keyboard.press('p');
    for(let k=0;k<8;k++){
      await page.keyboard.press('Tab');
      assert(await page.locator('#rest').evaluate(e=>e.contains(document.activeElement)));
    }
    await page.reload();await page.waitForFunction(()=>window.dengyingState?.().mode==='map');
    assert.deepEqual((await state(page)).seals.sort(),['wjiapo','xixiang']);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({results,switchScene:true,restart:true,focusTrap:true,reloadPreserved:true,errors},null,2));
    console.log(JSON.stringify(results));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

