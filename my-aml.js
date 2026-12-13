(() => {
  'use strict';
  const tracks = {
    management:{key:'amlManagementSelfStudyV1',ids:['detective','direction','strategy','leadership','quality','systems'],max:12,home:'/management-self-study.html',quiz:'/management-self-study-quiz.html'},
    pbs:{key:'amlPbsSelfStudyV1',ids:['abc','function','strategy','replacement','emotion','family'],max:12,home:'/pbs-self-study.html',quiz:'/pbs-self-study-quiz.html'},
    disability:{key:'amlDisabilitySelfStudyV1',ids:['system','icf','profiles','support','pbs','communication','aac','aging','judgment'],max:18,home:'/disability-self-study.html',quiz:'/disability-self-study-quiz.html'}
  };
  const personalKey='amlMyAmlV1';
  const routes={
    ai:{title:'AI × 專業實踐',meta:'AI PRACTICE',href:'/ai-practice-learning.html'},
    statistics:{title:'統計與證據思維',meta:'STATISTICS & EVIDENCE',href:'/statistics-evidence-learning.html'},
    management:{title:'管理實務學習路徑',meta:'MANAGEMENT',href:'/management-learning.html'},
    pbs:{title:'PBS 實務學習路徑',meta:'PBS',href:'/pbs-learning.html'},
    helper:{title:'助人者永續實踐',meta:'HELPER',href:'/helper-learning.html'},
    adhd:{title:'ADHD × 自我理解',meta:'SELF-UNDERSTANDING',href:'/adhd-self-understanding-learning.html'},
    ot:{title:'跨越治療室',meta:'OT BEYOND THE CLINIC',href:'/ot-beyond-clinic-learning.html'},
    disability:{title:'認識身心障礙學習路徑',meta:'DISABILITY SUPPORT',href:'/disability-learning.html'}
  };
  const readJSON = key => { try { const raw=localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch(e){ return null; } };
  const has = key => { try { return localStorage.getItem(key) !== null; } catch(e){ return false; } };
  function readPersonal(){ const s=readJSON(personalKey)||{}; return {saved:Array.isArray(s.saved)?s.saved.filter(id=>routes[id]):[],recent:Array.isArray(s.recent)?s.recent.filter(id=>routes[id]):[]}; }
  function writePersonal(s){ try { localStorage.setItem(personalKey,JSON.stringify({saved:s.saved.slice(0,12),recent:s.recent.slice(0,5)})); } catch(e){} }
  function coreCount(t,s){ let n=0; const a=(s&&s.articles)||{},g=(s&&s.games)||{}; t.ids.forEach(id=>{if(a[id])n++;if(g[id])n++;}); return n; }
  function renderUnits(name, progress) {
    const details = document.querySelector(`[data-track-card="${name}"] .myaml-units`);
    if (!details) return;
    const units = details.querySelectorAll('[data-unit]');
    let completed = 0;
    for (const link of units) {
      const id = link.dataset.unit;
      const read = !!progress.articles?.[id];
      const practiced = !!progress.games?.[id];
      if (read && practiced) completed++;
      link.classList.toggle('complete', read && practiced);
      link.querySelector('small').textContent = read
        ? (practiced ? '已完成' : '待練習')
        : (practiced ? '待閱讀' : '待閱讀與練習');
    }
    details.querySelector('summary').textContent = `單元進度 · 已完成 ${completed} / ${units.length}`;
    details.hidden = false;
  }
  function renderTrack(name){
    const t=tracks[name], s=readJSON(t.key)||{}, n=coreCount(t,s), passed=!!(s.quiz&&s.quiz.passed), pct=Math.round(n/(t.max||12)*100);
    const count=document.querySelector(`[data-track-count="${name}"]`), bar=document.querySelector(`[data-track-bar="${name}"]`), chip=document.querySelector(`[data-track-chip="${name}"]`), main=document.querySelector(`[data-track-main="${name}"]`), text=document.querySelector(`[data-track-text="${name}"]`);
    if(count) count.textContent=`${n} / ${t.max||12}`; if(bar) bar.style.width=`${pct}%`;
    renderUnits(name, s);
    if(!chip||!main||!text) return;
    const next = t.ids.findIndex(id => !s.articles?.[id] || !s.games?.[id]);
    const resume = next < 0 ? t.home : t.home + '#lesson-' + t.ids[next];
    chip.classList.toggle('done',passed);
    if(passed){ chip.textContent='已完訓'; main.href=t.quiz; main.textContent='查看總測驗／完訓證明 →'; text.textContent=`核心進度 ${n} / ${t.max||12}；總測驗已通過。完訓資格由原自學系統判定，本頁只顯示結果。`; }
    else if(n===(t.max||12)){ chip.textContent='核心完成'; main.href=t.quiz; main.textContent='前往總測驗 →'; text.textContent='核心任務已完成，可依原自學流程進入總測驗。'; }
    else if(n>0){
      chip.textContent='進行中';
      main.href=resume;
      main.textContent=`繼續第 ${next+1} 單元 →`;
      text.textContent=`已完成 ${n} / ${t.max} 項核心任務。第 ${next+1} 單元還有${s.articles?.[t.ids[next]]?'練習':'閱讀'}待完成。`;
    }
    else { chip.textContent='尚未開始'; main.href=t.home; main.textContent=name==='management'?'開始管理學自學 →':name==='pbs'?'開始 PBS 自學 →':'開始認識身心障礙自學 →'; }
    return {name,n,passed,home:t.home,quiz:t.quiz,resume,next};
  }
  function renderLab(){
    const flags={
      mgmt1:has('aml.progress.management.decision'), mgmt2:has('aml.progress.management.fairness'),
      pbs1:has('aml.progress.pbs.intro'), pbs2:has('aml.progress.pbs.advanced')||has('aml.pbs.advanced.v1'),
      self1:has('aml.self.sensory.v1'), self2:has('aml.self.energy.v1'),
      ai1:has('aml.ai.cocreate.v1'), ai2:has('aml.ai.judgment.v1')
    };
    const total=Object.values(flags).filter(Boolean).length, mgmt=[flags.mgmt1,flags.mgmt2].filter(Boolean).length, pbs=[flags.pbs1,flags.pbs2].filter(Boolean).length, other=total-mgmt-pbs;
    const c=document.querySelector('[data-lab-count]'),b=document.querySelector('[data-lab-bar]'),m=document.querySelector('[data-lab-mgmt]'),p=document.querySelector('[data-lab-pbs]'),o=document.querySelector('[data-lab-other]');
    if(c)c.textContent=`${total} / 8`; if(b)b.style.width=`${Math.round(total/8*100)}%`; if(m)m.textContent=`${mgmt} / 2`; if(p)p.textContent=`${pbs} / 2`; if(o)o.textContent=`${other} / 4`;
    return total;
  }
  function renderContinue(mgmt,pbs,disability,lab){
    const title=document.querySelector('[data-continue-title]'), text=document.querySelector('[data-continue-text]'), link=document.querySelector('[data-continue-link]');
    if(!title||!text||!link) return;
    let target={title:'從 AML 自主學習入口開始',text:'目前尚未偵測到三館的既有進度，可先從進階自學室選一條路徑開始。',href:'/self-study.html',label:'前往自主學習 →'};
    const candidates=[mgmt,pbs,disability].filter(x=>x && !x.passed && x.n>0).sort((a,b)=>(b.n/(tracks[b.name].max||12))-(a.n/(tracks[a.name].max||12)) || b.n-a.n);
    if(candidates.length){
      const x=candidates[0], label=x.name==='management'?'管理學':x.name==='pbs'?'PBS':'認識身心障礙';
      if(x.n===(tracks[x.name].max||12)){target={title:`${label}核心任務已完成`,text:'下一步可依原本自學流程進入總測驗；完訓條件與證明機制完全不變。',href:x.quiz,label:'前往總測驗 →'};}
      else{target={title:`繼續${label}自學`,text:`目前已完成 ${x.n} / ${tracks[x.name].max||12} 項核心任務。`,href:x.resume,label:`繼續第 ${x.next+1} 單元 →`};}
    } else {
      const all=[mgmt,pbs,disability].filter(Boolean);
      const unfinished=all.filter(x=>!x.passed);
      const passedCount=all.filter(x=>x.passed).length;
      if(passedCount===all.length && all.length===3){
        target=lab<8
          ? {title:'三館自學都已完成',text:`互動實驗室目前完成 ${lab} / 8 個探索節點，可以繼續自由探索。`,href:'/tools.html#lab-halls',label:'繼續互動探索 →'}
          : {title:'三館自學與互動探索皆已完成',text:'目前正式自學三館與互動探索節點都已完成，可以回到閱讀路徑或文章館藏持續自由學習。',href:'/reading-paths.html',label:'回到閱讀路徑 →'};
      } else if(unfinished.length){
        const next=unfinished.sort((a,b)=>(a.n>0?0:1)-(b.n>0?0:1) || (b.n/(tracks[b.name].max||12))-(a.n/(tracks[a.name].max||12)))[0];
        const label=next.name==='management'?'管理學':next.name==='pbs'?'PBS':'認識身心障礙';
        target={title:`下一條可以試試 ${label}`,text:passedCount>0?'已完成部分正式自學路徑；其餘路徑仍可依自己的節奏開始。':'三館都可以直接開始，選一條最接近目前需求的路徑即可。',href:next.home,label:`前往${label}自學 →`};
      }
    }
    title.textContent=target.title; text.textContent=target.text; link.href=target.href; link.textContent=target.label;
  }
  function itemMarkup(id,kind){
    const r=routes[id]; if(!r) return '';
    const action=kind==='saved'?`<button type="button" data-remove-saved="${id}">移除</button>`:'';
    return `<div class="myaml-personal__item"><a href="${r.href}" data-recent-route="${id}">${r.title}<small>${r.meta}</small></a>${action}</div>`;
  }
  function renderPersonal(){
    const s=readPersonal();
    document.querySelectorAll('[data-save-route]').forEach(btn=>{ const id=btn.dataset.saveRoute, saved=s.saved.includes(id); btn.setAttribute('aria-pressed',saved?'true':'false'); btn.textContent=saved?'★ 已加入稍後學習':'☆ 稍後學習'; });
    const recent=document.querySelector('[data-recent-list]'), saved=document.querySelector('[data-saved-list]');
    if(recent) recent.innerHTML=s.recent.length?s.recent.slice(0,3).map(id=>itemMarkup(id,'recent')).join(''):'<p class="myaml-personal__empty">從上方開啟學習路徑後，最近使用的入口會顯示在這裡。</p>';
    if(saved) saved.innerHTML=s.saved.length?s.saved.map(id=>itemMarkup(id,'saved')).join(''):'<p class="myaml-personal__empty">按下「☆ 稍後學習」，可以把想回來看的路徑留在這裡。</p>';
  }
  function markRecent(id){ if(!routes[id]) return; const s=readPersonal(); s.recent=[id,...s.recent.filter(x=>x!==id)].slice(0,5); writePersonal(s); }
  function toggleSaved(id){ if(!routes[id]) return; const s=readPersonal(); s.saved=s.saved.includes(id)?s.saved.filter(x=>x!==id):[id,...s.saved]; writePersonal(s); renderPersonal(); }
  document.addEventListener('click',e=>{
    const save=e.target.closest('[data-save-route]'); if(save){ e.preventDefault(); toggleSaved(save.dataset.saveRoute); return; }
    const remove=e.target.closest('[data-remove-saved]'); if(remove){ e.preventDefault(); const s=readPersonal(); s.saved=s.saved.filter(x=>x!==remove.dataset.removeSaved); writePersonal(s); renderPersonal(); return; }
    const recent=e.target.closest('[data-recent-route]'); if(recent) markRecent(recent.dataset.recentRoute);
  });
  function render(){const mgmt=renderTrack('management');const pbs=renderTrack('pbs');const disability=renderTrack('disability');const lab=renderLab();renderContinue(mgmt,pbs,disability,lab);renderPersonal();}
  window.addEventListener('pageshow',render);
  window.addEventListener('storage',render);
  render();
})();
