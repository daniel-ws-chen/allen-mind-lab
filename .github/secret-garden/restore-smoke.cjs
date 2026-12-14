const {chromium}=require(process.cwd()+'/node_modules/playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
const b=await chromium.launch();
try {
for(const width of [390,1280]){
const p=await b.newPage({viewport:{width,height:850},reducedMotion:'reduce'});p.setDefaultTimeout(5000);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:8767/#rift');
await p.click('#rift');await p.click('#rift');await p.click('#choices button:nth-child(3)');
await p.getByText('種下第一顆星',{exact:true}).click();
const example={version:'AML-garden-1',pots:[{kind:1,date:20000,nick:'Test'},null,null],reads:[0,11]};
p.on('dialog',d=>d.accept());
const file=p.waitForEvent('filechooser');await p.getByText('匯入花園',{exact:true}).click();
await (await file).setFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(example))});
await p.waitForFunction(()=>localStorage.getItem('aml:garden:2')?.includes('Test'));
const dl=p.waitForEvent('download');await p.getByText('備份花園',{exact:true}).click();
assert.deepEqual(JSON.parse(fs.readFileSync(await (await dl).path())),example);
assert.deepEqual(errors,[]);console.log('PASS',width);await p.close();
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
