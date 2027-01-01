const PREFIX = '/api/garden-analytics/';
const json = (body,status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function taipeiDay(date=new Date()) {
  return new Date(date.getTime()+8*3600000).toISOString().slice(0,10);
}
export function periodStart(period,day) {
  if(period==='today') return day;
  if(period==='week'||period==='30days') return new Date(Date.parse(day+'T00:00:00Z')-(period==='week'?6:29)*86400000).toISOString().slice(0,10);
  if(period==='month') return day.slice(0,7)+'-01';
  if(period==='year') return day.slice(0,4)+'-01-01';
  return '0000-01-01';
}
const isNews=path=>/^\/news\/[a-z0-9-]+$/.test(path);
const validPeriod = new Set(['today','week','30days','month','year','all']);
const bot = /bot|crawler|spider|headless|preview|slurp|curl|wget|python|facebookexternalhit/i;
async function assetJson(env,url,path) {
  const res=await env.ASSETS.fetch(new Request(new URL(path,url.origin)));
  if(!res.ok) throw Error('analytics catalog unavailable');
  return res.json();
}
export async function handleAnalytics(request,env,url=new URL(request.url)) {
  if (!url.pathname.startsWith(PREFIX)) return null;
  if(!env.ANALYTICS_DB) return json({ok:false,status:'not-configured'},503);
  const db=env.ANALYTICS_DB, endpoint=url.pathname.slice(PREFIX.length), day=taipeiDay();
  try {
    if(endpoint==='view' && request.method==='POST') {
      // A PR preview may share the D1 binding; never count preview visits.
      if(url.origin!=='https://allenmindlab.com') return json({ok:true,counted:false});
      if(request.headers.get('Origin')!==url.origin || request.headers.get('Sec-Fetch-Site')!=='same-origin' ||
        !request.headers.get('Content-Type')?.startsWith('application/json')) return json({ok:false},403);
      if(!env.ANALYTICS_LIMIT) return json({ok:false,status:'not-configured'},503);
      if(bot.test(request.headers.get('User-Agent')||'') || !request.headers.get('User-Agent') ||
        request.headers.get('Sec-GPC')==='1' || request.headers.get('DNT')==='1') return json({ok:true,counted:false});
      const ip=request.headers.get('CF-Connecting-IP');
      if(!ip) return json({ok:false},403);
      // CF platform rate limiter only; IP is not written to D1 or returned.
      if(!(await env.ANALYTICS_LIMIT.limit({key:ip})).success) return json({ok:false},429);
      if (Number(request.headers.get("Content-Length")||0)>512) return json({ok:false},413);
      const bytes=await request.text();
      if(bytes.length>512) return json({ok:false},413);
      const {path}=JSON.parse(bytes);
      if(typeof path!=='string'||path.length>180) return json({ok:false},400);
      const pages=await assetJson(env,url,'/data/analytics-pages.json');
      if(!Object.hasOwn(pages,path)) return json({ok:false},404);
      await db.batch([
        db.prepare('INSERT INTO analytics_daily(day,path,kind,views) VALUES(?,?,?,1) ON CONFLICT(day,path) DO UPDATE SET views=views+1').bind(day,path,pages[path]),
        db.prepare("INSERT OR IGNORE INTO analytics_metadata(key,value) VALUES('first_day',?)").bind(day)
      ]);
      return json({ok:true,counted:true});
    }
    if(request.method!=='GET') return json({ok:false},405);
    if(endpoint==='total') {
      // Same date bounds and rows as summary?period=all, without loading article metadata or ranking/trend data.
      const row=await db.prepare('SELECT COALESCE(SUM(views),0) AS total FROM analytics_daily WHERE day>=? AND day<=?').bind(periodStart('all',day),day).first();
      return json({ok:true,total:Number(row.total)});
    }
    if(endpoint==='count') {
      const path=url.searchParams.get('path')||'';
      const pages=await assetJson(env,url,'/data/analytics-pages.json');
      if(pages[path]!=='article' && !(pages[path]==='page'&&(/^\/comics\/[a-z0-9-]+$/.test(path)||isNews(path)))) return json({ok:false},404);
      const row=await db.prepare('SELECT COALESCE(SUM(views),0) AS views FROM analytics_daily WHERE path=?').bind(path).first();
      return json({ok:true,views:Number(row.views)});
    }
    if(endpoint==='summary') {
      const period=url.searchParams.get('period')||'month';
      if(!validPeriod.has(period)) return json({ok:false},400);
      const start=periodStart(period,day);
      const [manifest,pages,first,counts,trend,today,registry,newsTitles]=await Promise.all([
        assetJson(env,url,'/data/articles-manifest.json'),
        assetJson(env,url,'/data/analytics-pages.json'),
        db.prepare("SELECT value FROM analytics_metadata WHERE key='first_day'").first(),
        db.prepare('SELECT path, kind, SUM(views) AS views FROM analytics_daily WHERE day>=? AND day<=? GROUP BY path,kind').bind(start,day).all(),
        db.prepare("SELECT "+(period==='all'||period==='year'?'substr(day,1,7)':'day')+" AS bucket, path, kind, SUM(views) AS views FROM analytics_daily WHERE day>=? AND day<=? GROUP BY bucket,path,kind ORDER BY bucket").bind(start,day).all(),
        db.prepare('SELECT COALESCE(SUM(views),0) AS views FROM analytics_daily WHERE day=?').bind(day).first(),
        assetJson(env,url,'/data/catalog-registry.json').catch(()=>null),
        assetJson(env,url,'/data/analytics-news-titles.json').catch(()=>({}))
      ]);
      const articles=new Map(manifest.articles.map(a=>[a.articlePath.replace(/\.html$/,''),a]));
      const comicPaths=new Set(Object.entries(pages).filter(([path,kind])=>kind==='page'&&/^\/comics\/[a-z0-9-]+$/.test(path)).map(([path])=>path));
      const comicTitles=new Map((Array.isArray(registry?.publicRecords)?registry.publicRecords:[]).filter(r=>r.kind==='comic'&&typeof r.url==='string'&&typeof r.title==='string').map(r=>[r.url.replace(/\.html$/,''),r.title]));
      const newsPaths=new Set(Object.entries(pages).filter(([path,kind])=>kind==='page'&&isNews(path)).map(([path])=>path));
      let total=0, articleViews=0, comicViews=0, newsViews=0;
      const comicRankings=[],newsRankings=[];
      const rankings=[], halls=Object.fromEntries(Object.entries(manifest.halls).map(([id,name])=>[id,{id,name,views:0,articleCount:manifest.articles.filter(a=>a.domains.includes(id)).length}]));
      halls.news={id:'news',name:'星海新聞台',views:0,articleCount:newsPaths.size};
      const fleet=halls['captains-log'];
      if(fleet){fleet.name+='（含動漫）';fleet.comicCount=comicPaths.size;fleet.itemCount=fleet.articleCount+fleet.comicCount;}
      for(const {path,kind,views} of counts.results) {
        total+=Number(views);
        if(kind!=='article'){
          if(kind==='page'&&comicPaths.has(path)){
            const n=Number(views);comicViews+=n;
            if(fleet)fleet.views+=n;
            comicRankings.push({path,title:comicTitles.get(path)||path.split('/').pop(),views:n});
          }
          if(kind==='page'&&newsPaths.has(path)){
            const n=Number(views);newsViews+=n;halls.news.views+=n;
            newsRankings.push({path,title:typeof newsTitles?.[path]==='string'?newsTitles[path]:path.split('/').pop(),views:n});
          }
          continue;
        }
        articleViews+=Number(views);
        const a=articles.get(path);
        if(!a) continue;
        rankings.push({path,title:a.title,views:Number(views),domains:a.domains});
        for(const domain of a.domains) if(halls[domain]) halls[domain].views+=Number(views);
      }
      const buckets=new Map();
      for(const {bucket,path,kind,views} of trend.results) {
        const row=buckets.get(bucket)||{bucket,total:0,articles:0,halls:{}};
        row.total+=Number(views); if(kind==='article') {row.articles+=Number(views); for(const id of articles.get(path)?.domains||[]) row.halls[id]=(row.halls[id]||0)+Number(views);}
        if(kind==='page'&&comicPaths.has(path)){
          row.halls['works-comic']=(row.halls['works-comic']||0)+Number(views);
          if(fleet)row.halls['captains-log']=(row.halls['captains-log']||0)+Number(views);
        }
        if(kind==='page'&&newsPaths.has(path))row.halls.news=(row.halls.news||0)+Number(views);
        buckets.set(bucket,row);
      }
      // Fill data gaps after first observed day only, so zero days are not visually compressed.
      const monthly=period==='all'||period==='year';
      if(first?.value && first.value<=day) {
        const begin=first.value>start?first.value:start;
        let cur=new Date((monthly?begin.slice(0,7)+'-01':begin)+'T00:00:00Z');
        const end=new Date(day+'T00:00:00Z');
        while(cur<=end) {const bucket=cur.toISOString().slice(0,monthly?7:10);if(!buckets.has(bucket))buckets.set(bucket,{bucket,total:0,articles:0,halls:{}});if(monthly)cur.setUTCMonth(cur.getUTCMonth()+1);else cur.setUTCDate(cur.getUTCDate()+1);}
      }
      rankings.sort((a,b)=>b.views-a.views||a.path.localeCompare(b.path));
      comicRankings.sort((a,b)=>b.views-a.views||a.path.localeCompare(b.path));
      newsRankings.sort((a,b)=>b.views-a.views||a.path.localeCompare(b.path));
      return json({ok:true,period,day,firstDay:first?.value||null,total,articleViews,otherViews:total-articleViews,
        todayTotal:Number(today.views),articleCount:manifest.articles.length,comicCount:comicPaths.size,comicViews,comicRankings,newsCount:newsPaths.size,newsViews,newsRankings,halls:Object.values(halls),rankings,trend:[...buckets.values()].sort((a,b)=>a.bucket.localeCompare(b.bucket))});
    }
    return json({ok:false},404);
  } catch (_) {return json({ok:false,status:'unavailable'},503);}
}
