const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const url = (process.env.AML_TEST_BASE || 'http://127.0.0.1:8765') + '/my-aml.html';

async function check(context) {
  const page = await context.newPage();
  const other = await context.newPage();
  await page.goto(url);
  await other.goto(url);
  const shortcut = page.locator('[data-return-route]');
  assert.ok(await shortcut.isHidden());
  const save = id => '[data-save-route="'+id+'"]';
  const remove = id => '[data-remove-saved="'+id+'"]';
  await page.press(save('pbs'), 'Enter');
  await page.press(save('ai'), 'Space');
  await other.waitForSelector(remove('ai'));
  assert.equal(await shortcut.getAttribute('href'), '/ai-practice-learning.html');
  assert.match(await shortcut.innerText(), /最近收藏/);
  await page.focus(remove('ai'));
  await other.click(remove('ai'));
  await page.waitForSelector(remove('pbs')+':focus');
  await page.press(remove('pbs'), 'Enter');
  await page.waitForSelector('.myaml-personal__box h3:focus');
  assert.ok(await shortcut.isHidden());
  await page.click(save('statistics'));
  await page.reload();
  await page.waitForSelector(remove('statistics'));
  await other.evaluate(() => localStorage.setItem('amlMyAmlV1', JSON.stringify({
    saved:['statistics','statistics','constructor'], recent:['ai','pbs','management','ot','helper']
  })));
  await page.waitForSelector('[data-recent-list] a:nth-of-type(1)');
  assert.equal(await page.locator('[data-recent-list] a').count(), 5);
  assert.equal(await page.locator('[data-remove-saved]').count(), 1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.match(await shortcut.innerText(), /上次開啟/);
  assert.equal(await shortcut.getAttribute('href'), '/ai-practice-learning.html');
  await page.click('[data-recent-list] [data-recent-route="pbs"]');
  await page.waitForURL('**/pbs-learning*');
  await page.goBack();
  assert.equal(await page.locator('[data-recent-list] a').first().getAttribute('data-recent-route'), 'pbs');
  await other.evaluate(() => localStorage.setItem('amlPbsSelfStudyV1', JSON.stringify({articles:{abc:true},games:{abc:true}})));
  await page.waitForSelector('[data-continue-link][href="/pbs-self-study.html#lesson-function"]');
  await shortcut.press('Enter');
  await page.waitForURL('**/pbs-learning*');
  await page.goBack();
  const articleShortcut = page.locator('[data-return-article]');
  assert.ok(await articleShortcut.isHidden());
  assert.ok(await page.locator('#recent-articles').isVisible());
  const positions = ['amlPbsSelfStudyV1','amlMyAmlV1','amlReadingV1:/articles/ai-collaborative-teaching-model','amlArticleSavedV1:ai-collaborative-teaching-model'];
  await other.evaluate(() => {
    localStorage.setItem('amlReadingV1:/articles/ai-collaborative-teaching-model', JSON.stringify({index:2}));
    localStorage.setItem('amlArticleSavedV1:ai-collaborative-teaching-model', String(Date.now()));
    localStorage.setItem('amlRecentArticlesV1', JSON.stringify([
      {path:'https://example.com',title:'invalid destination'},
      {path:'/articles/ai-collaborative-teaching-model',title:'AI 協作教學創新模式'},
      {path:'/articles/disability-healthy-ageing-care-model',title:'身心障礙老化健康照顧四箭模式'}
    ]));
  });
  await page.waitForSelector('[data-return-article][href="/articles/ai-collaborative-teaching-model.html"]');
  assert.equal(await page.locator('[data-article-list] button').count(), 2);
  assert.match(await articleShortcut.innerText(), /AI 協作教學創新模式/);
  const before = await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), positions);
  await page.getByRole('navigation',{name:'個人學習快速入口'}).getByRole('link',{name:'最近閱讀',exact:true}).click();
  await page.waitForURL('**/*#recent-articles');
  assert.equal(await page.evaluate(()=>location.hash), '#recent-articles');
  await page.locator('[data-article-list] button').first().press('Enter');
  await page.waitForSelector('[data-return-article][href="/articles/disability-healthy-ageing-care-model.html"]');
  await page.locator('[data-article-list] button').first().press('Enter');
  assert.ok(await articleShortcut.isHidden());
  assert.ok(await page.locator('#recent-articles').isVisible());
  assert.match(await page.innerText('[data-article-status]'), /已清空/);
  assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), positions), before);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('Unavailable'); }; });
  await page.click(save('ot'));
  assert.equal(await page.getAttribute(save('ot'), 'aria-pressed'), 'false');
  assert.match(await page.innerText('[data-personal-status]'), /無法儲存/);
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320,390,1280]) {
      const context = await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
      context.setDefaultTimeout(5000);
      await check(context);
      await context.close();
      console.log('PASS My AML lists',width);
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
