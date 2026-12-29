const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'..');
require(path.join(base,'aml-catalog.js'));
const read=p=>JSON.parse(fs.readFileSync(path.join(base,p),'utf8'));
const manifest=read('data/articles-manifest.json'), registry=read('data/catalog-registry.json');
const c=globalThis.AMLCatalog.build(manifest,registry);
assert.equal(c.count.original,manifest.articles.length);
assert.equal(c.count.total,c.entries.length);
assert.equal(c.count.total,Object.keys(globalThis.AMLCatalog.kinds).reduce((n,k)=>n+c.count[k],0));
assert.equal(c.entries.filter(e=>e.pendingId).length,0,'Register every article identity before publication');
assert.equal(Object.keys(registry.articleIdentities).length,manifest.articles.length);
const codes=new Set(),urls=new Set();
for(const e of c.entries){
 for(const id of [e.id,...e.aliases].filter(x=>/^(ART-|LOG-|SE-|DIA-|COM-|TOOL-|EDU-|EXP-)/.test(x))){assert(!codes.has(id),'Duplicate ID/alias: '+id);codes.add(id)}
 for(const u of [e.url,...(e.urlAliases||[])]){const p=globalThis.AMLCatalog.normalizePath(u);assert(!urls.has(p),'Duplicate URL: '+p);urls.add(p)}
 for(const d of e.domains)assert(Object.hasOwn(manifest.halls,d),'Invalid domain: '+d);
}
const old=JSON.parse(fs.readFileSync(path.join(base,'search-index.js'),'utf8').replace(/^window\.AML_SEARCH_INDEX\s*=\s*/,'').replace(/;\s*$/,''));
const merged=globalThis.AMLCatalog.mergeSearch(old,c);
assert.equal(new Set(merged.map(e=>globalThis.AMLCatalog.normalizePath(e.url))).size,merged.length);
assert(merged.some(e=>e.catalogId==='DIA-001'&&e.type==='國際交流'));
assert(merged.some(e=>e.catalogId==='ART-0131'&&e.type==='文章'));
assert(merged.some(e=>e.catalogId==='LOG-003'&&e.type==='文章'&&e.catalogAliases.includes('ART-0133')));
assert(merged.some(e=>e.catalogId==='COM-003'&&e.type==='動漫'));
assert(merged.some(e=>e.catalogId==='COM-004'&&e.type==='動漫'));
assert(c.count.comic>=4);
assert(c.entries.some(e=>globalThis.AMLCatalog.matches(e,'ART-0133','log','captains-log',c.halls)));
assert(!c.entries.some(e=>globalThis.AMLCatalog.matches(e,'DIA-001','comic','',c.halls)));
assert(c.entries.some(e=>globalThis.AMLCatalog.matches(e,'DIA-001','dialogue','education',c.halls)));
for(const e of old)assert(merged.some(x=>globalThis.AMLCatalog.normalizePath(x.url)===globalThis.AMLCatalog.normalizePath(e.url)||registry.publicRecords.some(r=>(r.urlAliases||[]).includes(e.url)&&x.url===r.url)),'Lost search destination '+e.url);
console.log(JSON.stringify(c.count,null,2));

assert(c.entries.some(e=>globalThis.AMLCatalog.matches(e,'guest contributions','guest','',c.halls))===c.entries.some(e=>e.kind==='guest'));
assert(c.entries.some(e=>globalThis.AMLCatalog.matches(e,'Management','article','management',c.halls)));
assert(c.entries.some(e=>globalThis.AMLCatalog.matches(e,'Cross-site Reading','dialogue','',c.halls)));
assert(merged.some(e=>e.catalogId==='DIA-001'&&e.keywords.includes('Cross-site Reading')));
