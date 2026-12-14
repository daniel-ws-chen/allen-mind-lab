import {evolution,fronds} from './evolution.js';
import {loadCatalog} from './catalog.js';
const key='amlGardenSeedV1';
const get=id=>document.getElementById(id);
const portrait=get('portrait'), status=get('seed-status');
const tones=['琥珀','青玉','冰藍','紫晶','玫瑰'];
const hues=[37,164,204,266,337];

let currentSeed, catalog, unavailable=false;
function draw(seed) {
  const id=seed?.id;
  get('growth').hidden=!seed;
  let view;
  if (seed) {
    let failed=unavailable;
    try {view=evolution(seed,catalog);}
    catch {failed=true; view=evolution(seed,null);}
    const stage=view.growth<.18?'光葉剛探出來':view.growth<.6?'光葉正向兩側舒展':'光葉已舒展成一片星芒';
    const note=failed?'暫時讀不到珍藏，仍會自然生長。':!catalog?'正在讀取星光…':
      view.colors.length?'葉脈映著你珍藏的館藏色彩。':'葉脈透著星種原本的光。';
    get('season').textContent=stage+'。'+note;
    get('reload-tints').hidden=!failed;
    get('tints').replaceChildren(...view.colors.map(({label,color})=>{
      const li=document.createElement('li');
      li.style.setProperty('--tint',color);
      li.textContent=label;
      return li;
    }));
  }
  const born=Boolean(id);
  const genes=(id || '00'.repeat(16)).match(/../g).map(x=>parseInt(x,16));
  const tone=genes[0]%tones.length;
  const hue=hues[tone]+genes[1]%19-9;
  const width=76+genes[2]%50, tilt=genes[3]%37-18;
  const strands=5+genes[4]%5;
  const color='hsl('+hue+' 85% 70%)';
  const outline='M0 -143 C '+width+' -62 '+width+' 88 0 119 C '+(-width)+' 88 '+(-width)+' -62 0 -143Z';
  const veins=Array.from({length:strands},(_,i)=>{
    const t=i/(strands-1)*2-1;
    return '<path d="M0 -143 C '+(width*t)+' -62 '+(width*t)+' 88 0 119" fill="none" stroke="white" stroke-opacity=".44"/>';
  }).join('');
  const sparks=Array.from({length:48},(_,i)=>{
    const angle=i*2.4, r=72+(genes[i%16]+i*41)%136;
    return '<circle cx="'+Math.cos(angle)*r+'" cy="'+Math.sin(angle)*r+'" r="'+(i%5===0?2:0.9)+'" fill="#ffefca"/>';
  }).join('');
  // All interpolated values are computed from validated bytes, never the name.
  portrait.innerHTML=`<svg viewBox="-240 -240 480 480" aria-hidden="true">
    <defs>
      <radialGradient id="aura"><stop stop-color="${color}" stop-opacity=".55"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
      <radialGradient id="shell" cx=".34" cy=".34" r=".68"><stop stop-color="#ffffff"/><stop offset=".25" stop-color="${color}"/><stop offset=".76" stop-color="#0c1835"/><stop offset="1" stop-color="${color}"/></radialGradient>
      <radialGradient id="heart"><stop stop-color="white"/><stop offset=".18" stop-color="#fff8c4"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
    </defs>
    <circle r="227" fill="url(#aura)"/>
    <g stroke="#fce2ae" opacity=".42" fill="none">
      <circle r="202" stroke-dasharray="1 7"/><circle r="181"/>
      <ellipse rx="218" ry="91" transform="rotate(-32)"/>
    </g>${sparks}
    ${born?fronds(view,color):''}
    ${born?`<g transform="rotate(${tilt})">
      <path d="${outline}" fill="url(#shell)" stroke="${color}" stroke-width="3"/>
      ${veins}
      <path d="M0 118 Q -14 139 0 160 Q 15 136 0 118" fill="${color}"/>
      <ellipse rx="56" ry="78" cy="24" fill="url(#heart)"/>
    </g>`:''}
    <circle r="40" fill="url(#heart)"/>
    <path fill="white" d="M0 -34 Q2 -2 23 0 Q2 2 0 34 Q-2 2 -23 0 Q-2 -2 0 -34"/>
  </svg>`;
  const traits=born?[tones[tone]+'色',width<100?'細長水滴':'圓潤水滴',strands+' 道光脈'].join(' · '):'';
  get('traits').textContent=traits;
  portrait.setAttribute('aria-label',traits||'一束微光，等待星種誕生');
}

export function read() {
  const raw=localStorage.getItem(key);
  if (raw===null) return null;
  const seed=JSON.parse(raw);
  if (!seed || typeof seed.id!=='string' || !/^[0-9a-f]{32}$/.test(seed.id) ||
      typeof seed.name!=='string' || !Number.isSafeInteger(seed.bornAt) ||
      seed.bornAt<0 || seed.bornAt>8640000000000000) throw Error('Invalid seed');
  return seed;
}

function refresh() {
  let seed;
  try {seed=read();}
  catch {
    get('birth').hidden=get('naming').hidden=true;
    get('seed-note').textContent='暫時無法讀取星種。請檢查儲存設定或備份原有紀錄。';
    get('seed').querySelector('h1').textContent='星種室';
    currentSeed=null;
    draw(null);
    return;
  }
  portrait.classList.remove('born');
  currentSeed=seed;
  draw(seed);
  get('birth').hidden=!!seed;
  get('naming').hidden=!seed;
  get('nickname').value=seed?.name || '';
  get('seed').querySelector('h1').textContent=seed?.name || (seed?'我的星種':'初遇星種');
  get('seed-note').textContent=seed?'誕生於 '+new Date(seed.bornAt).toLocaleDateString('zh-TW')+'。你可以慢慢想名字，隨時回來改。':initial;
}
const initial=get('seed-note').textContent;
function repaint() {
  if (!document.hidden && !get('seed').hidden && currentSeed) draw(currentSeed);
}
let loading=false;
async function connect() {
  if (loading) return;
  loading=true;
  try {
    if (!catalog) {
      catalog=await loadCatalog();
      catalog.collection.subscribe(repaint);
    }
    unavailable=false;
  } catch {unavailable=true;}
  finally {loading=false;repaint();}
}
get('reload-tints').onclick=connect;
document.addEventListener('visibilitychange',repaint);
setInterval(repaint,60000);

export function visitSeed(){
  if (!catalog) connect();
  status.textContent='';
  refresh();
}

async function save(birth) {
  const name=get('nickname').value.trim();
  if (!birth && Array.from(name).length>16) {
    status.textContent='名字請保留在 16 字以內。';
    return;
  }
  function commit() {
    const seed=read();
    if (birth && seed) return false;
    if (!birth && !seed) throw Error('Missing seed');
    const next=birth?{
      id:Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),
      bornAt:Date.now(),name:''
    }:{...seed,name};
    localStorage.setItem(key,JSON.stringify(next));
    return true;
  }
  try {
    const changed=navigator.locks?await navigator.locks.request(key,commit):commit();
    refresh();
    if (birth) {
      if (changed) portrait.classList.add('born');
      get('nickname').focus();
      status.textContent=changed?'你的星種誕生了。':'已找回原有星種。';
    } else status.textContent=name?'名字已儲存。':'已保留無名星種。';
  } catch {status.textContent='無法儲存星種，請檢查瀏覽器的儲存設定。';}
}
get('birth').onclick=()=>save(true);
get('naming').onsubmit=e=>{e.preventDefault();save(false);};
window.addEventListener('storage',e=>{
  if (!get('seed').hidden && (e.key===key || e.key===null)) visitSeed();
});
window.addEventListener('pageshow',e=>{if(e.persisted && !get('seed').hidden) visitSeed();});
