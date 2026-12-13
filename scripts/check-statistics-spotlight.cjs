#!/usr/bin/env node
'use strict';
// Dependency-free safety regression checks for AML statistics spotlight.
// This script reads the COMPLETE education.html from the checked-out branch,
// but does not modify site files, create build outputs, or deploy.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('education.html', 'utf8');
const mainData = JSON.parse(fs.readFileSync('data/articles-manifest.json', 'utf8'));
const scriptMatch = html.match(/<script id="aml-statistics-spotlight-sync">([\s\S]*?)<\/script>/);
assert(scriptMatch, 'Statistics spotlight sync script must exist');
assert.equal((html.match(/id="aml-statistics-spotlight-sync"/g)||[]).length, 1);
const staticEducationCards=(html.match(/class="aml-domain-catalog__card"/g)||[]).length;
assert(staticEducationCards>=26, 'Do not lose existing 26 education fallback cards');
assert(html.includes('<nav') && html.includes('<footer'), 'Preserve global navigation and footer');
const script = new vm.Script(scriptMatch[1], {filename:'education.html:statistics-spotlight'});
const selectors = [
 '[data-aml-stat-count]', '.aml-statistics-feature__card--story',
 '[data-aml-stat-latest-meta]', '[data-aml-stat-latest-title]',
 '[data-aml-stat-latest-summary]', '[data-aml-stat-list-label]',
 '[data-aml-stat-list-description]'
];

async function scenario(label, source, expected, opts={}) {
 const nodes = {};
 for (const key of selectors) nodes[key] = {textContent:'STATIC_FALLBACK', href:'/articles/election-polling-population-slider.html'};
 const root = {querySelector: key => opts.missingNode && key===selectors[0] ? null : nodes[key]};
 const document = {getElementById: key => key==='aml-statistics-feature' ? root : null};
 const fetch = async () => {
   if(opts.offline) throw new Error('Simulated network failure');
   return {ok:true,json:async()=>source};
 };
 const context = vm.createContext({document,fetch});
 script.runInContext(context);
 // Promise callbacks settle over several microtasks.
 for(let n=0;n<12;n++) await Promise.resolve();
 for(const [field,value] of Object.entries(expected)) {
   const [sel,prop='textContent']=field.split('::');
   assert.equal(nodes[sel][prop], value, label+': '+field);
 }
 console.log('PASS',label);
}

async function main(){
 const stats = mainData.articles.filter(a=>Array.isArray(a.readingPaths)&&a.readingPaths.includes('statistics-evidence'));
 assert(stats.length > 0, 'The statistics series must contain at least one article');
 const latest=stats.toSorted((a,b)=>b.date.localeCompare(a.date))[0];
 await scenario('normal existing articles',mainData,{
   '[data-aml-stat-count]':'目前收錄 '+stats.length+' 篇系列文章 · 一條八階段閱讀航線',
   '[data-aml-stat-latest-title]':latest.title,
   '.aml-statistics-feature__card--story::href':latest.articlePath+'?from=education'
 });
 const future=structuredClone(mainData);
 future.articles.unshift({...latest,slug:'sample-statistics-future',title:'新增測試文章',date:'2099-01-01',articlePath:'/articles/sample-statistics-future.html'});
 await scenario('new statistics article',future,{
   '[data-aml-stat-count]':'目前收錄 '+(stats.length+1)+' 篇系列文章 · 一條八階段閱讀航線',
   '[data-aml-stat-latest-title]':'新增測試文章',
   '.aml-statistics-feature__card--story::href':'/articles/sample-statistics-future.html?from=education'
 });
 await scenario('offline fallback',mainData,{
   '[data-aml-stat-count]':'STATIC_FALLBACK',
   '[data-aml-stat-latest-title]':'STATIC_FALLBACK'
 },{offline:true});
 await scenario('missing node fallback',mainData,{
   '[data-aml-stat-count]':'STATIC_FALLBACK'
 },{missingNode:true});
 const malicious=structuredClone(mainData);
 malicious.articles.unshift({...latest,date:'2099-01-01',title:'外部連結測試',articlePath:'https://example.invalid/outside.html'});
 await scenario('invalid URL excluded',malicious,{
   '[data-aml-stat-latest-title]':latest.title,
   '.aml-statistics-feature__card--story::href':latest.articlePath+'?from=education'
 });
 console.log('All statistics spotlight safety checks passed.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
