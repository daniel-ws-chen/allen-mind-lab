import {evolution,fronds} from './evolution.js?v=20261217-growth3';
import {loadCatalog} from './catalog.js';
import {read,key} from './record.js';
import {dormant,ageSeed} from './roster.js?v=20261223-rotation1';
import {firstBloom,gifts,phase,phases,careKey,historyFor,day,elapsed} from './care.js?v=20261217-garden2';
import {makeBackup,parseBackup,restoreGarden,hasGarden,withGardenLock,MAX_BYTES} from './garden-backup.js?v=20261224-unified1';
import {ROSTER,seasonalKey} from './roster.js?v=20261223-rotation1';
export {read};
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
    try {view=evolution(seed,catalog,Date.now(),elapsed(ageSeed(seed),historyFor(seed),[],Date.now()).days);}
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
  cancelGift();
  get('garden-status').textContent='';
  renderGarden(seed);
  refreshTransfer();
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
    if (!birth && (!seed||seed.id!==currentSeed?.id)) throw Error('Missing seed');
    const next=birth?newSeed():{...seed,name};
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
  if(currentSeed&&e.key===careKey(currentSeed))renderGarden(currentSeed);
  if (!get('seed').hidden && (e.key===key || e.key===seasonalKey || e.key===ROSTER || e.key===null)) visitSeed();
});
window.addEventListener('pageshow',e=>{if(e.persisted && !get('seed').hidden) visitSeed();});


// One backup entry for the whole garden; avoid overwriting existing local records.
const panel=document.createElement('details');
panel.style.cssText='border:1px solid #e6c18e55;border-radius:18px;padding:14px 18px;margin:16px 0;background:#10273599;overflow-wrap:anywhere';
panel.innerHTML=`<summary style="cursor:pointer;color:#ffe4ab;min-height:44px;line-height:1.6;padding:8px 0">✧ 花園備份與移植</summary>
<p>您的星種與成長紀錄保存在<strong>目前這個瀏覽器</strong>，不會自動同步到其他裝置。換手機、換電腦、使用其他瀏覽器或清除網站資料前，請先備份。</p>
<p>一份花園備份包含所有常態及季節限定星種、名字、誕生日期、成長與陪伴手記、紀念冊，以及星種珍藏和培育狀態；不包含文章珍藏。</p>
<section aria-labelledby="garden-download-title">
<h2 id="garden-download-title" style="font-size:1.1rem;color:#ffe4ab;margin:1em 0 .35em">下載花園備份</h2>
<p>適合定期保存花園，或準備更換裝置時使用。</p>
<ol style="padding-inline-start:1.5em;margin:.5em 0 1em">
<li>點選「下載花園備份」，瀏覽器會產生一個 JSON 備份檔。</li>
<li>確認檔案已儲存在下載資料夾或您指定的位置，建議另存至自己的雲端硬碟。</li>
<li>日後星種長大或新增陪伴紀錄時，可再次下載最新備份。請保留最新版本，不必修改檔案內容。</li>
</ol>
<button type="button" id="seed-export" hidden>下載花園備份</button>
</section>
<section aria-labelledby="garden-restore-title" style="border-top:1px solid #e6c18e33;margin-top:1.2em;padding-top:.5em">
<h2 id="garden-restore-title" style="font-size:1.1rem;color:#ffe4ab;margin:.5em 0 .35em">移植花園備份</h2>
<p>適合在新裝置、新瀏覽器，或網站資料已清除後，找回原來的花園。</p>
<ol style="padding-inline-start:1.5em;margin:.5em 0 1em">
<li>先將備份檔帶到新裝置，再開啟 AML 星種室。<strong>請不要先認領新的星種。</strong></li>
<li>展開本區，點選「移植花園備份」，選擇先前下載的 JSON 檔（也相容舊版星種與星誕備份）。</li>
<li>核對畫面顯示的星種名稱、數量與紀念冊，再點選「確認移植」。完成後即可繼續照顧原有星種，已領取的限定星種也不受節日結束影響。</li>
</ol>
<div id="seed-import" hidden>
<button type="button" id="choose-seed">移植花園備份</button>
<input type="file" id="seed-file" accept=".json,application/json" hidden>
<p id="transfer-preview"></p>
<button type="button" id="confirm-seed" hidden>確認移植</button>
</div>
</section>
<p id="transfer-note" style="color:#b9f5e2" role="status"></p>
<p style="border-top:1px solid #e6c18e33;padding-top:.8em"><strong>請安心：</strong>移植只是把備份的紀錄複製到另一個瀏覽器，不會刪除原裝置的花園，也不會覆寫目的地已有的花園。兩處的成長紀錄不會自動合併或同步。備份檔由您自行保管，請勿公開分享。</p>
<p role="status" id="transfer-status" aria-live="polite"></p>`;
status.after(panel);
const message=get('transfer-status'), picker=get('seed-file'), confirmSeed=get('confirm-seed');
let pendingSeed;
function refreshTransfer(){
  const existing=hasGarden();
  get('seed-export').hidden=localStorage.getItem(key)===null&&localStorage.getItem(seasonalKey)===null;
  get('seed-import').hidden=existing;
  get('transfer-note').textContent=existing?'目前這個瀏覽器已有花園紀錄，可下載備份。為避免覆寫，移植按鈕僅在沒有花園紀錄的瀏覽器顯示。':'目前這個瀏覽器尚無花園紀錄，可以選擇備份檔移植。尚未領取星種者也可直接開始培育。';
}
get('seed-export').onclick=async()=>{
  try{
    const data=await withGardenLock(()=>makeBackup());
    const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
    if(blob.size>MAX_BYTES)throw Error('File too large');
    const a=document.createElement('a');
    const url=URL.createObjectURL(blob);
    a.href=url;a.download='AML-花園備份-'+data.savedAt+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    message.textContent='已請瀏覽器下載完整花園備份，請確認檔案已保存。';
  }catch{message.textContent='無法備份，請檢查花園紀錄及裝置時間。原有資料未更動。';}
};
get('choose-seed').onclick=()=>{picker.value='';picker.click();};
picker.onchange=async()=>{
  pendingSeed=null;confirmSeed.hidden=true;
  get('transfer-preview').textContent=message.textContent='';
  const file=picker.files[0];if(!file)return;
  try{
    if(file.size>MAX_BYTES)throw Error();
    const input=JSON.parse(await file.text());
    const data=parseBackup(input);
    if(file!==picker.files[0])return;
    pendingSeed=data;
    const regular=data.regular?.seed;
    const names=[regular,regular?.partner,data.seasonal?.seed].filter(Boolean).map(s=>s.name||'未命名星種');
    const count=(regular?1:0)+(regular?.partner?1:0)+(data.seasonal?1:0);
    get('transfer-preview').textContent='星種 '+count+' 株（'+names.join('、')+'） · 紀念冊 '+(regular?.album?.length||0)+' 株'+(data.savedAt?' · 備份於 '+new Date(data.savedAt).toLocaleDateString('zh-TW'):'')+'。確認後將移植至此瀏覽器。';
    confirmSeed.hidden=false;
  }catch{if(file===picker.files[0])message.textContent='無法讀取這份備份，請確認檔案格式與裝置時間。';}
};
confirmSeed.onclick=async()=>{
  if(!pendingSeed)return;
  const data=pendingSeed;
  confirmSeed.disabled=true;
  try{
    const ok=await withGardenLock(()=>restoreGarden(data));
    refresh();
    message.textContent=ok?'花園移植完成。歡迎回到花園！':'已有花園或陪伴紀錄，未覆寫。';
    pendingSeed=null;confirmSeed.hidden=true;picker.value='';
  }catch{message.textContent='移植失敗，請檢查瀏覽器儲存空間。原有資料未更動。';}
  finally{confirmSeed.disabled=false;}
};

function newSeed(){return {
      id:Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),
      bornAt:Date.now(),name:''
    }}

const garden=document.createElement('div');
garden.style.cssText='border:1px solid #e6c18e55;border-radius:18px;padding:14px 18px;margin:16px 0;background:#10273599;overflow-wrap:anywhere';
garden.innerHTML=`<strong style="color:#ffe1a3">✧ 我的星種花園</strong>
<p id="garden-current"></p><button id="switch-plant" hidden></button>
<details id="gifts"><summary>轉緣與續緣</summary>
<p id="gift-note"></p>
<p id="renew-info"></p><button id="renew-plant" hidden>轉緣之禮</button>
<p id="add-info"></p><button id="add-plant" hidden>續緣之禮</button>
<div id="decision" hidden><p id="question"></p><button id="accept-gift">確認結緣</button> <button id="cancel-gift">取消</button></div>
</details><details id="album" hidden><summary>花園紀念冊</summary><ol id="memories"></ol></details>
<p role="status" id="garden-status"></p>`;
for(const button of garden.querySelectorAll('button')){
  button.style.cssText='max-width:100%;white-space:normal;overflow-wrap:anywhere;justify-content:center';
}
get('season').after(garden);
const simple=({id,name,bornAt})=>({id,name,bornAt});
const title=s=>(s.name||'未命名')+' · '+tones[parseInt(s.id.slice(0,2),16)%5];
let request;
function cancelGift(){
  request=null;
  get('decision').hidden=true;
}
function renderGarden(s){
  if(!s)return;
  const other=get('switch-plant');
  try{
    const h=historyFor(s),gift=gifts(s,h,Date.now());
    const stored=dormant(s);
    get('garden-current').textContent=(stored?'珍藏中 ':'正在探望 ')+title(s)+'　·　'+phases[phase(evolution(s,null,Date.now(),elapsed(ageSeed(s),h,[],Date.now()).days).growth)];
    other.hidden=!s.partner;
    if(s.partner)other.textContent='探望 '+title(s.partner);
    get('gift-note').textContent=gift.note;
    get('renew-info').textContent='轉緣｜'+gift.renewal+'。將這株收入紀念冊，重新培育一株。';
    get('add-info').textContent='續緣｜'+gift.addition+(s.partner?'。':'。保留原株，一起培育第二株。');
    get('renew-plant').hidden=stored||!gift.renew;
    get('add-plant').hidden=stored||!gift.add;
    get('album').hidden=!s.album?.length;
    get('memories').replaceChildren(...(s.album||[]).map(a=>{
      const li=document.createElement('li');
      const h=historyFor(a);
      li.textContent=title(a)+' · '+new Date(a.bornAt).toLocaleDateString('zh-TW')+' 結緣，'+
        new Date(a.retiredAt).toLocaleDateString('zh-TW')+' 轉緣。陪伴 '+h.counts.reduce((x,y)=>x+y,0)+' 次。';
      return li;
    }));
  }catch{
    for(const id of ['renew-plant','add-plant','switch-plant'])get(id).hidden=true;
    get('garden-status').textContent='花園紀錄讀取失敗，暫停切換與結緣。';
  }
}
function ask(kind){
  request={kind,id:currentSeed.id};
  get('question').textContent=kind==='renew'?'將「'+title(currentSeed)+'」收入紀念冊後，這株會停止培育，無法直接切回。建議先下載備份。確定迎接新星種嗎？':'原株會保留，兩株各有自己的名字與陪伴手記。確定迎接第二株嗎？';
  get('decision').hidden=false;
  get('cancel-gift').focus();
}
async function changePlant({kind,id}){
  function commit(){
    const s=read();
    if(!s||s.id!==id||get('nickname').value.trim()!==s.name)throw Error();
    const h=historyFor(s),now=Date.now(),gift=gifts(s,h,now);
    if(kind==='switch'?!s.partner:dormant(s)||!gift[kind])throw Error();
    const next=kind==='switch'?simple(s.partner):newSeed();
    if(kind!=='switch'&&localStorage.getItem(careKey(next))!==null)throw Error();
    if(kind==='renew'){
      next.album=[{...simple(s),bloomAt:firstBloom(h),retiredAt:now},...(s.album||[])];
      if(s.partner)next.partner=s.partner;
    }else{
      next.partner=simple(s);
      if(s.album)next.album=s.album;
    }
    localStorage.setItem(key,JSON.stringify(next));
  }
  try{
    if(navigator.locks)await navigator.locks.request(key,commit);else commit();
    refresh();
    get('gifts').open=false;
    status.textContent=kind==='switch'?'已切換星種。':'新的星種誕生了，為它取個名字吧！';
    get('nickname').focus();
  }catch{get('garden-status').textContent='未變更花園。請先儲存名字，或重新確認星種與儲存空間。';}
  cancelGift();
}
get('switch-plant').onclick=()=>changePlant({kind:'switch',id:currentSeed.id});
get('renew-plant').onclick=()=>ask('renew');
get('add-plant').onclick=()=>ask('add');
get('cancel-gift').onclick=cancelGift;
get('accept-gift').onclick=()=>request&&changePlant(request);
setInterval(()=>{if(!document.hidden&&!get('seed').hidden)renderGarden(currentSeed);},60000);
