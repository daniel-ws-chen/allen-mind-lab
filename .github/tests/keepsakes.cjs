const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.AML_TEST_BASE || 'http://127.0.0.1:8765';
(async()=>{
  const browser=await chromium.launch();
  try {
    for(const width of [320,768,1280]){
      const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      ctx.setDefaultTimeout(5000);
      const home=await ctx.newPage(),page=await ctx.newPage();
      await home.goto(base+'/my-aml.html');
      const slug='captains-log-001',key='amlArticleSavedV1:'+slug;
      const url=base+'/articles/'+slug+'.html?from=captains-log#observation';
      await page.goto(url);
      const save=page.locator('.aml-keepsake button');
      await save.waitFor();
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
      await page.evaluate(()=>localStorage.setItem('amlMyAmlV1','{"saved":["pbs"],"recent":[]}'));
      await save.press('Space');
      const remove=home.locator('[data-keepsakes] button');
      await remove.waitFor();
      const stamp=await home.evaluate(k=>localStorage.getItem(k),key);
      assert.ok(Number(stamp)>0);
      await page.reload();
      await page.waitForSelector('.aml-keepsake [aria-pressed=true]');
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),stamp);
      for (const tab of [home,page]) assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await remove.press('Enter');
      await home.waitForSelector('#saved-articles:focus');
      await page.waitForSelector('.aml-keepsake [aria-pressed=false]');
      assert.equal(await home.evaluate(()=>localStorage.getItem('amlMyAmlV1')),'{"saved":["pbs"],"recent":[]}');
      await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('blocked')}});
      await save.click();
      assert.match(await page.innerText('.aml-keepsake [role=status]'),/無法/);
      assert.equal(await save.getAttribute('aria-pressed'),'false');
      await page.goto(base+'/articles/icf-life-function.html');
      await save.click();
      await page.click('.aml-keepsake a');
      await page.waitForURL('**/my-aml.html#saved-articles');
      await page.waitForSelector('[data-keepsakes] a[href="/articles/icf-life-function.html"]');
      await home.evaluate(()=>localStorage.clear());
      await page.waitForSelector('[data-keepsakes] .myaml-personal__empty');
      await ctx.close();
      console.log('PASS',width);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
