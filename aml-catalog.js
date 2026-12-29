/* AML 4.1 public catalog. The article manifest stays authoritative for article content.
   Registry owns immutable identities and separately published nonarticle resources. */
(function(root){
  'use strict';
  const kinds={article:'原創文章',log:'航行日誌',dialogue:'星海共讀',guest:'星海來稿',comic:'動漫',tool:'互動工具',learning:'自主學習',experience:'公開體驗'};
  const kindEn={article:'Articles',log:'Captain’s Log',dialogue:'Cross-site Reading',guest:'Guest Contributions',comic:'Comics',tool:'Tools',learning:'Learning',experience:'Experiences'};
  const domainEn={ot:'Occupational Therapy & Human Occupation',pbs:'Positive Behaviour Support',management:'Management & Leadership',education:'Education & Learning',ai:'AI × Practice',mind:'Mind & Well-being',notes:'AML Notes','captains-log':'Captain’s Log'};
  const groups={dialogue:'國際交流',guest:'國際交流',log:'航行日誌',comic:'動漫',tool:'工具',learning:'學習',experience:'體驗'};
  const normalizePath=p=>String(p||'').split(/[?#]/)[0].replace(/\.html$/,'').replace(/\/$/,'')||'/';
  const norm=s=>String(s??'').normalize('NFKC').toLowerCase().trim();
  function build(manifest,registry){
    if(!Array.isArray(manifest.articles)||!Array.isArray(registry.publicRecords)||!registry.articleIdentities)throw Error('catalog source invalid');
    const seenId=new Set(),seenPath=new Set(),entries=[];
    function insert(item){
      if(!item.id||!Object.hasOwn(kinds,item.kind)||!item.title||!/^\/(?!\/)/.test(item.url)||item.url.includes('..'))throw Error('invalid catalog record');
      const path=normalizePath(item.url);
      if(seenId.has(item.id)||seenPath.has(path))throw Error('duplicate catalog id or url');
      seenId.add(item.id);seenPath.add(path);entries.push(item);
    }
    for(const a of manifest.articles){
      const ident=registry.articleIdentities[a.slug];
      // New articles without assignment have a stable slug lookup; shown as pending,
      // never guessing their historical number. Release process registers final ID.
      const kind=a.primaryDomain==='captains-log'?'log':a.kind==='guest'?'guest':'article';
      insert({id:ident?.id||'ART-S-'+a.slug.toUpperCase(),aliases:ident?.aliases||[],legacyNumber:ident?.legacyNumber??null,pendingId:!ident,kind,legacyArticle:true,title:a.title,summary:a.summary||'',url:a.articlePath,domains:a.domains||[],primaryDomain:a.primaryDomain,date:a.date,author:a.author||'Allen Mind Lab',country:a.country||'',keywords:a.keywords||[],readingPaths:a.readingPaths||[],series:a.series||[],featured:a.featured===true});
    }
    for(const e of registry.publicRecords)insert({...e,legacyArticle:false,aliases:e.aliases||[],domains:e.domains||[],keywords:e.keywords||[]});
    const count={total:entries.length,original:entries.filter(e=>e.legacyArticle).length};for(const k of Object.keys(kinds))count[k]=entries.filter(e=>e.kind===k).length;
    count.exchange=count.dialogue+count.guest;
    return {entries,halls:manifest.halls||{},count};
  }
  function mergeSearch(old,catalog){
    const entries=new Map();for(const x of old||[])entries.set(normalizePath(x.url),x);
    for(const e of catalog.entries){
      const key=normalizePath(e.url);
      let prior=entries.get(key);
      for(const alias of e.urlAliases||[]){const k=normalizePath(alias);prior=prior||entries.get(k);entries.delete(k)}
      const type=e.legacyArticle?'文章':groups[e.kind]||'資源';
      const category=e.legacyArticle?(prior?.category||catalog.halls[e.primaryDomain]||kinds[e.kind]):kinds[e.kind];
      const keys=[prior?.keywords,e.id,...(e.aliases||[]),...(e.keywords||[]),...(e.domains||[]).map(d=>catalog.halls[d]||d),...(e.domains||[]).map(d=>domainEn[d]||''),kindEn[e.kind],e.author,e.country].filter(Boolean).join(' ');
      entries.set(key,{...prior,title:e.title,url:e.url,type,legacyType:prior?.type,kind:e.kind,category,summary:e.summary||prior?.summary||'',keywords:keys,date:e.date||prior?.date||'',catalogId:e.id,catalogAliases:e.aliases||[]});
    }
    const hall=entries.get('/exchange');if(hall)entries.set('/exchange',{...hall,title:'星海交流館 Starbridge Exchange',category:'星海交流館',keywords:String(hall.keywords||'')+' 星海交流館 交流互動館 國際交流 星海來稿 星海共讀 AML 觀點回應'});
    return [...entries.values()];
  }
  const matches=(e,query,kind,domain,halls)=>(
    (!kind||e.kind===kind)&&(!domain||e.domains.includes(domain))&&
    norm(query).split(/\s+/).filter(Boolean).every(t=>norm([e.id,e.legacyNumber?'第'+e.legacyNumber+'篇':'',...(e.aliases||[]),e.title,e.summary,e.author,e.country,...(e.keywords||[]),...e.domains.map(d=>halls[d]||d),...e.domains.map(d=>domainEn[d]||''),kindEn[e.kind]].join(' ')).includes(t)));
  let pending;
  function load(){
    if(!pending)pending=Promise.all(['/data/articles-manifest.json','/data/catalog-registry.json'].map(path=>fetch(path,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('catalog unavailable');return r.json()}))).then(([m,r])=>build(m,r)).catch(err=>{pending=null;throw err});
    return pending;
  }
  function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
  function mount(catalog){
    document.querySelectorAll('[data-catalog-count]').forEach(n=>{const k=n.dataset.catalogCount;n.textContent=Number.isInteger(catalog.count[k])?String(catalog.count[k]):'—'});
    const section=document.getElementById('master-catalog');if(!section)return;
    const q=section.querySelector('#catalog-query'),kind=section.querySelector('#catalog-kind'),domain=section.querySelector('#catalog-domain'),result=section.querySelector('#catalog-results'),status=section.querySelector('#catalog-status'),more=section.querySelector('#catalog-more');
    for(const [k,v] of Object.entries(kinds)){const o=el('option',v+' · '+kindEn[k]);o.value=k;kind.append(o)}
    for(const [k,v] of Object.entries(catalog.halls)){const o=el('option',v+(domainEn[k]?' · '+domainEn[k]:''));o.value=k;domain.append(o)}
    let limit=12;
    function render(reset){
      if(reset)limit=12;
      const found=catalog.entries.filter(e=>matches(e,q.value,kind.value,domain.value,catalog.halls)).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||a.id.localeCompare(b.id));
      result.replaceChildren();
      for(const e of found.slice(0,limit)){
        const a=el('a',undefined,'catalog-result');a.href=e.url;
        a.append(el('span',e.id+(e.pendingId?'（待確認）':'')+' · '+kinds[e.kind],'catalog-meta'),el('strong',e.title),el('span',e.domains.map(d=>catalog.halls[d]||d).join(' · '),'catalog-meta'),el('p',e.summary||'前往館藏內容'));
        result.append(a);
      }
      status.textContent='找到 '+found.length+' 件館藏，顯示 '+Math.min(limit,found.length)+' 件'+(found.length?'':'；請調整搜尋條件');
      more.hidden=limit>=found.length;
    }
    q.addEventListener('input',()=>render(true));kind.addEventListener('change',()=>render(true));domain.addEventListener('change',()=>render(true));more.addEventListener('click',()=>{limit+=12;render(false);const first=result.children[limit-12];if(first)first.focus()});section.querySelector('#catalog-form').addEventListener('submit',e=>{e.preventDefault();render(true)});
    render(true);
  }
  root.AMLCatalog={build,mergeSearch,matches,load,kinds,normalizePath};
  if(typeof document!=='undefined'&&(document.querySelector('[data-catalog-count]')||document.getElementById('master-catalog'))){
    load().then(mount).catch(()=>{const s=document.getElementById('catalog-status');if(s)s.textContent='統一館藏載入失敗，可繼續使用下方原有文章搜尋。'});
  }
})(typeof window!=='undefined'?window:globalThis);
