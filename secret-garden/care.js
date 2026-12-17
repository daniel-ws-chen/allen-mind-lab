// One bounded record per seed. Never write into the seed or the article shelf.
export const day=86400000
export const careKey=s=>'amlGardenCareV1:'+s.id
export const names=['澆水','滋養','日照']
export const phases=['初生','萌芽','孕蕾','初綻']
export const phase=g=>g<.06?0:g<.18?1:g<.6?2:3
export function blank(){return {counts:[0,0,0],visits:[[],[],[]],credit:0,floor:0,events:[],bloom:false}}
export function historyFor(seed){
 const raw=localStorage.getItem(careKey(seed))
 if(!raw)return blank()
 const h=JSON.parse(raw)
 if(!Array.isArray(h.counts)||h.counts.length!==3||h.counts.some(n=>!Number.isSafeInteger(n)||n<0)||
 !Array.isArray(h.visits)||h.visits.length!==3||
 h.visits.some(a=>!Array.isArray(a)||a.some(x=>!Number.isSafeInteger(x)||x<seed.bornAt))||
 !Number.isFinite(h.credit)||!Number.isFinite(h.floor)||!Array.isArray(h.events))throw Error('Invalid history')
 return h
}
export function remember(h,text,now){
 h.events.unshift({text,now})
 h.events.length=Math.min(5,h.events.length)
}
export function touch(h,seed,index,now){
 const slot=t=>Math.floor((t-seed.bornAt)/day)
 const stamps=h.visits[index]
 if(now<seed.bornAt||slot(stamps.at(-1)??(seed.bornAt-day))>=slot(now))return false
 while(stamps.length && now-stamps[0]>=day)stamps.shift()
 stamps.push(now)
 h.counts[index]++
 remember(h,'陪伴紀錄 · '+names[index],now)
 return true
}
export function elapsed(seed,h,items,now){
 const age=Math.max(0,(now-seed.bornAt)/day)
 const ramp=x=>Math.max(0,Math.min(1,x))
 const care=(h.counts.reduce((a,b)=>a+b,0)-h.visits.flat().reduce((s,t)=>s+1-ramp((now-t)/day),0))/24
 const light=items.reduce((s,a)=>s+ramp((now-Math.max(seed.bornAt,a.savedAt))/(7*day)),0)/6
 const credit=Math.max(h.credit,Math.min(2,age*.1,light))
 return {credit,days:Math.max(h.floor,age+credit+Math.min(age/8,care))}
}

export function firstBloom(h){
 return h.bloom ? h.bloomAt ?? h.events.find(e=>e.text==='第一次在培育艙看見初綻。')?.now : undefined
}
export function gifts(seed,h,now){
 const at=firstBloom(h)
 const renewal=at==null?null:at+7*day
 const dates=[at,...(seed.album||[]).map(s=>s.bloomAt),seed.partner?firstBloom(historyFor(seed.partner)):null].filter(Number.isSafeInteger)
 const addition=dates.length?Math.min(...dates)+14*day:null
 const when=(t,n)=>t==null?'初綻滿 '+n+' 天開放':now>=t?'已開放':new Date(t).toLocaleString('zh-TW')+' 開放'
 return {renew:renewal!==null&&now>=renewal,add:!seed.partner&&addition!==null&&now>=addition,
  renewal:when(renewal,7),addition:seed.partner?'兩株星種已相伴':when(addition,14),
  note:h.bloomEstimated?'舊手記缺少初綻日期，從再次探望時起算。':h.bloom&&!at?'回培育艙記下起算日。':''}
}
