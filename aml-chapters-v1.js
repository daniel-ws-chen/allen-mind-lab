;(()=>{
const css="html{scroll-padding-bottom:76px}html:has(#chapter-list[open]){overflow:hidden}\n#chapter-bar{position:fixed;inset:auto 0 0;z-index:800;background:#102e32;padding:0 12px env(safe-area-inset-bottom);box-shadow:0 -3px 18px #001a261a}\n#chapter-bar button{display:flex;gap:16px;align-items:center;width:100%;max-width:820px;margin:auto;background:transparent;border:none;cursor:pointer;min-height:54px;color:white;font:16px/1.5 system-ui;text-align:left}\n#chapter-bar b{color:#ffdf9e;flex:none}#chapter-bar span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#chapter-list{position:fixed;inset:0;margin:auto;padding:0;width:min(600px,94vw);max-height:84dvh;border:0;border-radius:16px;background:#fffdf8;box-shadow:0 16px 70px #06182855}\n#chapter-list::backdrop{background:#051727a8}\n#chapter-list header{position:static;background:#123d39;color:#ffe4ae;display:flex;justify-content:space-between;align-items:center;padding:8px 18px;font:20px system-ui}\n#chapter-list button{font:16px system-ui;color:white;background:transparent;border:0;min-height:44px;cursor:pointer}\n#chapter-list>div{max-height:calc(84dvh - 66px);overflow:auto;overscroll-behavior:contain}\n#chapter-list a{display:block;text-decoration:none;border-bottom:1px solid #deded4;padding:14px 18px;color:#143736;font:16px/1.6 system-ui;overflow-wrap:anywhere}\n#chapter-list a.sub{padding-left:36px;color:#476363}\n#chapter-list a[aria-current]{background:#e2efe6;color:#103e34;font-weight:700;box-shadow:inset 4px 0 #a67527}\n#chapter-list a[aria-current]:before{content:'目前章節　';font-size:.9em;color:#76500b}\n#chapter-list a:hover{background:#edf4ed}\n#chapter-list :focus-visible,#chapter-bar button:focus-visible{outline:3px solid #ca9432;outline-offset:-4px}\n@media(max-width:365px){nav.aml-global-nav:has(#tiny-chapters:not([hidden])){gap:6px!important;padding-inline:10px!important}nav.aml-global-nav:has(#tiny-chapters:not([hidden])) .aml-brand{max-width:140px!important;min-width:0!important;background-size:contain!important}}\n#tiny-chapters{color:#ffe1a2;border:1px solid #ab9567;background:#112e39;border-radius:10px;font:600 16px system-ui;min-height:44px;min-width:48px;padding:0 6px;margin-left:auto;margin-right:6px}\n#chapter-list button[hidden],#tiny-chapters[hidden],#chapter-bar[hidden]{display:none!important}\n#chapter-list header{padding-inline:10px}#chapter-list #chapter-title{font-size:18px}\n#chapter-bar:not([hidden]){display:flex;align-items:center;justify-content:center;gap:6px}\n#chapter-bar button{min-width:0;margin:0;gap:12px;min-height:48px}\n#chapter-bar #chapter-toggle{width:auto;flex:none;padding:0 10px;border-left:1px solid #56716f;color:#fff;justify-content:center}\n#chapter-bar.mini{left:auto;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));border-radius:24px;padding:0 4px 0 10px}\n#chapter-bar.mini button{min-height:44px}\n#chapter-bar.mini span{display:none}\n#chapter-list #chapter-title,#chapter-bar button b{color:#ffe4ae!important}\nmain :is(h2,h3,[id^=\"section-\"],[id^=\"ref-\"]){scroll-margin-top:108px!important}";
function init(){
const main=document.querySelector('main');if(!main)return;const toc=main.querySelector('.aml-article-toc,.toc,[aria-label*="目錄"]'),rows=[]
if(toc?.querySelector('a[href^="#"]'))for(const a of toc.querySelectorAll('a[href^="#"]')){const h=document.getElementById(a.hash.slice(1));if(h)rows.push({h,label:a.innerText.trim(),sub:a.classList.contains('aml-toc-subsection')})}
if(rows.length<10||document.getElementById('chapter-bar')||!window.HTMLDialogElement?.prototype.showModal||!Array.prototype.findLastIndex)return
const style=document.createElement('style');style.textContent=css;document.head.append(style)
const bar=document.createElement('div'),d=document.createElement('dialog')
bar.id='chapter-bar';bar.innerHTML='<button type="button" aria-haspopup="dialog" aria-controls="chapter-list"><b>☰　本文目錄</b><span></span></button>'
d.id='chapter-list';d.setAttribute('aria-labelledby','chapter-title');d.innerHTML='<header><strong id="chapter-title">本文目錄</strong><button type="button" autofocus>關閉 ×</button></header><div></div>'
const toggle=document.createElement('button')
toggle.type='button';toggle.id='chapter-toggle';toggle.textContent='收合';toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-controls','chapter-current')
bar.firstChild.lastChild.id='chapter-current';bar.append(toggle)
toggle.onclick=()=>{let mini=bar.classList.toggle('mini');toggle.textContent=mini?'展開':'收合';toggle.setAttribute('aria-expanded',String(!mini));bar.firstChild.firstChild.textContent=mini?'☰ 目錄':'☰ 本文目錄';dock();if(!tiny.hidden)tiny.focus({preventScroll:true})}
document.body.append(bar,d)
const menu=document.querySelector('.aml-menu-toggle'),brand=document.querySelector('.aml-brand')
const tiny=document.createElement('button');tiny.type='button';tiny.id='tiny-chapters';tiny.textContent='目錄';tiny.setAttribute('aria-haspopup','dialog');tiny.setAttribute('aria-controls','chapter-list');tiny.hidden=true
if(menu)menu.before(tiny)
const restore=document.createElement('button');restore.textContent='展開導覽列';restore.type='button';restore.hidden=true;d.firstChild.insertBefore(restore,d.firstChild.lastChild)
const closeBtn=d.querySelector('[autofocus]')
tiny.onclick=()=>open.click()
restore.onclick=()=>{d.close();toggle.click();open.focus({preventScroll:true})}
function dock(){let end=main.querySelector('.aml-article-share,.aml-article-footer-nav,[data-aml-unified-footer]')||document.querySelector('[data-aml-unified-footer],.aml-global-footer');let done=!!end&&end.getBoundingClientRect().top<innerHeight-12
let top=bar.classList.contains('mini')&&menu&&brand&&menu.offsetWidth>0&&innerWidth>=300
tiny.hidden=!top||done;restore.hidden=!top;bar.hidden=done||!!top}
document.addEventListener('focusin',e=>{if(!d.open&&main.contains(e.target)&&!bar.hidden&&e.target.matches('a,button,input,summary')&&e.target.getBoundingClientRect().bottom>bar.getBoundingClientRect().top)e.target.scrollIntoView({block:'center',behavior:'instant'})})
const open=bar.firstChild,txt=open.lastChild,box=d.lastChild
let current=-2
for(const r of rows){const a=document.createElement('a');a.href='#'+r.h.id;a.textContent=r.label;if(r.sub)a.className='sub';r.a=a;box.append(a)
a.onclick=e=>{
  if(e.defaultPrevented || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return
  e.preventDefault()
  d.close()
  // Record the destination before scrolling so Back restores the prior reading position.
  if(location.hash!==a.hash)location.hash=a.hash
  r.h.tabIndex=-1
  r.h.focus({preventScroll:true})
  window.scrollTo({top:scrollY+r.h.getBoundingClientRect().top-108,behavior:'instant'})
  update()
}}
function update(){if(d.open)return;dock();let i=rows.findLastIndex(r=>r.h.getBoundingClientRect().top<=135);if(i===current)return;current=i;txt.textContent=i<0?'選擇章節':rows[i].label;for(let r of rows)r.a.removeAttribute('aria-current');if(i>=0)rows[i].a.setAttribute('aria-current','location')}
open.onclick=()=>{update();d.showModal();if(current>=0)rows[current].a.scrollIntoView({block:'center',behavior:'instant'});else box.scrollTop=0}
closeBtn.onclick=()=>d.close()
d.onclose=()=>requestAnimationFrame(update);d.onclick=e=>{if(e.target===d)d.close()}
let pending=false;addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;update()})}},{passive:true});addEventListener('resize',update);addEventListener('load',update);update()
}
init();
})();