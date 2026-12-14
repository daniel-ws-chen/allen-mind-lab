const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=(process.env.AML_TEST_BASE||'http://127.0.0.1:8765')+'/secret-garden/';
(async()=>{
  const b=await chromium.launch();
  try{
    for(const width of [390,1280]){
      const mobile=width===390;
      const p=await b.newPage({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile});
      p.setDefaultTimeout(10000);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      const click=s=>mobile?p.tap(s):p.click(s);
      const changed=async s=>p.waitForFunction(sel=>{
        const c=document.querySelector(sel);
        const image=c.toDataURL();
        return new Promise(resolve=>setTimeout(()=>resolve(image!==c.toDataURL()),140));
      },s);
      const snap=async name=>{
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await p.screenshot({path:'/tmp/imm-'+width+name+'.png',fullPage:true});
      };
      await p.goto(base+'#rift');
      await changed('#skyfield');
      await p.waitForTimeout(600);
      await snap('sky');
      await click('#rift');
      assert.match(await p.innerText('#whisper'),/再敲/);
      await click('#rift');
      await p.waitForSelector('#skip:focus');
      await changed('#tunnel');
      await p.waitForTimeout(700);
      await snap('warp');
      await p.waitForSelector('#arrival h1:focus');
      await p.waitForTimeout(600);
      await snap('arrival');
      await click('#arrival a[href="#seed"]');
      await click('#birth');
      await p.fill('#nickname','晨光');
      await p.press('#nickname','Enter');
      await p.waitForSelector('#seed h1:text-is("晨光")');
      const seed=()=>p.evaluate(()=>localStorage.getItem('amlGardenSeedV1'));
      const before=await seed();
      await p.goto(base+'#rift');
      await click('#rift');
      await click('#skip');
      await p.waitForSelector('#arrival h1:focus');
      assert.match(await p.innerText('#arrival p'),/靠窗/);
      await p.goto(base+'#rift');
      await click('#sky .action');
      await p.waitForSelector('#skip:focus');
      await p.keyboard.press('Escape');
      await p.waitForSelector('#arrival h1:focus');
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.goto(base+'#rift');
      await click('#rift');
      await p.waitForSelector('#arrival h1:focus',{timeout:1500});
      assert.equal(await seed(),before);
      assert.deepEqual(errors,[]);
      await p.close();
      console.log('PASS immersion',width);
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
