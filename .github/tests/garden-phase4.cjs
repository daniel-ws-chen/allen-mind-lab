const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=(process.env.AML_TEST_BASE || 'http://127.0.0.1:8765')+'/secret-garden/#seed';
const seed={id:'01a4183d38981430296accbbefcd2587',bornAt:Date.UTC(2026,0,1),name:'晨曦'};
const day=86400000;
const key='amlArticleSavedV1:captains-log-001';
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const width of [390,1280]){
      const ctx=await browser.newContext({viewport:{width,height:920},reducedMotion:'reduce'});
      ctx.setDefaultTimeout(5000);
      const p=await ctx.newPage(),other=await ctx.newPage();
      await p.clock.setFixedTime(seed.bornAt);
      await other.goto(base);
      await other.evaluate(({seed,key,day})=>{
        localStorage.setItem(key,String(seed.bornAt-day*7));
        localStorage.setItem('amlGardenSeedV1',JSON.stringify(seed));
      },{seed,key,day});
      await p.goto(base);
      await p.waitForSelector('#tints li');
      assert.match(await p.innerText('#tints'),/航行日誌/);
      const look=()=>p.innerHTML('#portrait');
      const length=()=>p.getAttribute('#portrait g[transform^="scale"] circle','cx');
      const start=await look();
      const traits=await p.innerText('#traits');
      let last=Number(await length());
      for (const days of [0,14,90]){
        await p.clock.setFixedTime(seed.bornAt+day*days);
        await p.reload();
        await p.waitForSelector('#tints li');
        if(days) assert.ok(Number(await length())>last);
        else assert.equal(await look(),start);
        last=Number(await length());
        assert.equal(await p.innerText('#traits'),traits);
        await p.locator(".aml-skip-link").press("Enter");
        assert.equal(new URL(p.url()).hash,"#seed");
        await p.waitForSelector("#seed h1:focus");
        await p.screenshot({path:'/tmp/seed4-'+width+'-'+days+'.png',fullPage:true});
      }
      const mature=await look();
      await p.fill('#nickname','未送出的名字');
      await other.evaluate(k=>localStorage.removeItem(k),key);
      await p.waitForSelector('#tints li',{state:'detached'});
      assert.equal(await p.inputValue('#nickname'),'未送出的名字');
      assert.notEqual(await look(),mature);
      assert.equal(Number(await length()),last);
      assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('amlGardenSeedV1'))),seed);
      await p.clock.setFixedTime(seed.bornAt-day);
      await p.route('**/data/articles-manifest.json',r=>r.abort(),{times:1});
      await p.reload();
      await p.waitForSelector('#reload-tints');
      assert.equal(Number(await length()),65);
      await p.click('#reload-tints');
      await p.waitForSelector('#reload-tints',{state:'hidden'});
      assert.equal(await p.evaluate(()=>localStorage.length),1);
      console.log('PASS evolution',width);
      await ctx.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
