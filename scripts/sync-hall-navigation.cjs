#!/usr/bin/env node
// Regenerate the static catalogs and primary-hall footers after manifest edits.
const fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
// Keep no-JS markup and the client-side manifest view in agreement.
function syncCounts(html, counts) {
  return html
    .replace(/(data-aml-count="([\w-]+)" data-aml-count-template="([^"]+)">)[^<]*/g,
      (_,open,key,template) => {
        if (!Number.isInteger(counts[key])) throw Error('Unknown count: '+key);
        return open + template.replace('{count}',counts[key]);
      })
    .replace(/(data-filter="([\w-]+)"[^>]*>[^<]*<span class="filter-count">\()\d+/g,
      (match,open,key) => {
        const count = counts[key === 'all' ? 'total' : key];
        return Number.isInteger(count) ? open + count : match;
      })
    .replace(/(目前共有\s*<strong>|全部文章\s*·\s*)\d+/g,(_,prefix)=>prefix+counts.total);
}

function render(manifest, read) {
  const halls = manifest.halls;
  if (!halls || Object.keys(halls).some(key => !/^[a-z0-9-]+$/.test(key))) throw Error('Invalid hall registry');
  const out = {};
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const articles = manifest.articles;
  if (articles.length !== manifest.counts.total || new Set(articles.map(x=>x.slug)).size !== articles.length) throw Error('Incomplete manifest');
  for (const file of ['articles.html','index.html','library.html']) {
    out[file] = syncCounts(read(file),manifest.counts);
  }
  const overviewFiles = Object.keys(out).length;
  for (const [key,title] of Object.entries(halls)) {
    const list = articles.filter(x=>x.domains.includes(key)).sort((a,b)=>b.date.localeCompare(a.date) || (Number(a.order)||0)-(Number(b.order)||0));
    const n = list.length;
    if (!n || n !== manifest.counts[key]) throw Error('Count: '+key);
    const url = x => x.articlePath+'?from='+key;
    const file = key+'.html';
    let page = read(file);
    if (key === 'notes') {
      const links = list.map(x=>'<li><a href="'+url(x)+'">'+esc(x.title)+'</a></li>').join('');
      page = page.replace(/<noscript><ul>[\s\S]*?<\/ul><\/noscript>/,'<noscript><ul>'+links+'</ul></noscript>')
        .replaceAll("e(x.articlePath||('/articles/'+x.slug+'.html'))", "e((x.articlePath||('/articles/'+x.slug+'.html'))+'?from=notes')");
    } else {
      const cards = list.map(x=>'<a class="aml-domain-catalog__card" href="'+url(x)+'"><div class="aml-domain-catalog__meta">'+esc(x.cardMeta||x.date)+'</div><h3>'+esc(x.title)+'</h3><p>'+esc(x.summary||'')+'</p><span class="aml-domain-catalog__read">閱讀文章 →</span></a>').join('');
      page = page.replace(/(<div class="aml-domain-catalog__grid">)\s*(?:<a class="aml-domain-catalog__card"[\s\S]*?<\/a>\s*)+(?=<\/div>)/,(_,start)=>start+cards);
    }
    page = page.replace(/(data-aml-count-template="\{count\} 篇文章">)\d+/g,(_,prefix)=>prefix+n)
      .replace(/(本領域收錄 )\d+(?= 篇文章)/g,(_,prefix)=>prefix+n)
      .replace(/((?:aml-domain-catalog__count"|id="aml-notes-count"[^>]*)><strong>)\d+/g,(_,prefix)=>prefix+n)
      .replace(/href="(\/articles\/[a-z0-9-]+\.html)"/g,(m,path)=>list.some(x=>x.articlePath===path)?'href="'+path+'?from='+key+'"':m);
    if (!list.every(x=>page.includes('href="'+url(x)+'"'))) throw Error('Catalog: '+key);
    if (key === 'captains-log') {
      const links = manifest.series[key].related.map(slug => {
        const article = articles.find(a => a.slug === slug);
        if (!article || article.domains.includes(key)) throw Error('Invalid cross-hall link: '+slug);
        return '<a href="'+article.articlePath+'">'+esc(article.title)+' →</a>';
      });
      page = page.replace(/<!-- LOG_LINKS_START -->[\s\S]*?<!-- LOG_LINKS_END -->/,
        () => '<!-- LOG_LINKS_START -->'+links.join('\n')+'<!-- LOG_LINKS_END -->');
    }
    out[file]=page;
    list.forEach((x,i)=>{
      if (x.primaryDomain!==key) return;
      if (!/^[a-z0-9-]+$/.test(x.slug)||x.articlePath!=='/articles/'+x.slug+'.html') throw Error(x.slug);
      const path=x.articlePath.slice(1);
      const card=(a,prev)=>{
        const tag=a?'a':'div';
        const label=prev?'本館上一篇':'本館下一篇';
        const text=a?(prev?'← ':'')+esc(a.title)+(prev?'':' →'):(prev?'已是本館最早一篇':'已是本館最新一篇');
        return '<'+tag+' class="aml-article-footer-nav__card aml-article-footer-nav__card--'+(prev?'prev':'next')+'"'+(a?' href="'+url(a)+'"':'')+'><small>'+label+'</small><strong>'+text+'</strong></'+tag+'>';
      };
      const f='aml-article-footer-nav';
      let html=read(path);
      if (!html.includes('id="top"')) html=html.replace(/<body\b/, '<body id="top"');
      const section=/<section\b[^>]*class="[^"]*\baml-article-footer-nav\b[^"]*"[^>]*>[\s\S]*?<\/section>/g;
      if ((html.match(section)||[]).length!==1) throw Error(path);
      out[path]=html.replace(section,old=>{
        const extra = new Map();
        for(const m of old.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)){
          const href=m[1];
          if (!href.startsWith('/') || href.startsWith('//') || ['/library.html','/articles.html',...Object.keys(halls).map(k=>'/'+k+'.html')].includes(href)) continue;
          if (href.startsWith('/articles/') && /card--|上一篇|下一篇|本館上|本館下/.test(m[0])) continue;
          extra.set(href,m[0].includes('aml-article-footer-nav__card') ? '<a href="'+href+'">'+m[2].replace(/<[^>]+>/g,' ').trim()+'</a>' : m[0]);
        }
        return '<section class="'+f+'" aria-label="文章閱讀導覽"><div class="'+f+'__head"><div class="'+f+'__eyebrow">Continue Reading · AML</div><div class="'+f+'__route">'+title+' · 第 '+(n-i)+' / '+n+' 篇</div></div><div class="'+f+'__grid">'+card(list[i+1],true)+'<div class="'+f+'__hub"><strong>'+title+'</strong><div class="'+f+'__hub-links">'+[key,...x.domains.filter(k=>k!==key)].map(k=>'<a href="/'+k+'.html">'+(k===key?'回本館':halls[k])+'</a>').join('')+'<a href="/library.html">完整館藏</a></div></div>'+card(list[i-1],false)+'</div><div class="'+f+'__utility">'+[...extra.values()].join('')+'<a href="/articles.html">主題館藏</a><a href="#top">回到頁首 ↑</a></div></section>';
      });
    });
  }
  if (Object.keys(out).length!==overviewFiles+articles.length+Object.keys(halls).length) throw Error('Missing primary hall');
  return out;
}
module.exports = { render };
if (require.main === module) {
  const out=render(JSON.parse(read('data/articles-manifest.json')),read);
  for (const [file,html] of Object.entries(out)) if(read(file)!==html){
    if(process.argv.includes('--check')){console.error('Stale hall navigation: '+file);process.exitCode=1;}
    else fs.writeFileSync(path.join(root,file),html);
  }
}
