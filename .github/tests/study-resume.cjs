// Run against the local static build with node .github/tests/study-resume.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.AML_TEST_BASE || 'http://127.0.0.1:8765';

async function check(page, course) {
  const home = '/' + course + '-self-study.html';
  const quiz = '/' + course + '-self-study-quiz.html';
  const key = 'aml' + course[0].toUpperCase() + course.slice(1) + 'SelfStudyV1';
  await page.goto(base + home);
  const ids = await page.locator('.lesson-card[data-lesson]').evaluateAll(cards => cards.map(c => c.dataset.lesson));
  assert.equal(ids.length, course === 'disability' ? 9 : 6);
  const titles = await page.locator('.lesson-card[data-lesson] h2').allTextContents();
  const all = Object.fromEntries(ids.map(id => [id, true]));
  const partial = {articles: {[ids[0]]: true, [ids[1]]: true}, games: {[ids[0]]: true, [ids[2]]: true}};
  const resume = home + '#lesson-' + ids[1];
  for (const [progress, expected] of [
    [{}, home],
    [{articles: all, games: all}, quiz],
    [{articles: all, games: all, quiz: {passed: true}}, null],
    [partial, resume]
  ]) {
    await page.evaluate(([k,v]) => localStorage.setItem(k, JSON.stringify(v)), [key, progress]);
    for (const hub of ['self-study', 'my-aml']) {
      await page.goto(base + '/' + hub + '.html');
      const personal = hub === 'my-aml';
      const action = page.locator(personal ? '[data-track-main="'+course+'"]' : '[data-study-primary="'+course+'"]');
      assert.equal(await action.getAttribute('href'), expected ?? (personal ? quiz : home));
      assert.equal(await page.evaluate(k => localStorage.getItem(k), key), JSON.stringify(progress));
      if (personal) {
        const details = page.locator(`[data-track-card="${course}"] .myaml-units`);
        const summary = details.locator('summary');
        const completed = progress === partial ? 1 : progress.articles ? ids.length : 0;
        assert.ok((await summary.innerText()).includes(`${completed} / ${ids.length}`));
        if (progress === partial) {
          await summary.press('Enter');
          const links = details.locator('a');
          assert.deepEqual(await links.evaluateAll(nodes => nodes.map(a => a.hash)), ids.map(id => '#lesson-' + id));
          assert.deepEqual(await links.locator('span').evaluateAll(nodes => nodes.map(n => n.textContent.slice(3))), titles);
          assert.deepEqual((await links.locator('small').allTextContents()).slice(0,4),
            ['已完成','待練習','待閱讀','待閱讀與練習']);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
          const other = await page.context().newPage();
          await other.goto(base + '/self-study.html');
          const updated = {...partial, games: {...partial.games, [ids[1]]: true}};
          for (const state of [updated, partial]) {
            await other.evaluate(([k,v]) => localStorage.setItem(k, JSON.stringify(v)), [key,state]);
            const label = state === updated ? '已完成' : '待練習';
            await links.nth(1).getByText(label, {exact:true}).waitFor();
          }
          await other.close();
          await links.nth(2).click();
          await page.waitForURL(base + home + '#lesson-' + ids[2]);
          await page.goBack();
        }
      }
      if (progress !== partial) continue;
      if (personal) assert.equal(await page.locator('[data-continue-link]').getAttribute('href'), resume);
      await action.click();
      await page.waitForURL(base + resume);
      await page.waitForFunction(() => {
        const rect = document.querySelector('.lesson-card:target')?.getBoundingClientRect();
        const bottom = document.querySelector('.aml-global-nav')?.getBoundingClientRect().bottom || 0;
        return rect && rect.top >= bottom && rect.top < innerHeight / 2;
      });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320, 390, 1280]) {
      for (const course of ['management', 'pbs', 'disability']) {
        const context = await browser.newContext({viewport:{width,height:844}, reducedMotion:'reduce'});
        const page = await context.newPage();
        page.setDefaultTimeout(6000);
        await check(page, course);
        await context.close();
        console.log('PASS', course, width);
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
