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
  let count;
  async function updateCount(){
    if(!count)return;
    try{const data=await api('count?path='+encodeURIComponent(path)); count.textContent='累計文章點閱 '+fmt(data.views)+' 次';}
    catch{count.textContent='文章點閱統計暫未啟用或無法取得';}
  }
  if(article){
    const footer=document.querySelector('.aml-article-footer-nav');
    if(footer){count=e('p', '載入文章點閱統計…','aml-analytics-count');footer.before(count);updateCount();}
  }
  async function record(){
    if(document.visibilityState!=='visible'||optout()) return;
    // Local per-page timestamp only; no user ID, session identifier or cookie.
    const key='seen:'+path;
    if(Date.now()-Number(get(key)||0)<30*60*1000)return;
    // If storage is unavailable, do not count; avoid refresh inflation.
    if(!set(key,String(Date.now())))return;
    try{const result=await api('view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({path})});if(result.counted){updateCount();dashboardRefresh?.();}}
    catch{try{localStorage.removeItem(PREFIX+key)}catch{}}
  }
  let timer;
  const schedule=()=>{clearTimeout(timer);if(document.visibilityState==='visible')timer=setTimeout(record,2000)};
  document.addEventListener('visibilitychange',schedule);
  schedule();
  let dashboardRefresh;
  const root=document.querySelector('[data-aml-analytics-dashboard]');
  if(!root)return;
  const period=root.querySelector('[data-period]');
  const hall=root.querySelector('[data-hall]');
  const state=root.querySelector('[data-state]');
  const cards=root.querySelector('[data-cards]');
  const chart=root.querySelector('[data-trend]');
  const trendHall=root.querySelector('[data-trend-hall]');
  const periodTotal=root.querySelector('[data-period-total]');
  const halls=root.querySelector('[data-halls]');
  const rank=root.querySelector('[data-rank]');
  const button=root.querySelector('[data-optout]');
  let current,serial=0;
  function reflectOptout(){button.textContent=get('optout')==='1'?'允許此瀏覽器納入統計':'不將此瀏覽器納入統計';button.setAttribute('aria-pressed',String(get('optout')==='1'));}
  reflectOptout();
  button.addEventListener('click',()=>{const ok=set('optout',get('optout')==='1'?'0':'1');reflectOptout();if(!ok)state.textContent='瀏覽器不允許儲存統計偏好。';});
  function ranking(){
    if(!current)return;
    rank.replaceChildren();
    const matches=current.rankings.filter(a=>hall.value==='all'||a.domains.includes(hall.value)).slice(0,10);
    if(!matches.length){rank.append(e('li','此期間尚無點閱紀錄'));return;}
    for(const item of matches){
      const li=e('li'), a=e('a',item.title);
      // Server returns paths from the site's existing article manifest only.
      if(/^\/articles\/[a-z0-9-]+$/.test(item.path)) a.href=item.path;
      li.append(a,e('strong',fmt(item.views)+' 次'));rank.append(li);
    }
  }
  hall.addEventListener('change',ranking);
  function render(data,all){
    current=data;
    const values={total:all.total,articleViews:all.articleViews,todayTotal:all.todayTotal,articleCount:all.articleCount};
    for(const [key,value] of Object.entries(values))cards.querySelector('[data-kpi="'+key+'"]').textContent=fmt(value);
    const selection=hall.value;
    hall.replaceChildren(new Option('全部館藏','all'));
    for(const h of data.halls) hall.add(new Option(h.name,h.id));
    if([...hall.options].some(o=>o.value===selection))hall.value=selection;
    halls.replaceChildren();
    const max=Math.max(1,...data.halls.map(h=>h.views));
    for(const h of [...data.halls].sort((a,b)=>b.views-a.views)){
      const row=e('div',undefined,'aml-analytics-bar-row'), label=e('span',h.name), value=e('strong',fmt(h.views));
      const meter=e('meter');meter.min=0;meter.max=max;meter.value=h.views;meter.setAttribute('aria-label',h.name+'點閱次數');
      row.append(label,value,meter);halls.append(row);
    }
    const trendSelection=trendHall.value;
    trendHall.replaceChildren(new Option('全站','all'));
    for(const h of data.halls)trendHall.add(new Option(h.name,h.id));
    if([...trendHall.options].some(o=>o.value===trendSelection))trendHall.value=trendSelection;
    renderTrend();
    ranking();
    state.textContent=all.firstDay?'統計自 '+all.firstDay+' 起；資料截至 '+data.day+'（臺北時間）。':'統計已連線，尚無有效點閱。';
  }
  function renderTrend(){
    if(!current)return;
    const chosen=trendHall.value;
    const data={trend:current.trend.map(d=>chosen==='all'?d:{bucket:d.bucket,total:d.halls?.[chosen]||0,articles:d.halls?.[chosen]||0})};
    const n=chosen==='all'?current.total:current.halls.find(h=>h.id===chosen)?.views||0;
    periodTotal.textContent='選定期間合計：'+fmt(n)+' 次';
    chart.replaceChildren();
    if(!data.trend.length)chart.append(e('p','此期間尚無點閱紀錄。'));
    else {
      // Bar chart rendered from real values, with a text table accessible to assistive technology.
      const max=Math.max(1,...data.trend.map(d=>d.total));
      const bars=e('div',undefined,'aml-analytics-trend-bars');bars.setAttribute('aria-hidden','true');
      for(const d of data.trend){const col=e('div',undefined,'aml-analytics-trend-col'), bar=e('span'), reads=e('i');
        bar.style.height=(100*d.total/max)+'%';reads.style.height=(d.total?100*d.articles/d.total:0)+'%';bar.append(reads);col.append(bar);bars.append(col);}
      const axis=e('div',undefined,'aml-analytics-axis');axis.append(e('span',data.trend[0].bucket),e('span',data.trend.at(-1).bucket));
      const details=e('details'), summary=e('summary','查看趨勢數據表'), table=e('table'), head=e('thead'), tr=e('tr');
      for(const label of ['日期／月份','網站瀏覽','文章點閱']){const th=e('th',label);th.scope='col';tr.append(th);}
      head.append(tr);table.append(head);const body=e('tbody');
      for(const d of data.trend){const row=e('tr');for(const v of [d.bucket,fmt(d.total),fmt(d.articles)])row.append(e('td',v));body.append(row);}
      table.append(body);details.append(summary,table);chart.append(bars,axis,details);
    }
  }
  trendHall.addEventListener('change',renderTrend);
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
      chart.replaceChildren();halls.replaceChildren();rank.replaceChildren();periodTotal.textContent='';
    }
  }
  dashboardRefresh=refresh;period.addEventListener('change',refresh);refresh();
})();
