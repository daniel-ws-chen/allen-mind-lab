import {sceneChanged} from './immersion.js?v=20261217-garden2';
import {visitSeed} from './seed.js?v=20261223-rotation1';
import {loadCatalog} from './catalog.js';

const byId=id=>document.getElementById(id);
const field=byId('field'), shelf=byId('shelf'), message=byId('message'), retry=byId('retry');
let collection, loading=false;

function showError(text) {
  field.replaceChildren();
  shelf.replaceChildren();
  message.textContent=text;
  retry.hidden=false;
}

function render() {
  if (byId('stars').hidden) return;
  let items;
  try {items=collection.list();}
  catch {showError('暫時讀不到珍藏，請檢查瀏覽器的儲存設定。');return;}
  const active=document.activeElement;
  const focusIndex=[...shelf.children].indexOf(active.parentElement);
  const points=[],rows=[];
  // Spread the lights across the sky. Each title highlights its own light.
  const columns=Math.ceil(Math.sqrt(items.length*2));
  const lines=Math.ceil(items.length/columns);
  items.forEach(({slug,title,articlePath},index)=>{
    const hash=[...slug].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
    const star=document.createElement('i');
    star.textContent='✦';
    const line=index%lines;
    const count=Math.ceil((items.length-line)/lines);
    star.style.left=100*(Math.floor(index/lines)+.35+(hash%31)/100)/count+'%';
    star.style.top=100*(line+.35+((hash>>>8)%31)/100)/lines+'%';
    star.style.fontSize=Math.max(10,Math.min(32,190/columns))+'px';
    const li=document.createElement('li');
    const link=document.createElement('a');
    link.href=articlePath;
    link.textContent=title;
    const highlight=()=>star.classList.toggle('lit',link.matches(':hover,:focus'));
    for (const event of ['mouseenter','mouseleave','focus','blur']) link.addEventListener(event,highlight);
    li.append(link);
    points.push(star);
    rows.push(li);
  });
  field.replaceChildren(...points);
  shelf.replaceChildren(...rows);
  message.textContent=items.length?'選一篇文章，沿著星光回去讀。':'星空還留著空位。到文章末尾按「☆ 珍藏文章」，再回來看看。';
  if (focusIndex>=0) {
    const same=rows.find(row=>row.firstChild.href===active.href);
    ((same || rows[Math.min(focusIndex,rows.length-1)])?.firstChild || byId('stars').querySelector('h1')).focus();
  }
}

async function observe() {
  if (loading) return;
  loading=true;
  if (retry===document.activeElement) byId('stars').querySelector('h1').focus();
  retry.hidden=true;
  message.textContent='正在讀取我的文章珍藏…';
  try {
    if (!collection) {
      collection=(await loadCatalog()).collection;
      collection.subscribe(render);
    }
    render();
  } catch {showError('暫時無法載入文章目錄，請稍後再試。');}
  finally {loading=false;}
}

function navigate() {
  const route=location.hash.slice(1);
  const view=['stars','arrival','seed'].includes(route)?route:'sky';
  for (const section of document.querySelectorAll('main section')) section.hidden=section.id!==view;
  sceneChanged(view);
  if (view==='stars') observe();
  if (view==='seed') visitSeed();
  const target=view==='sky'?byId('rift'):byId(view).querySelector('h1');
  target.focus({preventScroll:true});
  window.scrollTo(0,0);
}
retry.onclick=observe;
window.addEventListener('hashchange',navigate);
navigate();

// The build adds a skip link. Preserve the scene hash when moving focus.
document.querySelector('.aml-skip-link')?.addEventListener('click',event=>{
  event.preventDefault();
  const heading=document.querySelector('main section:not([hidden]) h1');
  heading.tabIndex=-1;
  heading.focus();
});

// Native fragment navigation can reset focus after module initialization.
if(location.hash==='#arrival') addEventListener('load',()=>requestAnimationFrame(()=>{
 if(location.hash==='#arrival' && document.activeElement===document.body){
  byId('arrival').querySelector('h1').focus({preventScroll:true})
  scrollTo(0,0)
 }
}),{once:true})
