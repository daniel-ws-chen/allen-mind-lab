const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const base=process.env.AML_TEST_BASE||'http://127.0.0.1:8765'
;(async()=>{
 const b=await chromium.launch()
 try{
 for(const width of [390,1280]){
  const mobile=width===390
  const ctx=await b.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile})
  const p=await ctx.newPage(),errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  p.setDefaultTimeout(12000)
  await p.goto(base+'/secret-garden/cabin/')
  await p.waitForURL('**/secret-garden/#seed')
  await p.click('#birth')
  await p.click('#growth a')
  await p.waitForSelector('#phase:text("初生")')
  const keys=()=>p.evaluate(()=>({...localStorage}))
  for(const [age,name] of [[0,'初生'],[2,'萌芽'],[9,'孕蕾'],[60,'初綻']]){
   const seed={name:'晨光',id:'01a4183d38981430296accbbefcd2587',bornAt:Date.now()-age*86400000}
   await p.evaluate(s=>localStorage.setItem('amlGardenSeedV1',JSON.stringify(s)),seed)
   await p.reload()
   await p.waitForSelector('#phase:text("'+name+'")')
   const before=await keys()
   assert.deepEqual(errors,[])
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   assert.equal(await p.innerText('h1'),'晨光')
   if(age===60){
    await p.waitForSelector('#reveal:not([hidden])')
    assert.match(await p.innerText('#reveal'),/曦兒/)
    for(const btn of await p.locator('.care button').all()){
     if(mobile)await btn.tap();else await btn.click()
     assert.equal(await btn.getAttribute('aria-pressed'),'true')
    }
    await p.screenshot({path:'/tmp/cabin'+width+'.jpg'})
   }
   await p.click('#letter')
   for(const control of ['#save','#share','#fb','#mail'])assert.equal(await p.isEnabled(control),age===60)
   if(age===60){
    await p.fill('#note','願你自在生長')
    const [download]=await Promise.all([p.waitForEvent('download'),p.click('#save')])
    const png=fs.readFileSync(await download.path())
    assert.equal(png.readUInt32BE(16),1800);assert.equal(png.readUInt32BE(20),2400)
   }
   await p.keyboard.press('Escape')
   const after=await keys()
   const care='amlGardenCareV1:'+seed.id
   if(age===60)assert.deepEqual(JSON.parse(after[care]).counts,[1,1,1])
   delete before[care];delete after[care]
   assert.deepEqual(after,before)
   console.log('PASS',width,name)
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForSelector('[aria-label="啟動動態"]')
  const photo=()=>p.locator('#room').evaluate(c=>c.toDataURL())
  const before=await photo()
  const other=await ctx.newPage()
  await other.goto(base+'/articles/captains-log-001.html')
  await other.click('.aml-keepsake button')
  await p.waitForFunction(s=>document.querySelector('#room').toDataURL()!==s,before)
  await other.click('.aml-keepsake button')
  await p.waitForFunction(s=>document.querySelector('#room').toDataURL()===s,before)
  assert.deepEqual(errors,[])
  console.log('PASS collection sync',width)
  await ctx.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
