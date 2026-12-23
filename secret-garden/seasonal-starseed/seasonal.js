import {day,blank,touch,remember,elapsed,phase,phases} from '../care.js';
import {evolution} from '../evolution.js';
import {loadCatalog} from '../catalog.js';
import {plant,lunar} from '../cabin/plant.js';
import {describe} from '../cabin/species.js';

export const KEY='amlSeasonalStarseed2026:v1';
export const FORMAT='AML-seasonal-starseed-2026-v1';
const zoneDay=t=>new Date(t+8*3600000).toISOString().slice(0,10);
export const eligible=t=>zoneDay(t)>='2026-12-23'&&zoneDay(t)<='2026-12-26';
const $=id=>document.getElementById(id);
const safeInt=Number.isSafeInteger;
const stamp=t=>safeInt(t)&&t>=0;
export function validate(input,now=Date.now()){
  if(!input||input.format!==FORMAT||!input.seed||!input.history)throw Error('invalid edition');
  const {seed:s,history:h}=input;
  if(typeof s.id!=='string'||!/^[a-f0-9]{32}$/.test(s.id)||typeof s.name!=='string'||Array.from(s.name).length>16||!stamp(s.bornAt)||s.bornAt>now||!eligible(s.bornAt))throw Error('invalid seed');
  const validTime=t=>stamp(t)&&t>=s.bornAt&&t<=now;
  const slot=t=>Math.floor((t-s.bornAt)/day);
  if(!Array.isArray(h.counts)||h.counts.length!==3||!Array.isArray(h.visits)||h.visits.length!==3||
    !Array.isArray(h.events)||h.events.length>5||typeof h.bloom!=='boolean'||
    !Number.isFinite(h.credit)||h.credit<0||h.credit>2||!Number.isFinite(h.floor)||h.floor<0||h.floor>(now-s.bornAt)/day*1.125+2.01)throw Error('invalid history');
  h.visits.forEach((v,i)=>{
    const n=h.counts[i];
    if(!safeInt(n)||n<0||n>slot(now)+1||!Array.isArray(v)||v.length>2||n<v.length||Boolean(n)!==Boolean(v.length)||v.some((t,j)=>!validTime(t)||(j&&slot(t)<=slot(v[j-1]))))throw Error('invalid care');
  });
  const events=h.events.map(e=>{if(!e||typeof e.text!=='string'||e.text.length>256||!validTime(e.now))throw Error('invalid event');return {text:e.text,now:e.now};});
  const history={counts:h.counts.slice(),visits:h.visits.map(v=>v.slice()),credit:h.credit,floor:h.floor,events,bloom:h.bloom};
  if(h.phase!==undefined){if(!safeInt(h.phase)||h.phase<0||h.phase>3)throw Error('invalid phase');history.phase=h.phase;}
  if(h.bloomAt!==undefined){if(!h.bloom||!validTime(h.bloomAt))throw Error('invalid bloom');history.bloomAt=h.bloomAt;}
  if(h.bloom&&!history.bloomAt)throw Error('missing bloom');
  return {format:FORMAT,seed:{id:s.id,name:s.name,bornAt:s.bornAt},history};
}
export function readRecord(now=Date.now()){
  const raw=localStorage.getItem(KEY);
  return raw===null?null:validate(JSON.parse(raw),now);
}
function writeRecord(data,now=Date.now()){localStorage.setItem(KEY,JSON.stringify(validate(data,now)));}
function lock(fn){return navigator.locks?navigator.locks.request(KEY,fn):Promise.resolve().then(fn);}
export function createRecord(now=Date.now()){
  if(!eligible(now))throw Error('認領期間已結束');
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  return {format:FORMAT,seed:{id,name:'星誕',bornAt:now},history:blank()};
}
let catalog=null;
function items(){try{return catalog?.collection.list()||[]}catch{return [];}}
function growth(data,now){
  const age=elapsed(data.seed,data.history,items(),now);
  let view;try{view=evolution(data.seed,catalog,now,age.days);}catch{view=evolution(data.seed,null,now,age.days);}
  return {age,view,stage:phase(view.growth)};
}
function advance(data,now){
  const {age,stage}=growth(data,now),h=data.history;
  if(h.phase!==undefined&&stage>h.phase)remember(h,'星誕進入了「'+phases[stage]+'」。',now);
  h.phase=stage;h.credit=age.credit;
  if(age.days-h.floor>=1/24)h.floor=age.days;
  if(stage===3&&!h.bloom){h.bloom=true;h.bloomAt=now;remember(h,'星誕第一次綻放，平安與祝福的花語誕生。',now);}
  return data;
}
function tell(message){$('status').textContent=message;}
function paint(data,stage,view,now){
  const canvas=$('seasonal-plant'),c=canvas.getContext('2d');
  if(!c)return;
  const w=canvas.width,h=canvas.height;
  c.clearRect(0,0,w,h);
  for(let i=0;i<62;i++){const x=(i*113+23)%w,y=(i*71+29)%h;c.fillStyle=i%5?'#ffe2a366':'#fffae8bb';c.beginPath();c.arc(x,y,i%5?1.1:2,0,Math.PI*2);c.fill();}
  const seed=data?.seed??{id:'0123456789abcdef0123456789abcdef',bornAt:now,name:'星誕'};
  const record=data?.history??blank();
  const genes=seed.id.match(/../g).map(x=>parseInt(x,16));
  const traits=describe(1,genes,view?.colors||[],record,now);
  const spec={...lunar,...traits,stem:lunar.stem*traits.stemScale,stemScale:traits.stemScale,detail:.85,extra:stage,open:1,veins:10+stage*2,colors:view?.colors||[],crown:[5,5,5],width:18,base:'rgba(197,32,59,.94)',tip:'rgba(255,222,130,.95)',leaf:lunar.leaf,accent:'#d7bd70',accentStrength:.8};
  c.save();c.translate(w/2,h*.70);c.scale(1.48,1.48);plant(c,0,stage,0,0,0,spec);c.restore();
  canvas.setAttribute('aria-label','星誕 · '+phases[stage]+' · 金色星芒、青綠枝葉與節慶花瓣');
}
function render(){
  const now=Date.now();
  let data;
  try{data=readRecord(now);}catch{$('owned').hidden=true;$('claim-area').hidden=true;$('backup').hidden=true;$('restore').disabled=true;$('availability').textContent='星誕紀錄暫時無法讀取。原有資料不會被覆寫。';paint(null,0,null,now);return;}
  const allowed=eligible(now);
  $('claim-area').hidden=!!data||!allowed;
  $('owned').hidden=!data;
  $('backup').hidden=!data;
  $('restore').disabled=!!data;
  $('availability').textContent=data?'星誕已與您結緣，可永久陪伴，不受節日結束影響。':allowed?'限定認領：臺灣時間 12 月 23 日至 26 日。每個瀏覽器可額外認領一株。':'2026 聖誕限定認領期間已結束。曾認領的旅人仍可移植備份並繼續培育。';
  if(!data){paint(null,0,null,now);return;}
  const {view,stage}=growth(data,now);
  $('plant-name').textContent=data.seed.name||'星誕';
  if(document.activeElement!==$('nickname'))$('nickname').value=data.seed.name;
  $('stage').textContent=phases[stage]+' · 與星誕相遇的第 '+(Math.floor((now-data.seed.bornAt)/day)+1)+' 天';
  $('growth-progress').value=Math.round(view.growth*100);
  $('care-note').textContent='累積陪伴 '+data.history.counts.reduce((a,b)=>a+b,0)+' 次'+(view.colors.length?' · 葉脈映入 '+view.colors.map(x=>x.label).join('、'):'');
  const slot=t=>Math.floor((t-data.seed.bornAt)/day);
  document.querySelectorAll('[data-care]').forEach((b,i)=>{
    const last=data.history.visits[i].at(-1),done=last!==undefined&&slot(last)>=slot(now);
    b.disabled=done;b.querySelector('small').textContent=done?'本週期已吸收':['澆水','滋養','日照'][i];
  });
  $('events').replaceChildren(...data.history.events.map(e=>{const li=document.createElement('li');li.textContent=new Date(e.now).toLocaleDateString('zh-TW')+' · '+e.text;return li;}));
  $('bloom-note').hidden=!data.history.bloom;
  paint(data,stage,view,now);
}
async function act(change){
  try{const msg=await lock(()=>{const now=Date.now();const data=readRecord(now);const result=change(data,now);if(result?.record)writeRecord(result.record,now);return result?.message||'';});render();if(msg)tell(msg);}
  catch(error){tell(error.message==='認領期間已結束'?error.message:'未能儲存星誕。原有常態星種及其他紀錄未更動。');render();}
}
async function tick(){
  await lock(()=>{const now=Date.now(),data=readRecord(now);if(!data)return;const before=JSON.stringify(data);advance(data,now);if(before!==JSON.stringify(data))writeRecord(data,now);}).catch(()=>{});render();
}
if(typeof document!=='undefined'&&$('seasonal-plant')){
  $('claim').onclick=()=>act((data,now)=>data?{message:'已迎接星誕。'}:{record:createRecord(now),message:'星誕與您相遇了！'});
  $('rename').onsubmit=e=>{e.preventDefault();const name=$('nickname').value.trim();if(Array.from(name).length>16){tell('名字請保留在 16 字以內。');return;}act((data,now)=>{if(!data)return {};data.seed.name=name;return {record:advance(data,now),message:'名字已儲存。'};});};
  document.querySelectorAll('[data-care]').forEach((b,i)=>b.onclick=()=>act((data,now)=>{if(!data)return {};const done=touch(data.history,data.seed,i,now);return {record:advance(data,now),message:done?'星誕吸收了您的陪伴。':'這個培育週期已吸收，明天再來探望。'};}));
  $('backup').onclick=()=>{try{const data=readRecord();if(!data)return;const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.href=url;a.download='AML-星誕-2026-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);tell('已請瀏覽器下載星誕備份。');}catch{tell('無法備份星誕。');}};
  $('restore').onclick=()=>{$('restore-file').value='';$('restore-file').click();};
  $('restore-file').onchange=async()=>{const file=$('restore-file').files[0];if(!file)return;try{if(file.size>65536)throw Error();const input=JSON.parse(await file.text());validate(input);if(!confirm('移植這份星誕備份？已有星誕時不會覆寫。'))return;await act((data,now)=>data?{message:'已有星誕，未覆寫。'}:{record:validate(input,now),message:'星誕已回到花園。'});}catch{tell('備份格式無法辨識，未寫入任何紀錄。');}};
  window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)render();});
  window.addEventListener('pageshow',tick);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
  setInterval(()=>{if(!document.hidden)tick();},60000);
  render();
  loadCatalog().then(c=>{catalog=c;c.collection.subscribe(()=>tick());tick();}).catch(()=>tick());
}
