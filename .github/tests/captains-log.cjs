const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const manifest = require('../../data/articles-manifest.json');
const base = process.env.AML_TEST_BASE || 'http://127.0.0.1:8765';
const hall = '/captains-log.html';
const article = manifest.articles.find(a=>a.slug==='captains-log-001');
const fromHall = article.articlePath+'?from=captains-log';

(async()=>{
  const browser = await chromium.launch();
  try {
    for (const width of [320,390,768,1024,1280]) {
      const page = await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.addInitScript(()=>{
        Object.defineProperty(navigator,'share',{value:async data=>window.shared=data});
        Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>window.copied=url}});
      });
      async function visit(path) {
        assert.equal((await page.goto(base+path)).status(),200);
        await page.evaluate(()=>document.fonts.ready);
        const overflow = await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert.ok(overflow<=1,path+' overflow '+overflow+' at '+width);
      }
      await visit('/articles.html');
      const cards=page.locator('.aml-topic-hall');
      assert.equal(await cards.count(),Object.keys(manifest.halls).length);
      const columns=await cards.evaluateAll(nodes=>new Set(nodes.map(n=>Math.round(n.getBoundingClientRect().left))).size);
      assert.equal(columns,width>1080?4:width>620?2:1);
      for(const zone of ['.aml-desktop-links','.aml-mobile-menu','.aml-global-footer']){
        assert.equal(await page.locator(zone+' a[href="'+hall+'"]').count(),1,zone);
      }
      if (await page.locator('.aml-menu-toggle').isVisible()) {
        await page.click('.aml-menu-toggle');
        await page.locator('.aml-mobile-menu a[href="'+hall+'"]').waitFor();
        await page.click('.aml-menu-toggle');
      } else {
        await page.locator('[data-aml-collection-nav] summary').press('Enter');
        await page.locator('.aml-desktop-links a[href="'+hall+'"]').waitFor();
        await page.keyboard.press('Escape');
      }
      await page.locator('.aml-topic-hall[href="'+hall+'"]').click();
      await page.waitForURL(base+hall);
      await page.waitForSelector('#mg-find:not([hidden])');
      await page.fill('#mg-find input','知識花園');
      await page.locator('.aml-domain-catalog__card[href="'+fromHall+'"]').waitFor();
      await visit('/library.html?topic=captains-log');
      await page.waitForSelector('[data-filter="captains-log"][aria-pressed="true"]');
      await page.locator('#aml-article-grid a[href="'+fromHall+'"]').waitFor();
      assert.equal(await page.locator('#aml-article-grid a:visible').count(),manifest.counts['captains-log']);
      await visit(fromHall);
      await page.waitForSelector('[data-aml-unified-footer="yes"]');
      const poster=page.locator('.log-cover img');
      await poster.evaluate(img=>img.decode());
      assert.deepEqual(await poster.evaluate(img=>[img.naturalWidth,img.naturalHeight]),[1491,1055]);
      await page.locator('.log-chart summary').click();
      assert.equal(await page.locator('.log-chart table:visible').count(),2);
      const sums=await page.locator('.log-chart table').evaluateAll(tables=>tables.map(t=>
        [...t.tBodies[0].rows].reduce((n,row)=>n+Number(row.cells[1].textContent.replaceAll(',','')),0)));
      assert.deepEqual(sums,[9634,9634]);
      await page.click('[data-aml-share]');
      await page.click('[data-aml-copy-link]');
      assert.deepEqual(await page.evaluate(()=>[shared.url,copied]),[article.canonical,article.canonical]);
      if(width===390||width===1280) {
        await visit('/index.html');
        await visit('/latest.html');
        await page.locator('#latestGrid a[href="'+article.articlePath+'"]').waitFor();
        await visit('/search.html?q=航行日誌');
        await page.locator('a[href="'+article.articlePath+'"]').first().waitFor();
        await page.locator('#results a[href="'+hall+'"]').waitFor();
        for (const key of Object.keys(manifest.halls)){
          await visit('/'+key+'.html');
          if(key!=='captains-log') await page.locator('.aml-hall-switch-inner a[href="'+hall+'"]').waitFor();
        }
      }
      assert.deepEqual(errors,[]);
      console.log('PASS Captain’s Log',width);
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
