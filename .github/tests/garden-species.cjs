const {chromium}=require('playwright')
const Axe=require('@axe-core/playwright').default
const assert=require('node:assert/strict')
const base=(process.env.AML_TEST_BASE||'http://127.0.0.1:8771')+'/secret-garden/'
;(async()=>{
 const browser=await chromium.launch()
 try{
  for(const width of [390,1280]){
   const ctx=await browser.newContext({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390,reducedMotion:'reduce'})
   const p=await ctx.newPage(); const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(15000)
   const audit=async name=>{
    const result=await new Axe({page:p}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
    console.log(name,width,JSON.stringify(result.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])))
    errors.push(...result.violations.map(v=>v.id))
   }
   await p.goto(base+'#arrival')
   await p.waitForSelector('#arrival h1:focus')
   assert.equal(await p.locator('.guide dt').count(),6)
   await p.screenshot({path:'/tmp/welcome-'+width+'.jpg',fullPage:true})
   await audit('welcome')
   await p.goto(base+'cabin/#demo')
   await p.waitForSelector('#demo')
   const outputs=new Set()
   for(let i=0;i<5;i++){
    await p.getByLabel('星種',{exact:true}).selectOption({index:i})
    for(let j=0;j<4;j++){
     await p.getByLabel('階段',{exact:true}).selectOption({index:j})
     const data=await p.locator('#room').evaluate(c=>c.toDataURL())
     outputs.add(require('crypto').createHash('sha256').update(data).digest('hex'))
     if(width===390)await p.screenshot({path:'/tmp/art-'+i+'-'+j+'.jpg'})
    }
   }
   assert.equal(outputs.size,20)
   assert.equal(await p.evaluate(()=>localStorage.length),0)
   await audit('demo')
   await p.click('#journal');await audit('notes');await p.keyboard.press('Escape')
   await p.click('#letter')
   await p.fill('#note','願你有自在生長的空間。')
   await audit('card')
   await p.screenshot({path:'/tmp/post-'+width+'.jpg'})
   assert.equal(await p.evaluate(()=>localStorage.length),0)
   assert.deepEqual(errors,[])
   console.log('PASS 20 plants and isolated preview',width)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
