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
assert.equal((html.match(/class="aml-domain-catalog__card"/g)||[]).length, 26, 'Preserve 26 static education cards');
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
 assert.equal(stats.length,9,'Current fixture should contain nine statistics entries');
 const latest=stats.toSorted((a,b)=>b.date.localeCompare(a.date))[0];
 await scenario('normal 9',mainData,{
   '[data-aml-stat-count]':'目前收錄 9 篇系列文章 · 一條八階段閱讀航線',
   '[data-aml-stat-latest-title]':latest.title,
   '.aml-statistics-feature__card--story::href':latest.articlePath
 });
 const future=structuredClone(mainData);
 future.articles.unshift({...latest,slug:'sample-statistics-ten',title:'第十篇測試',date:'2026-12-01',articlePath:'/articles/sample-statistics-ten.html'});
 await scenario('new tenth article',future,{
   '[data-aml-stat-count]':'目前收錄 10 篇系列文章 · 一條八階段閱讀航線',
   '[data-aml-stat-latest-title]':'第十篇測試',
   '.aml-statistics-feature__card--story::href':'/articles/sample-statistics-ten.html'
 });
 await scenario('offline fallback',mainData,{
   '[data-aml-stat-count]':'STATIC_FALLBACK',
   '[data-aml-stat-latest-title]':'STATIC_FALLBACK'
 },{offline:true});
 await scenario('missing node fallback',mainData,{
   '[data-aml-stat-count]':'STATIC_FALLBACK'
 },{missingNode:true});
 const malicious=structuredClone(mainData);
 malicious.articles.unshift({...latest,date:'2026-12-01',title:'外部連結測試',articlePath:'https://example.invalid/outside.html'});
 await scenario('invalid URL excluded',malicious,{
   '[data-aml-stat-latest-title]':latest.title,
   '.aml-statistics-feature__card--story::href':latest.articlePath
 });
 console.log('All statistics spotlight safety checks passed.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
