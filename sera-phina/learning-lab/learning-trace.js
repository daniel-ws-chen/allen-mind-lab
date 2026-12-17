(function(){
  const KEY='seraphinaLearningHistoryV1';
  function read(){try{const value=JSON.parse(localStorage.getItem(KEY)||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}catch(e){return {}}}
  function write(v){try{localStorage.setItem(KEY,JSON.stringify(v));return true}catch(e){return false}}
  function now(){return new Date().toISOString()}
  function upsert(meta){if(!meta||!meta.id)return;const h=read();const old=h[meta.id]||{};h[meta.id]={...old,...meta,lastVisited:now()};write(h)}
  function progress(id,pct){const h=read();if(!h[id])return;h[id].progress=Math.max(0,Math.min(100,Math.round(Number(pct)||0)));h[id].lastVisited=now();write(h)}
  function complete(id){const h=read();if(!h[id])return;h[id].completed=true;h[id].progress=100;h[id].completedAt=now();h[id].lastVisited=now();write(h)}
  function currentMeta(){const b=document.body;return {id:b.dataset.labId,title:b.dataset.labTitle,path:b.dataset.labPath||location.pathname};}
  function initLab(){const m=currentMeta();if(!m.id)return;upsert(m);window.SeraLearningTrace={updateProgress:p=>progress(m.id,p),complete:()=>complete(m.id),get:read};
    const final=document.getElementById('finalSelfCheck'); if(final){if(final.checked)complete(m.id);final.addEventListener('change',()=>{if(final.checked)complete(m.id);});}
  }
  function fmt(iso){if(!iso)return'';try{return new Intl.DateTimeFormat('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(iso));}catch(e){return''}}
  function safePath(value){try{const url=new URL(value,location.origin+'/sera-phina/learning-lab/');if(url.origin!==location.origin||!/^\/sera-phina\/learning-lab\/[a-z0-9-]+\/(?:index\.html)?$/.test(url.pathname))return null;return url.pathname}catch(e){return null}}
  function renderDashboard(){
    const recent=document.getElementById('spRecentLearning');
    const list=document.getElementById('spHistoryList');
    const h=read();
    const items=Object.entries(h).filter(([id,v])=>v&&typeof v==='object'&&safePath(v.path)).map(([id,v])=>({id,...v,path:safePath(v.path)})).sort((a,b)=>String(b.lastVisited||'').localeCompare(String(a.lastVisited||'')));
    if(!items.length){
      if(recent)recent.classList.add('hidden');
      if(list)list.innerHTML='';
      return;
    }
    if(recent){
      recent.classList.remove('hidden');
      const r=items[0];
      const title=document.getElementById('spRecentTitle');
      const desc=document.getElementById('spRecentDesc');
      const meta=document.getElementById('spRecentMeta');
      const link=document.getElementById('spRecentLink');
      if(title)title.textContent=r.title||'Learning Lab';
      if(desc)desc.textContent=r.completed?'已完成一次流程，可回來複習或進行下一次練習。':(typeof r.progress==='number'?('上次操作進度約 '+r.progress+'%，可重新進入工具。'):'曾使用此工具，可重新進入學習。');
      if(meta)meta.textContent='最近使用：'+fmt(r.lastVisited)+(r.completed?' · 已完成':'');
      if(link){link.href=r.path||'#';link.textContent=r.completed?'再次進入 →':'重新進入 →';}
    }
    if(list){
      list.replaceChildren();
      items.slice(0,3).forEach(x=>{
        const a=document.createElement('a');a.className='sp-history-item';a.href=x.path;
        const title=document.createElement('strong');title.textContent=x.title||x.id;
        const meta=document.createElement('small');
        meta.textContent=(x.completed?'曾完成流程':'曾使用')+(typeof x.progress==='number'?' · 上次操作 '+x.progress+'%':'');
        meta.append(document.createElement('br'),document.createTextNode(fmt(x.lastVisited)));
        a.append(title,meta);list.append(a);
      });
    }
  }
  document.addEventListener('DOMContentLoaded',()=>{initLab();renderDashboard();});
})();