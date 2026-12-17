(function(){
  const KEY='seraphinaLearningHistoryV1';
  const LABS={"seminar-research":"Seminar－專題討論課程 AI 助教","scratch-ot":"Scratch 小助教","class-grouping":"課堂創意分組測試","national-exam":"國考精神領域 AI 複習實驗室","nstc-research":"學術輔助AI","teaching-innovation":"教學創新計畫 AI 顧問","data-master":"資料大師","mental-health-ot-interview":"AI-MOTAE｜心理健康職能治療會談實務助教暨評測員","clinical-reasoning":"精神健康診斷與 OT 臨床推理實驗室","interview-review":"職能需求與復元目標會談後檢測員","acls-tutor":"艾倫認知測驗學習助理","mental-health-video":"心理健康促進短片製作助理","script-creator":"劇本創作小達人","world-ot-day-review":"世界職能治療日活動計畫審查助教","self-exploration":"AI 輔助個人探索"};
  function read(){try{const value=JSON.parse(localStorage.getItem(KEY)||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}catch(e){return {}}}
  function write(v){try{localStorage.setItem(KEY,JSON.stringify(v));return true}catch(e){return false}}
  function now(){return new Date().toISOString()}
  function upsert(meta){if(!meta||!meta.id)return;const h=read();const old=h[meta.id]||{};h[meta.id]={...old,...meta,lastVisited:now()};write(h)}
  function progress(id,pct){const h=read();if(!h[id])return;h[id].progress=Math.max(0,Math.min(100,Math.round(Number(pct)||0)));h[id].lastVisited=now();write(h)}
  function complete(id){const h=read();if(!h[id])return;h[id].completed=true;h[id].progress=100;h[id].completedAt=now();h[id].lastVisited=now();write(h)}
  function currentMeta(){const b=document.body;const path=safePath(b.dataset.labPath||location.pathname);if(!path)return {};const slug=path.split('/')[3];if(!Object.prototype.hasOwnProperty.call(LABS,slug))return {};return {id:b.dataset.labId||slug,title:b.dataset.labTitle||LABS[slug],path};}
  function initLab(){const m=currentMeta();if(!m.id)return;upsert(m);window.SeraLearningTrace={updateProgress:p=>progress(m.id,p),complete:()=>complete(m.id),get:read};
    const final=document.getElementById('finalSelfCheck'); if(final){if(final.checked)complete(m.id);final.addEventListener('change',()=>{if(final.checked)complete(m.id);});}
  }
  function fmt(iso){if(!iso)return'';try{return new Intl.DateTimeFormat('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(iso));}catch(e){return''}}
  function safePath(value){try{const url=new URL(value,location.origin+'/sera-phina/learning-lab/');if(url.origin!==location.origin)return null;const m=url.pathname.match(/^\/sera-phina\/learning-lab\/([a-z0-9-]+)\/(?:index\.html|practice\.html)?$/);if(!m||!Object.prototype.hasOwnProperty.call(LABS,m[1])||(url.pathname.endsWith('practice.html')&&m[1]!=='national-exam'))return null;return '/sera-phina/learning-lab/'+m[1]+'/index.html'}catch(e){return null}}
  function renderDashboard(){
    const recent=document.getElementById('spRecentLearning');
    const list=document.getElementById('spHistoryList');
    const panel=document.getElementById('spHistoryPanel');
    const h=read();
    const items=Object.entries(h).filter(([id,v])=>v&&typeof v==='object'&&safePath(v.path)).map(([id,v])=>({id,...v,path:safePath(v.path)})).sort((a,b)=>String(b.lastVisited||'').localeCompare(String(a.lastVisited||'')));
    if(panel)panel.hidden=!items.length;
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
  document.addEventListener('DOMContentLoaded',()=>{initLab();renderDashboard();const clear=document.getElementById('spClearHistory');if(clear)clear.addEventListener('click',()=>{if(!confirm('清除這個瀏覽器的 Lab 最近使用紀錄？此操作不會刪除各 Lab 儲存的內容。'))return;const status=document.getElementById('spHistoryStatus');try{localStorage.removeItem(KEY);renderDashboard()}catch(e){if(status)status.textContent='無法刪除本機紀錄，請從瀏覽器設定清除網站資料。'}});});
})();