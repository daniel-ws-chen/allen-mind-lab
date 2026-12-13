const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.AML_TEST_BASE || 'http://127.0.0.1:8765';

async function check(context) {
  const [home,paths,route] = await Promise.all(Array.from({length:3},()=>context.newPage()));
  await home.goto(base+'/my-aml.html');
  await paths.goto(base+'/reading-paths.html');
  const links = await paths.locator('a[data-myaml-recent]').evaluateAll(nodes=>
    Object.fromEntries(nodes.map(a=>[a.dataset.myamlRecent,a.href])));
  assert.equal(Object.keys(links).length,8);
  for(const [id,url] of Object.entries(links)){
    await route.goto(url);
    const save='[data-myaml-save="'+id+'"]';
    await route.focus(save);
    await route.keyboard.press('Space');
    await paths.waitForSelector(save+'[aria-pressed=true]');
    await home.click('[data-remove-saved="'+id+'"]');
    await route.waitForSelector(save+'[aria-pressed=false]');
    await paths.waitForSelector(save+'[aria-pressed=false]');
    assert.ok(await route.locator('.aml-route-switch__tools').evaluate(el=>el.scrollWidth<=el.clientWidth),id);
  }
  await route.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('blocked')}});
  await route.click('[data-myaml-save]');
  assert.match(await route.innerText('.aml-save-error'),/無法儲存/);
  await route.click('a[href="/my-aml.html#saved-routes"]');
  await route.waitForURL('**/my-aml.html#saved-routes');
  assert.equal(await route.innerText('#saved-routes'),'稍後學習');
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320,390,1280]) {
      const context = await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
      context.setDefaultTimeout(5000);
      await check(context);
      await context.close();
      console.log('PASS reading paths',width);
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
