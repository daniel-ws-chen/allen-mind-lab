const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.AML_TEST_BASE || 'http://127.0.0.1:8765';
(async()=>{
  const browser = await chromium.launch();
  try {
    for (const width of [320,1280]) {
      const context = await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce'});
      const page = await context.newPage();
      page.setDefaultTimeout(4000);
      const home = await page.context().newPage();
      await home.goto(base+'/my-aml.html');
      const list = home.locator('[data-article-list]');
      assert.ok(await list.isHidden());
      for (const slug of ['pbs-capable-environments','icf-life-function']) {
        const url = base+'/articles/'+slug+'.html';
        const key = 'amlReadingV1:/articles/'+slug;
        await page.goto(url);
        const resume = page.locator('.aml-resume-reading');
        assert.equal(await resume.count(),0);
        const paragraph = page.locator('main p').nth(15);
        const expected = await paragraph.textContent();
        await paragraph.evaluate(el=>scrollBy({top:el.getBoundingClientRect().top-120,behavior:'instant'}));
        await page.waitForFunction(k=>localStorage.getItem(k),key);
        await list.locator('a').first().locator('small').waitFor();
        assert.equal(await list.locator('a').first().getAttribute('href'), '/articles/'+slug+'.html');
        assert.ok(await home.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
        await list.locator('button').first().press('Enter');
        assert.equal(await list.locator('a[href="/articles/'+slug+'.html"]').count(),0);
        await page.goto('about:blank');
        await page.goto(url);
        assert.equal(await page.evaluate(()=>scrollY),0);
        await resume.press('Enter');
        assert.equal(await page.evaluate(()=>document.activeElement.textContent),expected);
        assert.ok(await page.evaluate(()=>Math.abs(document.activeElement.getBoundingClientRect().top-120)<2));
        await page.goto('about:blank');
        await page.goto(url+'#section-1');
        assert.equal(await resume.count(),0);
        await page.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
        await page.waitForFunction(k=>!localStorage.getItem(k),key);
        console.log('PASS',slug,width);
      }
      await page.goto(base+'/articles/pbs-capable-environments.html');
      await list.locator('a[href="/articles/pbs-capable-environments.html"]').first().waitFor();
      await home.waitForFunction(()=>document.querySelector('[data-article-list] a')?.pathname.includes('pbs-capable'));
      assert.equal(await list.locator('a').count(),2);
      await list.locator('a').first().click();
      await home.waitForURL('**/articles/pbs-capable-environments.html');
      await home.close();
      await context.close();
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
