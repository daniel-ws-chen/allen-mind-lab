import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Explicit indexable sitemap + manifest, never crawl secret/private directories.
export function buildAnalytics(dist) {
  const read = file => readFileSync(join(dist,file),'utf8');
  const manifest = JSON.parse(read('data/articles-manifest.json'));
  const pages = Object.create(null);
  const register = (path, file, type) => {
    if (!/^\/[a-zA-Z0-9/_-]*$/.test(path) || !existsSync(join(dist,file))) return;
    pages[path] = {file,type};
  };
  for (const entry of read('sitemap.xml').matchAll(/<loc>(https:\/\/allenmindlab\.com\/[^<]*)<\/loc>/g)) {
    const raw = new URL(entry[1]).pathname;
    if (/^\/(?:secret-garden|sera-phina|aml-kids|go)(?:\/|$)/.test(raw) || /\/articles\//.test(raw)) continue;
    const path = raw.replace(/\/index\.html$/,'/').replace(/\.html$/,'');
    const file = path.endsWith('/') ? path.slice(1)+'index.html' : path.slice(1)+'.html';
    register(path,file,'page');
  }
  // Public garden entry points only. No private lounges, administrative or captain routes.
  for (const path of ['/secret-garden/','/secret-garden/starlight-lounge/']) {
    register(path,path.slice(1)+'index.html','page');
  }
  for (const article of manifest.articles) {
    const path = article.articlePath.replace(/\.html$/,'');
    register(path,article.articlePath.slice(1),'article');
  }
  const newsTitles=Object.create(null);
  for (const [path, {file,type}] of Object.entries(pages)) {
    const html = read(file);
    if(/^\/news\/[a-z0-9-]+$/.test(path)){
      const title=html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.split('｜SONN')[0].trim();
      if(title)newsTitles[path]=title.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
    }
    if (!/<\/body>/i.test(html)) continue;
    const tag = '<script defer src="/aml-analytics.js" data-aml-analytics-path="'+path+'" data-aml-analytics-type="'+type+'"></script>';
    writeFileSync(join(dist,file),html.replace(/<\/head>/i,'<link rel="stylesheet" href="/aml-analytics.css"></head>').replace(/<\/body>/i,tag+'</body>'));
  }
  writeFileSync(join(dist,'data/analytics-pages.json'),JSON.stringify(Object.fromEntries(Object.entries(pages).map(([path,{type}])=>[path,type]))));
  writeFileSync(join(dist,'data/analytics-news-titles.json'),JSON.stringify(newsTitles));
  return {pages:Object.keys(pages).length,articles:Object.values(pages).filter(x=>x.type==='article').length};
}
