/* AML 4.2 · SONN. Dates are Taipei calendar dates; no remote score polling. */
(function(){
  'use strict';
  const root=document.querySelector('.sonn-page');
  const home=document.querySelector('.sonn-home');
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const within=(el)=> (!el.dataset.start||day>=el.dataset.start)&&(!el.dataset.end||day<=el.dataset.end);
  if(home){
    const cards=[...home.querySelectorAll('[data-sonn-spotlight]')];
    const active=cards.filter(el=>el.dataset.sonnSpotlight!=='fallback'&&within(el));
    cards.forEach(el=>el.hidden=active.length?!active.includes(el):el.dataset.sonnSpotlight!=='fallback');
    const grid=home.querySelector('.sonn-home-grid');
    if(grid)grid.classList.toggle('sonn-one',active.length<2);
  }
  if(!root)return;
  const buttons=[...root.querySelectorAll('[data-sonn-language]')];
  const filter=root.querySelector('#sonn-filter');
  const posts=[...root.querySelectorAll('[data-sonn-category]')];
  const empty=root.querySelector('#sonn-empty');
  let lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'zh';
  // Bilingual content remains readable when JavaScript is unavailable.
  function applyLanguage(next){
    lang=next==='en'?'en':'zh';
    root.lang=lang==='en'?'en':'zh-Hant';
    root.querySelectorAll('[data-sonn-lang]').forEach(el=>el.hidden=el.dataset.sonnLang!==lang);
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sonnLanguage===lang)));
    if(filter) [...filter.options].forEach(o=>o.textContent=lang==='en'?o.dataset.en:o.dataset.zh);
    updateSim();
  }
  function applyFilter(){
    const selected=filter?.value||'all';
    let n=0;
    posts.forEach(p=>{p.hidden=(!within(p)&&p.dataset.start&&day<p.dataset.start)||(selected!=='all'&&p.dataset.sonnCategory!==selected);if(!p.hidden)n++});
    if(empty)empty.hidden=n!==0;
  }
  const count=root.querySelector('#sonn-count'), score=root.querySelector('#sonn-score');
  function updateSim(){
    if(!count||!score)return;
    const n=Number(count.value),s=Number(score.value);
    const avg=(10.5+(n-2)*s)/n, required=(6*n-10.5)/(n-2);
    root.querySelector('#sonn-score-value').textContent=s.toFixed(2);
    root.querySelector('#sonn-result').textContent=avg.toFixed(2);
    root.querySelector('#sonn-needed').textContent=required.toFixed(2);
    root.querySelector('#sonn-result-note').textContent=lang==='en'?(avg>6?'Above the stated score threshold (simulation).':'Not above the stated score threshold.'):(avg>6?'模擬平均高於官方公布的評分門檻。':'模擬平均尚未高於評分門檻。');
  }
  buttons.forEach(b=>b.addEventListener('click',()=>{
    applyLanguage(b.dataset.sonnLanguage);
    try{const u=new URL(location.href);if(lang==='en')u.searchParams.set('lang','en');else u.searchParams.delete('lang');history.replaceState(history.state,'',u)}catch(_){}
  }));
  filter?.addEventListener('change',applyFilter);
  count?.addEventListener('change',updateSim);score?.addEventListener('input',updateSim);
  applyFilter();applyLanguage(lang);
})();
