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
  function readPersonal(){
    const state = readJSON(personalKey) || {};
    const valid = ids => Array.isArray(ids)
      ? [...new Set(ids.filter(id => typeof id === 'string' && Object.hasOwn(routes, id)))]
      : [];
    return {saved: valid(state.saved), recent: valid(state.recent).slice(0,5)};
  }
  function writePersonal(state){
    try {
      localStorage.setItem(personalKey, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }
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
    const action=kind==='saved'?`<button type="button" data-remove-saved="${id}" aria-label="移除「${r.title}」">移除</button>`:'';
    return `<div class="myaml-personal__item"><a href="${r.href}" data-recent-route="${id}">${r.title}<small>${r.meta}</small></a>${action}</div>`;
  }
  function renderPersonal(){
    const state = readPersonal();
    const shortcut = document.querySelector('[data-return-route]');
    if (shortcut) {
      const recent = state.recent[0];
      const route = routes[recent || state.saved[0]];
      shortcut.hidden = !route;
      if (route) {
        shortcut.href = route.href;
        shortcut.textContent = (recent ? '回到上次開啟的路徑' : '開啟最近收藏的路徑') + ' · ' + route.title + ' →';
      } else {
        shortcut.removeAttribute('href');
        shortcut.textContent = '';
      }
    }
    document.querySelectorAll('[data-save-route]').forEach(btn => {
      const id = btn.dataset.saveRoute;
      const saved = state.saved.includes(id);
      btn.setAttribute('aria-pressed', String(saved));
      btn.setAttribute('aria-label', '稍後學習「' + routes[id].title + '」');
      btn.textContent = saved ? '★ 已加入稍後學習' : '☆ 稍後學習';
    });
    for (const kind of ['recent','saved']) {
      const list = document.querySelector(`[data-${kind}-list]`);
      if (!list) continue;
      const ids = state[kind];
      const signature = JSON.stringify(ids);
      if (list.dataset.items === signature) continue;
      const active = document.activeElement;
      const items = [...list.querySelectorAll('.myaml-personal__item')];
      const index = items.findIndex(item => item.contains(active));
      list.dataset.items = signature;
      list.innerHTML = ids.length
        ? ids.map(id => itemMarkup(id,kind)).join('')
        : '<p class="myaml-personal__empty">' + (kind === 'recent'
          ? '開啟學習路徑後，這裡會保留最近 5 條。'
          : '按下「☆ 稍後學習」，可以把想回來看的路徑留在這裡。') + '</p>';
      if (index >= 0) {
        const id = active.dataset.removeSaved || active.dataset.recentRoute;
        const target = ids.includes(id) ? ids.indexOf(id) : Math.min(index, ids.length - 1);
        const row = list.children[target];
        const next = row?.querySelector(active.matches('button') ? 'button' : 'a');
        (next || list.closest(".myaml-personal__box").querySelector("h3")).focus();
      }
    }
  }
  function markRecent(id){
    if (!Object.hasOwn(routes,id)) return;
    const state = readPersonal();
    state.recent = [id,...state.recent.filter(x => x !== id)].slice(0,5);
    if (writePersonal(state)) renderPersonal();
  }
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-save-route],[data-remove-saved]');
    if (button) {
      e.preventDefault();
      const id = button.dataset.saveRoute || button.dataset.removeSaved;
      if (!Object.hasOwn(routes,id)) return;
      const state = readPersonal();
      const remove = button.hasAttribute('data-remove-saved') || state.saved.includes(id);
      state.saved = remove ? state.saved.filter(x => x !== id) : [id,...state.saved];
      const status = document.querySelector('[data-personal-status]');
      const listStatus = document.querySelector('[data-saved-list]');
      if (!writePersonal(state)) {
        status.textContent = '無法儲存變更。請確認瀏覽器允許此網站儲存資料。';
        if (button.hasAttribute('data-save-route')) button.after(status);
        else listStatus.before(status);
        return;
      }
      if (status.nextElementSibling !== listStatus) listStatus.before(status);
      status.textContent = '已' + (remove ? '移除' : '加入') + '「' + routes[id].title + '」';
      renderPersonal();
      return;
    }
    const link = e.target.closest('[data-recent-route]');
    if (link) markRecent(link.dataset.recentRoute);
  });
  const historyKey = 'amlRecentArticlesV1';
  const panel = document.querySelector('[data-article-history]');
  function articles() {
    const rows = readJSON(historyKey);
    if (!Array.isArray(rows)) return [];
    const seen = new Set();
    return rows.filter(row => {
      if (typeof row?.path !== 'string' || !/^\/articles\/[\w-]+$/.test(row.path) ||
          typeof row.title !== 'string' || !row.title.trim() || seen.has(row.path)) return false;
      seen.add(row.path);
      return true;
    }).slice(0,5);
  }
  function renderArticles() {
    if (!panel) return;
    const rows = articles();
    const shortcut = document.querySelector('[data-return-article]');
    if (shortcut) {
      const latest = rows[0];
      shortcut.hidden = !latest;
      if (latest) {
        shortcut.href = latest.path + '.html';
        shortcut.textContent = '回到最近閱讀的文章 · ' + latest.title + ' →';
      } else {
        shortcut.removeAttribute('href');
        shortcut.textContent = '';
      }
    }
    const list = panel.querySelector('[data-article-list]');
    const focused = list.contains(document.activeElement) ? document.activeElement : null;
    const index = focused ? [...list.children].indexOf(focused.parentElement) : -1;
    panel.querySelector('[data-article-status]').textContent = '';
    panel.hidden = false;
    list.replaceChildren();
    for (const {path,title} of rows) {
      const row = document.createElement('div');
      row.className = 'myaml-personal__item';
      row.dataset.path = path;
      const link = document.createElement('a');
      link.href = path + '.html';
      link.textContent = title;
      if (readJSON('amlReadingV1:' + path)?.index > 0) {
        const note = document.createElement('small');
        note.textContent = '已記錄位置，可在文章內接續閱讀';
        link.append(note);
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '移除';
      remove.setAttribute('aria-label', '移除「' + title + '」');
      remove.onclick = () => {
        const status = panel.querySelector('[data-article-status]');
        try {
          localStorage.setItem(historyKey, JSON.stringify(articles().filter(item => item.path !== path)));
        } catch {
          status.textContent = '無法移除，請檢查瀏覽器的儲存設定。';
          return;
        }
        renderArticles();
        status.textContent = articles().length ? '已移除「' + title + '」' : '已清空最近閱讀的文章。';
      };
      row.append(link,remove);
      list.append(row);
    }
    if (!rows.length) {
      const empty = document.createElement('p');
      empty.className = 'myaml-personal__empty';
      empty.textContent = '開啟文章後，這裡會留下最近閱讀的紀錄。';
      const browse = document.createElement('a');
      browse.href = '/library.html';
      browse.textContent = '前往文章館藏';
      empty.append(' ', browse);
      list.append(empty);
    }
    if (focused) {
      const row = [...list.children].find(el => el.dataset.path === focused.parentElement.dataset.path)
        || list.children[Math.min(index,rows.length-1)];
      (row?.querySelector(focused.tagName) || panel.querySelector('h3')).focus();
    }
  }
  window.addEventListener('pageshow', renderArticles);
  window.addEventListener('storage', ({key}) => {
    if (!key || key === historyKey || key.startsWith('amlReadingV1:')) renderArticles();
  });
  renderArticles();
  function render(){const mgmt=renderTrack('management');const pbs=renderTrack('pbs');const disability=renderTrack('disability');const lab=renderLab();renderContinue(mgmt,pbs,disability,lab);renderPersonal();}
  window.addEventListener('pageshow',render);
  window.addEventListener('storage', event => {
    if (event.key === personalKey || event.key === null) {
      document.querySelector('[data-personal-status]').textContent = '';
      if (event.key === personalKey) return renderPersonal();
    }
    render();
  });
  render();
})();
