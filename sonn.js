/* AML SONN spotlights and archive filter. All articles are dated snapshots. */
(function(){
  'use strict';
  const root=document.querySelector('.sonn-page');
  const home=document.querySelector('.sonn-home');
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const within=el=>(!el.dataset.start||day>=el.dataset.start)&&(!el.dataset.end||day<=el.dataset.end);
  if(home){
    const cards=[...home.querySelectorAll('[data-sonn-spotlight]')];
    const active=cards.filter(el=>el.dataset.sonnSpotlight!=='fallback'&&within(el));
    cards.forEach(el=>el.hidden=active.length?!active.includes(el):el.dataset.sonnSpotlight!=='fallback');
    home.querySelector('.sonn-home-grid')?.classList.toggle('sonn-one',active.length<2);
  }
  if(!root)return;
  const filter=root.querySelector('#sonn-filter'),posts=[...root.querySelectorAll('[data-sonn-category]')],empty=root.querySelector('#sonn-empty');
  function applyFilter(){
    const selected=filter?.value||'all';let n=0;
    posts.forEach(post=>{post.hidden=Boolean(post.dataset.start&&day<post.dataset.start)||(selected!=='all'&&post.dataset.sonnCategory!==selected);if(!post.hidden)n++});
    if(empty)empty.hidden=n!==0;
  }
  filter?.addEventListener('change',applyFilter);
  applyFilter();
})();
