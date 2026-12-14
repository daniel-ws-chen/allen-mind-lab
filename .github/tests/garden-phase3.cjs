const {chromium}=require('playwright');
const Axe=require('@axe-core/playwright').default;
const assert=require('node:assert/strict');
const base=(process.env.AML_TEST_BASE || 'http://127.0.0.1:8765')+'/secret-garden/';
const key='amlGardenSeedV1';
(async()=>{
  const browser=await chromium.launch();
  try {
    for(const width of [320,390,768,1280]){
      const ctx=await browser.newContext({viewport:{width,height:880},reducedMotion:'reduce'});
      ctx.setDefaultTimeout(5000);
      const p=await ctx.newPage(),other=await ctx.newPage();
      const record=tab=>tab.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
      await p.goto(base+'#arrival');
      await p.locator('#arrival a[href="#seed"]').press('Enter');
      await p.waitForSelector('#birth');
      await other.goto(base+'#seed');
      assert.equal(await record(p),null);
      await Promise.all([p,other].map(tab=>tab.evaluate(()=>document.querySelector('#birth').click())));
      for(const tab of [p,other]) await tab.waitForSelector('#nickname');
      const seed=await record(p);
      const shape=await p.innerHTML('#portrait');
      assert.equal(shape,await other.innerHTML('#portrait'));
      assert.equal(await p.evaluate(()=>localStorage.length),1);
      await p.fill('#nickname','光'.repeat(17));
      await p.press('#nickname','Enter');
      assert.equal((await record(p)).name,'');
      await p.fill('#nickname','晨曦');
      await p.press('#nickname','Enter');
      await other.waitForSelector('#seed h1:text-is("晨曦")');
      await p.reload();
      await p.waitForSelector('#nickname');
      assert.deepEqual(await record(p),{...seed,name:'晨曦'});
      assert.equal(await p.innerHTML('#portrait'),shape);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.screenshot({path:'/tmp/seed'+width+'.png',fullPage:true});
      if(width===390||width===1280){
        const result=await new Axe({page:p}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
        assert.deepEqual(result.violations.map(v=>v.id),[]);
      }
      await other.evaluate(k=>localStorage.setItem(k,'broken'),key);
      await p.waitForSelector('#nickname',{state:'hidden'});
      assert.ok(await p.isHidden('#birth'));
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'broken');
      await other.evaluate(k=>localStorage.removeItem(k),key);
      await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('blocked')}});
      await p.click('#birth');
      await p.waitForSelector('#seed-status:text("無法儲存")');
      assert.equal(await record(p),null);
      await ctx.close();
      console.log('PASS seed',width);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
