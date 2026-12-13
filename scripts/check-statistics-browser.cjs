#!/usr/bin/env node
'use strict';
// PR-only browser checks of the COMPLETE education.html with its real site CSS/JS.
// Runs against a local read-only server; no deployment or repository mutation.
const {chromium}=require('playwright');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const assert=require('node:assert/strict');
const manifest=JSON.parse(fs.readFileSync('data/articles-manifest.json','utf8'));
const original=fs.readFileSync('education.html','utf8');
assert(original.includes('id="aml-statistics-feature"'));
const current=manifest.articles.filter(a=>a.readingPaths?.includes('statistics-evidence'));
assert(current.length>0);
const latest=current.slice().sort((a,b)=>b.date.localeCompare(a.date)||(Number(a.order)||0)-(Number(b.order)||0))[0];
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 let p=decodeURIComponent(url.pathname);
 if(p==='/')p='/index.html';
 if(!path.extname(p))p+='.html';
 const target=path.resolve('.',p.slice(1));
 if(!target.startsWith(process.cwd()+path.sep)){res.writeHead(403);res.end();return;}
 fs.readFile(target,(err,b)=>{
  if(err){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream'});
  res.end(b);
 });
});
const listen=()=>new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server.address().port)));
(async()=>{
 const port=await listen();
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const base='http://127.0.0.1:'+port+'/education.html';
  const cases=[
   {name:'desktop real manifest',width:1440,body:manifest,count:current.length,title:latest.title,href:latest.articlePath+'?from=education'},
   {name:'mobile real manifest',width:390,body:manifest,count:current.length,title:latest.title,href:latest.articlePath+'?from=education'},
   {name:'new article',width:1440,body:{...manifest,articles:[{...latest,slug:'future-stats-case',date:'2099-01-01',title:'新增統計測試文章',articlePath:'/articles/future-stats-case.html'},...manifest.articles]},count:current.length+1,title:'新增統計測試文章',href:'/articles/future-stats-case.html?from=education'},
   {name:'offline static fallback',width:390,offline:true},
   {name:'unsafe external URL ignored',width:1440,body:{...manifest,articles:[{...latest,slug:'injected',date:'2099-01-01',title:'外部錯誤連結',articlePath:'https://example.invalid'},...manifest.articles]},count:current.length,title:latest.title,href:latest.articlePath+'?from=education'}
  ];
  for(const test of cases){
   const page=await browser.newPage({viewport:{width:test.width,height:900}});
   await page.route('**/data/articles-manifest.json',route=>test.offline?route.abort('failed'):route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(test.body)}));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const root=page.locator('#aml-statistics-feature');
   assert.equal(await root.count(),1,test.name+' root');
   const cards=root.locator('.aml-statistics-feature__card');
   assert.equal(await cards.count(),3,test.name+' cards');
   const expectedEducationCards=test.offline ? manifest.articles.filter(a=>a.domains?.includes('education')).length : test.body.articles.filter(a=>a.domains?.includes('education')).length;
   assert.equal(await page.locator('.aml-domain-catalog__card').count(),expectedEducationCards,test.name+' education catalog sync');
   if(test.offline){
    assert.match(await root.locator('[data-aml-stat-count]').innerText(),/目前收錄 9 篇/);
    assert.equal(await root.locator('[data-aml-stat-latest-title]').innerText(),'問了一千個人，卻沒問對人？');
   }else{
    await page.waitForFunction(n=>document.querySelector('[data-aml-stat-count]')?.textContent?.includes('目前收錄 '+n+' 篇'),test.count);
    await page.waitForFunction(title=>document.querySelector('[data-aml-stat-latest-title]')?.textContent===title,test.title);
    assert.equal(await root.locator('.aml-statistics-feature__card--story').getAttribute('href'),test.href);
   }
   const cols=await root.locator('.aml-statistics-feature__cards').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
   assert.equal(cols,test.width<900?1:3,test.name+' responsive columns');
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
   assert(overflow<=3,test.name+' horizontal overflow '+overflow);
   await root.locator('.aml-statistics-feature__card--story').focus();
   assert.equal(await root.locator('.aml-statistics-feature__card--story').evaluate(el=>document.activeElement===el),true,test.name+' keyboard focus');
   console.log('PASS',test.name);
   await page.close();
  }
  console.log('Full page browser smoke tests passed.');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
