(() => {
  'use strict';
  const script=document.currentScript;
  const path=script?.dataset.amlAnalyticsPath;
  if (!path || window.__amlAnalyticsLoaded) return;
  window.__amlAnalyticsLoaded=true;
  const API='/api/garden-analytics/';
  const PREFIX='aml.analytics.';
  const fmt=n=>Number(n).toLocaleString('zh-TW');
  const get=key=>{try{return localStorage.getItem(PREFIX+key)}catch{return null}};
  const set=(key,val)=>{try{localStorage.setItem(PREFIX+key,val);return true}catch{return false}};
  const optout=()=>get('optout')==='1'||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
  async function api(endpoint,opts) {
    const response=await fetch(API+endpoint,{...opts,credentials:'same-origin',cache:'no-store',referrerPolicy:'no-referrer'});
    if(!response.ok) throw Error('analytics unavailable');
    const data=await response.json(); if(!data.ok) throw Error('analytics unavailable'); return data;
  }
  const e=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el};
  const article=script.dataset.amlAnalyticsType==='article';
  const comic=script.dataset.amlAnalyticsType==='page'&&/^\/comics\/[a-z0-9-]+$/.test(path);
  const news=script.dataset.amlAnalyticsType==='page'&&/^\/news\/[a-z0-9-]+$/.test(path);
  const countLabel=news?'新聞瀏覽':comic?'漫畫瀏覽':'文章點閱';
  let count;
  async function updateCount(){
    if(!count)return;
    try{const data=await api('count?path='+encodeURIComponent(path)); count.textContent='累計'+countLabel+' '+fmt(data.views)+' 次';}
    catch{count.textContent=countLabel+'統計暫時無法取得';}
  }
  if(article){
    const footer=document.querySelector('.aml-article-footer-nav');
    if(footer){count=e('p', '載入文章點閱統計…','aml-analytics-count');footer.before(count);updateCount();}
  }
  if(comic){count=document.querySelector('[data-aml-comic-count]');updateCount();}
  if(news){const header=document.querySelector('.sonn-post-header');if(header){count=e('p','載入新聞瀏覽統計…','aml-analytics-count');header.after(count);updateCount();}}
  // Read-only homepage total; use the identical dataset as the library dashboard.
  const homeTotal=document.querySelector('[data-aml-analytics-total]');
  let homeTotalSerial=0;
  async function updateHomeTotal(){
    if(!homeTotal)return;
    const token=++homeTotalSerial;
    try{
      const data=await api('total');
      if(!Number.isSafeInteger(data.total)||data.total<0)throw Error('invalid total');
      if(token!==homeTotalSerial)return;
      homeTotal.textContent=fmt(data.total);
      homeTotal.removeAttribute('aria-label');
    }catch{
      if(token!==homeTotalSerial)return;
      homeTotal.textContent='—';
      homeTotal.setAttribute('aria-label','累計瀏覽統計暫時無法取得');
    }
  }
  if(homeTotal){
    updateHomeTotal();
    window.addEventListener('pageshow',event=>{if(event.persisted)updateHomeTotal()});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')updateHomeTotal()});
  }
  async function record(){
    if(document.visibilityState!=='visible'||optout()) return;
    // Local per-page timestamp only; no user ID, session identifier or cookie.
    const key='seen:'+path;
    if(Date.now()-Number(get(key)||0)<30*60*1000)return;
    // If storage is unavailable, do not count; avoid refresh inflation.
    if(!set(key,String(Date.now())))return;
    try{const result=await api('view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({path})});if(result.counted){updateCount();updateHomeTotal();dashboardRefresh?.();}}
    catch{try{localStorage.removeItem(PREFIX+key)}catch{}}
  }
  let timer;
  const schedule=()=>{clearTimeout(timer);if(document.visibilityState==='visible')timer=setTimeout(record,2000)};
  document.addEventListener('visibilitychange',schedule);
  schedule();
  let dashboardRefresh;
  const root=document.querySelector('[data-aml-analytics-dashboard]');
  if(!root)return;
  const q=selector=>root.querySelector(selector);
  const period=q('[data-period]'), hall=q('[data-hall]'), state=q('[data-state]'), cards=q('[data-cards]');
  const chart=q('[data-trend]'), periodTotal=q('[data-period-total]'), halls=q('[data-halls]'), rank=q('[data-rank]');
  const button=q('[data-optout]'), metric=q('[data-hall-metric]'), share=q('[data-share]'), legend=q('[data-legend]');
  let current,serial=0;
  const decimal=n=>Number(n).toLocaleString('zh-TW',{maximumFractionDigits:2});
  const chosenName=()=>hall.options[hall.selectedIndex]?.text||'全部館藏';
  function reflectOptout(){button.textContent=get('optout')==='1'?'允許此瀏覽器納入統計':'不將此瀏覽器納入統計';button.setAttribute('aria-pressed',String(get('optout')==='1'));}
  reflectOptout();
  button.addEventListener('click',()=>{const ok=set('optout',get('optout')==='1'?'0':'1');reflectOptout();if(!ok)state.textContent='瀏覽器不允許儲存統計偏好。';});
  function ranking(){
    if(!current)return;
    q('[data-rank-context]').textContent=period.options[period.selectedIndex].text+' · '+chosenName();
    rank.replaceChildren();
    const chosen=hall.value, articles=current.rankings||[], comics=current.comicRankings||[], news=current.newsRankings||[];
    const matches=(chosen==='all'?[...articles,...comics,...news]:chosen==='works-article'?articles:chosen==='works-comic'?comics:chosen==='news'?news:chosen==='captains-log'?[...articles.filter(a=>a.domains.includes(chosen)),...comics]:articles.filter(a=>a.domains.includes(chosen))).slice().sort((a,b)=>b.views-a.views||a.path.localeCompare(b.path)).slice(0,10);
    if(!matches.length){rank.append(e('li','此期間尚無點閱紀錄','aml-analytics-empty'));return;}
    for(const item of matches){
      const li=e('li'), a=e('a',item.title);
      if(/^\/(articles|comics|news)\/[a-z0-9-]+$/.test(item.path)) a.href=item.path;
      li.append(a,e('strong',fmt(item.views)+' 次'));rank.append(li);
    }
  }
  function renderHalls(){
    if(!current)return;
    halls.replaceChildren();
    const average=metric.value==='average';
    const entries=current.halls.map(h=>({...h,value:average?((h.itemCount??h.articleCount)?h.views/(h.itemCount??h.articleCount):0):h.views})).sort((a,b)=>b.value-a.value);
    const max=Math.max(1,...entries.map(h=>h.value));
    for(const h of entries){
      const row=e('div',undefined,'aml-analytics-bar-row'), label=e('span',h.name), value=e('strong',average?decimal(h.value)+' 次／篇':fmt(h.views)+' 次');
      const track=e('div',undefined,'aml-analytics-bar-track'), fill=e('span');
      track.setAttribute('aria-hidden','true');fill.style.width=(100*h.value/max)+'%';track.append(fill);
      row.append(label,value,track,e('small',fmt(h.itemCount??h.articleCount)+' 篇館藏'+(h.comicCount?'（日誌 '+fmt(h.articleCount)+' · 漫畫 '+fmt(h.comicCount)+'）':'')));halls.append(row);
    }
  }
  const svg=(tag,attrs={})=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));return node};
  function renderTrend(){
    if(!current)return;
    const chosen=hall.value, all=chosen==='all';
    const trend=current.trend.map(d=>{const n=chosen==='works-article'?d.articles:d.halls?.[chosen]||0;return all?d:{bucket:d.bucket,total:n,articles:n};});
    const n=all?current.total:chosen==='works-article'?current.articleViews:chosen==='works-comic'?current.comicViews:current.halls.find(h=>h.id===chosen)?.views||0;
    const works=(current.articleViews||0)+(current.comicViews||0)+(current.newsViews||0);
    q('[data-period-label]').textContent=all?'選定期間網站瀏覽':'選定分類瀏覽';
    q('[data-share-label]').textContent=all?'作品瀏覽占全站比例':'分類瀏覽占全站比例';
    periodTotal.textContent=fmt(n)+' 次';
    share.textContent=current.total?decimal(100*(all?works:n)/current.total)+'%':'—';
    legend.replaceChildren();
    if(all)legend.append(e('span','網站瀏覽','aml-analytics-legend-site'));
    legend.append(e('span',all?'文章點閱':chosenName()+' · 瀏覽','aml-analytics-legend-article'));
    chart.replaceChildren();
    if(!trend.length){chart.append(e('p','此期間尚無點閱紀錄。','aml-analytics-empty'));return;}
    const max=Math.max(1,...trend.map(d=>d.total)), step=Math.max(1,Math.ceil(max/4)), ceiling=step*4;
    const w=720,h=225,left=55,right=18,top=12,bottom=32,plot=w-left-right;
    const x=i=>left+(trend.length===1?plot/2:i*plot/(trend.length-1));
    const y=v=>top+(h-top-bottom)*(1-v/ceiling);
    const graphic=svg('svg',{viewBox:'0 0 '+w+' '+h,'aria-hidden':'true',class:'aml-analytics-linechart'});
    for(let i=0;i<=4;i++){
      const yy=y(i*step), line=svg('line',{x1:left,y1:yy,x2:w-right,y2:yy,class:'aml-analytics-gridline'});
      const label=svg('text',{x:left-8,y:yy+4,'text-anchor':'end',class:'aml-analytics-axis-label'});label.textContent=fmt(i*step);graphic.append(line,label);
    }
    const labels=[...new Set([0,Math.floor((trend.length-1)/2),trend.length-1])];
    for(const i of labels){const t=svg('text',{x:x(i),y:h-7,'text-anchor':trend.length===1?'middle':i===0?'start':i===trend.length-1?'end':'middle',class:'aml-analytics-axis-label'});t.textContent=trend[i].bucket;graphic.append(t);}
    const series=all?[['total','site'],['articles','article']]:[['articles','article']];
    for(const [key,cls] of series){
      graphic.append(svg('polyline',{points:trend.map((d,i)=>x(i)+','+y(d[key])).join(' '),class:'aml-analytics-line-'+cls,fill:'none'}));
      if(trend.length<=31)for(let i=0;i<trend.length;i++){const dot=svg('circle',{cx:x(i),cy:y(trend[i][key]),r:trend.length===1?6:3,class:'aml-analytics-dot-'+cls});const title=svg('title');title.textContent=trend[i].bucket+'：'+fmt(trend[i][key])+' 次';dot.append(title);graphic.append(dot);}
    }
    const details=e('details'), summary=e('summary','查看趨勢數據表'), table=e('table'), head=e('thead'), tr=e('tr');
    for(const label of all?['日期／月份','網站瀏覽','文章點閱']:['日期／月份','分類瀏覽']){const th=e('th',label);th.scope='col';tr.append(th);}
    head.append(tr);table.append(head);const body=e('tbody');
    for(const d of trend){const row=e('tr');for(const v of all?[d.bucket,fmt(d.total),fmt(d.articles)]:[d.bucket,fmt(d.articles)])row.append(e('td',v));body.append(row);}
    table.append(body);details.append(summary,table);chart.append(graphic,details);
  }
  function render(data,all){
    current=data;
    const values={total:all.total,articleViews:all.articleViews,todayTotal:all.todayTotal,articleCount:all.articleCount};
    for(const [key,value] of Object.entries({...values,comicCount:all.comicCount,comicViews:all.comicViews})){
      const el=cards.querySelector('[data-kpi="'+key+'"]');
      if(el)el.textContent=Number.isFinite(value)?fmt(value):'—';
    }
    const selection=hall.value;
    hall.replaceChildren(new Option('全站／全部館藏','all'));
    const types=document.createElement('optgroup');types.label='作品類型';
    types.append(new Option('知識文章（含日誌）','works-article'),new Option('動漫館','works-comic'));
    if(Array.isArray(data.newsRankings))types.append(new Option('星海新聞台','news'));
    hall.append(types);
    const subjects=document.createElement('optgroup');subjects.label='主題館藏';
    for(const h of data.halls)if(h.id!=='news')subjects.append(new Option(h.name,h.id));
    hall.append(subjects);
    if([...hall.options].some(o=>o.value===selection))hall.value=selection;
    renderHalls();renderTrend();ranking();
    state.textContent=all.firstDay?'統計自 '+all.firstDay+' 起；資料截至 '+data.day+'（臺北時間）。':'統計已連線，尚無有效點閱。';
  }
  hall.addEventListener('change',()=>{renderTrend();ranking()});
  metric.addEventListener('change',renderHalls);
  async function refresh(){
    const token=++serial, selected=period.value;
    state.textContent='正在取得統計…';
    try{
      const all=await api('summary?period=all');
      const data=selected==='all'?all:await api('summary?period='+encodeURIComponent(selected));
      if(token===serial)render(data,all);
    }catch{
      if(token!==serial)return;
      current=null;
      state.textContent='統計暫未啟用或無法取得；此處不顯示推估數字。';
      for(const el of cards.querySelectorAll('[data-kpi]'))el.textContent='—';
      chart.replaceChildren();halls.replaceChildren();rank.replaceChildren();legend.replaceChildren();periodTotal.textContent='—';share.textContent='—';
    }
  }
  dashboardRefresh=refresh;period.addEventListener('change',refresh);refresh();
})();
