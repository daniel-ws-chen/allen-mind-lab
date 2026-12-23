import {read} from './record.js';
import {elapsed,historyFor,careKey} from './care.js';
import {readRecord,validate,KEY as seasonalKey} from './seasonal-starseed/seasonal.js';
export const ROSTER='amlStarseedRosterV1';
export const LIMIT=3;
const validSeed=s=>s&&typeof s.name==='string'&&/^[0-9a-f]{32}$/.test(s.id)&&Number.isSafeInteger(s.bornAt);
export function entries(){
 const result=[];
 const root=read();
 if(root){result.push({seed:root,seasonal:false});if(validSeed(root.partner)&&root.partner.id!==root.id)result.push({seed:{...root.partner,partner:{id:root.id,name:root.name,bornAt:root.bornAt},album:root.album},seasonal:false});}
 // A malformed seasonal record must not block access to ordinary plants.
 try{const data=readRecord();if(data&&!result.some(e=>e.seed.id===data.seed.id))result.push({seed:data.seed,seasonal:true});}catch{}
 return result;
}
export function state(){
 const raw=localStorage.getItem(ROSTER);
 if(!raw)return {selected:null,plants:{}};
 const s=JSON.parse(raw);
 if(!s||typeof s.plants!=='object'||!s.plants||Array.isArray(s.plants))throw Error('Invalid roster');
 for(const [id,v] of Object.entries(s.plants)){
  if(!/^[0-9a-f]{32}$/.test(id)||!v||!Number.isSafeInteger(v.paused)||v.paused<0||!(v.since===null||Number.isSafeInteger(v.since)&&v.since>=0))throw Error('Invalid roster');
 }
 return s;
}
const stamp=(s,id)=>s.plants[id]||{paused:0,since:null};
export function roster(s=state()){
 const all=entries(),active=[],stored=[];
 for(const e of all){const v=stamp(s,e.seed.id);if(v.since!==null||active.length>=LIMIT)stored.push(e);else active.push(e);}
 return {active,stored,selected:active.find(e=>e.seed.id===s.selected)||active[0]||null};
}
export function saveState(s){localStorage.setItem(ROSTER,JSON.stringify(s));}
export function select(id){
 const s=state();if(!roster(s).active.some(e=>e.seed.id===id))throw Error('not active');
 s.selected=id;saveState(s);
}
export function archive(id,now=Date.now()){
 const s=state(),r=roster(s);
 if(r.active.length<=1||!r.active.some(e=>e.seed.id===id))throw Error('保留至少一株培育中的星種');
 s.plants[id]={...stamp(s,id),since:now};
 if(s.selected===id)s.selected=r.active.find(e=>e.seed.id!==id).seed.id;
 saveState(s);
}
export function retrieve(id,now=Date.now()){
 const s=state(),r=roster(s);
 if(r.active.length>=LIMIT||!r.stored.some(e=>e.seed.id===id))throw Error('請先收存一株星種');
 const v=stamp(s,id);s.plants[id]={paused:v.paused+(v.since===null?0:Math.max(0,now-v.since)),since:null};
 s.selected=id;saveState(s);
}
export function dormant(seed){return stamp(state(),seed.id).since!==null;}
export function ageSeed(seed,now=Date.now()){
 const v=stamp(state(),seed.id);
 const paused=v.paused+(v.since===null?0:Math.max(0,now-v.since));
 return {...seed,bornAt:Math.min(now,seed.bornAt+paused)};
}
export function getHistory(entry){
 if(!entry.seasonal)return historyFor(entry.seed);
 const data=readRecord();
 if(!data||data.seed.id!==entry.seed.id)throw Error('seasonal changed');
 return data.history;
}
export function putHistory(entry,h,now){
 if(dormant(entry.seed))throw Error('dormant');
 if(!entry.seasonal){localStorage.setItem(careKey(entry.seed),JSON.stringify(h));return;}
 const data=readRecord(now);
 if(!data||data.seed.id!==entry.seed.id)throw Error('seasonal changed');
 localStorage.setItem(seasonalKey,JSON.stringify(validate({...data,history:h},now)));
}
export {seasonalKey};
