const {chromium}=require('playwright');
const AxeBuilder=require("@axe-core/playwright").default;
const assert=require('node:assert/strict');
const base=process.env.AML_TEST_BASE || 'http://127.0.0.1:8765';
(async()=>{
  const browser=await chromium.launch();
  try {
    for (const width of [320,390,768,1280]) {
      const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
      context.setDefaultTimeout(5000);
      const page=await context.newPage(), article=await context.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      async function check(id){
        await page.waitForSelector(id+':focus');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        if (width===390||width===1280) {
          const audit=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
          assert.deepEqual(audit.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),[]);
        }
        if (width===1280||width===390) await page.screenshot({path:'/tmp/phase2-'+width+id.split(' ')[0]+'.png'});
      }
      await page.goto(base+'/secret-garden/#rift');
      await check('#rift');
      await page.keyboard.press('Enter');
      await check('#arrival h1');
      await page.route('**/data/articles-manifest.json',route=>route.abort(),{times:1});
      await page.locator('#arrival .action').press('Enter');
      await page.waitForSelector('#retry');
      await page.click('#retry');
      await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('空位'));
      await check('#stars h1');
      assert.equal(await page.evaluate(()=>localStorage.length),0);
      await article.goto(base+'/articles/captains-log-001.html?from=captains-log');
      const button=article.locator('.aml-keepsake button');
      await button.waitFor();
      assert.equal(await page.locator('#field i').count(),0);
      await button.click();
      await page.waitForSelector('#field i');
      const saved=page.locator('#shelf a');
      assert.equal(await saved.getAttribute('href'),'/articles/captains-log-001.html');
      await saved.focus();
      await page.waitForSelector('#field i.lit');
      if (width===1280) await page.screenshot({path:"/tmp/g2stars.png"});
      await button.click();
      await check('#stars h1');
      assert.equal(await page.locator('#field i').count(),0);
      assert.deepEqual(errors,[]);
      await context.close();
      console.log('PASS',width);
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
