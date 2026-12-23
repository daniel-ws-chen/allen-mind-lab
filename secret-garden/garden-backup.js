import {read,key} from './record.js';
import {careKey,historyFor,day} from './care.js';
import {state,ROSTER} from './roster.js';
import {readRecord,validate as validateSeasonal,KEY as seasonalKey,FORMAT as seasonalFormat} from './seasonal-starseed/seasonal.js';
export const FORMAT='AML-garden-v3';
export const MAX_BYTES=4194304;
function validateBackup(data){
  const {format,seed,history:h,savedAt}=data;
  const validTime=t=>Number.isSafeInteger(t)&&t>=seed.bornAt&&t<=savedAt;
  if(format!=='AML-starseed-v1'||!Number.isSafeInteger(savedAt)||savedAt>Date.now()+300000||
    typeof seed.id!=='string'||! /^[a-f0-9]{32}$/.test(seed.id)||typeof seed.name!=='string'||
    Array.from(seed.name).length>16||!validTime(seed.bornAt)||seed.bornAt<0||seed.bornAt>Date.now()||
    !Array.isArray(h.counts)||h.counts.length!==3||!Array.isArray(h.visits)||h.visits.length!==3||
    !Array.isArray(h.events)||h.events.length>5||typeof h.bloom!=='boolean'||
    !Number.isFinite(h.credit)||h.credit<0||h.credit>2||!Number.isFinite(h.floor)||
    h.floor<0||h.floor>(savedAt-seed.bornAt)/day*1.125+2)throw Error();
  const slot=t=>Math.floor((t-seed.bornAt)/day);
  h.visits.forEach((v,i)=>{
    const n=h.counts[i];
    if(!Number.isSafeInteger(n)||n<0||n>slot(savedAt)+1||!Array.isArray(v)||v.length>2||
      n<v.length||Boolean(n)!==Boolean(v.length)||
      v.some((t,j)=>!validTime(t)||(j&&slot(t)<=slot(v[j-1]))))throw Error();
  });
  const events=h.events.map(({text,now})=>{
    if(typeof text!=='string'||text.length>256||!validTime(now))throw Error();
    return {text,now};
  });
  const history={counts:h.counts,visits:h.visits,credit:h.credit,floor:h.floor,events,bloom:h.bloom};
  for(const k of ['phase','roots','lastSaved']){
    if(h[k]===undefined)continue;
    if(!Number.isSafeInteger(h[k])||h[k]<0||h[k]>(k==='lastSaved'?savedAt:3))throw Error();
    history[k]=h[k];
  }
  if(h.bloomAt!=null){
    if(!h.bloom||!validTime(h.bloomAt))throw Error();
    history.bloomAt=h.bloomAt;
    history.bloomEstimated=!!h.bloomEstimated;
  }
  return {format,savedAt,seed:{id:seed.id,name:seed.name,bornAt:seed.bornAt},history};
}

function ordinary(input){
  const multi=input.format==='AML-garden-v2';
  const data=validateBackup(multi?{...input,format:'AML-starseed-v1'}:input);
  const entries=[{seed:data.seed,history:data.history}];
  if(multi){
    if(input.partner){
      const partner=validateBackup(input.partner);
      entries.push(partner);
      data.seed.partner=partner.seed;
    }
    if(input.album!==undefined&&!Array.isArray(input.album))throw Error('Invalid album');
    data.seed.album=(input.album||[]).map(a=>{
      const entry=validateBackup(a);
      if(!Number.isSafeInteger(a.retiredAt)||!Number.isSafeInteger(a.bloomAt)||
         a.bloomAt<entry.seed.bornAt||a.bloomAt>a.retiredAt||a.retiredAt>entry.savedAt)throw Error('Invalid album');
      entries.push(entry);
      return {...entry.seed,bloomAt:a.bloomAt,retiredAt:a.retiredAt};
    });
  }
  if(new Set(entries.map(e=>e.seed.id)).size!==entries.length)throw Error('Duplicate seed');
  return {seed:data.seed,entries};
}
function checkRoster(input,live,savedAt){
  if(!input||!input.plants||typeof input.plants!=='object'||Array.isArray(input.plants))throw Error('Invalid roster');
  const valid=new Map(live.map(s=>[s.id,s]));
  const plants={};
  for(const [id,v] of Object.entries(input.plants)){
    const seed=valid.get(id);
    if(!seed||!v||!Number.isSafeInteger(v.paused)||v.paused<0||v.paused>savedAt-seed.bornAt||
      !(v.since===null||Number.isSafeInteger(v.since)&&v.since>=seed.bornAt&&v.since<=savedAt)||
      (v.since!==null&&v.paused>v.since-seed.bornAt))throw Error('Invalid roster');
    plants[id]={paused:v.paused,since:v.since};
  }
  if(input.selected!==null&&(!valid.has(input.selected)||plants[input.selected]?.since!=null))throw Error('Invalid selection');
  if(live.length&&!live.some(s=>plants[s.id]?.since==null))throw Error('No active plant');
  return {selected:input.selected,plants};
}
export function hasGarden(){
  return localStorage.getItem(key)!==null||localStorage.getItem(seasonalKey)!==null||localStorage.getItem(ROSTER)!==null;
}
export function makeBackup(now=Date.now()){
  const root=read(),seasonal=readRecord(now);
  if(!root&&!seasonal)throw Error('Empty garden');
  const pack=s=>validateBackup({format:'AML-starseed-v1',seed:s,history:historyFor(s),savedAt:now});
  const regular=root?pack(root):null;
  if(root&&(root.partner||root.album?.length)){
    regular.format='AML-garden-v2';
    if(root.partner)regular.partner=pack(root.partner);
    regular.album=(root.album||[]).map(a=>({...pack(a),retiredAt:a.retiredAt,bloomAt:a.bloomAt}));
  }
  const live=[root,root?.partner,seasonal?.seed].filter(Boolean);
  const current=state();
  const plants=Object.fromEntries(Object.entries(current.plants).filter(([id])=>live.some(s=>s.id===id)));
  const selected=live.some(s=>s.id===current.selected)&&plants[current.selected]?.since==null?current.selected:null;
  const data={format:FORMAT,savedAt:now,ordinary:regular,seasonal,roster:{selected,plants}};
  parseBackup(data);
  return data;
}
export function parseBackup(input){
  if(!input||typeof input!=='object')throw Error('Invalid backup');
  let regular=null,seasonal=null,roster=null,savedAt;
  if(input.format===FORMAT){
    savedAt=input.savedAt;
    if(!Number.isSafeInteger(savedAt)||savedAt<0||savedAt>Date.now()+300000||
      !Object.hasOwn(input,'ordinary')||!Object.hasOwn(input,'seasonal'))throw Error('Invalid timestamp');
    if(input.ordinary!==null){
      if(input.ordinary.savedAt!==savedAt)throw Error('Invalid timestamp');
      regular=ordinary(input.ordinary);
      if((input.ordinary.partner&&input.ordinary.partner.savedAt!==savedAt)||(input.ordinary.album||[]).some(e=>e.savedAt!==savedAt))throw Error('Invalid timestamp');
    }
    if(input.seasonal!==null)seasonal=validateSeasonal(input.seasonal,Math.min(savedAt,Date.now()));
    const live=[regular?.seed,regular?.seed.partner,seasonal?.seed].filter(Boolean);
    roster=checkRoster(input.roster,live,savedAt);
  }else if(input.format===seasonalFormat){
    seasonal=validateSeasonal(input);
  }else if(input.format==='AML-starseed-v1'||input.format==='AML-garden-v2'){
    regular=ordinary(input);
  }else throw Error('Unknown backup');
  if(!regular&&!seasonal)throw Error('Empty backup');
  if(seasonal&&regular?.entries.some(e=>e.seed.id===seasonal.seed.id))throw Error('Duplicate seed');
  return {regular,seasonal,roster,savedAt};
}
export function restoreGarden(data){
  const entries=data.regular?.entries||[];
  // All-or-nothing: never overwrite even a single existing seed, care log or roster.
  if(hasGarden()||entries.some(e=>localStorage.getItem(careKey(e.seed))!==null)||
     (data.seasonal&&localStorage.getItem(careKey(data.seasonal.seed))!==null))return false;
  const writes=entries.map(e=>[careKey(e.seed),JSON.stringify(e.history)]);
  if(data.regular)writes.push([key,JSON.stringify(data.regular.seed)]);
  if(data.seasonal)writes.push([seasonalKey,JSON.stringify(data.seasonal)]);
  if(data.roster)writes.push([ROSTER,JSON.stringify(data.roster)]);
  const written=[];
  try{
    for(const [k,v] of writes){
      if(localStorage.getItem(k)!==null)throw Error('Existing record');
      localStorage.setItem(k,v);written.push(k);
    }
  }catch(error){
    for(const k of written)localStorage.removeItem(k);
    throw error;
  }
  return true;
}
export function withGardenLock(fn){
  return navigator.locks?navigator.locks.request(key,()=>navigator.locks.request(seasonalKey,fn)):Promise.resolve().then(fn);
}
