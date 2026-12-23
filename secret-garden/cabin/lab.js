import {describe} from './species.js?v=20261217-growth3'
import {firstBloom,gifts,names,phases as stages,phase,day,blank,touch,remember,elapsed,historyFor,careKey} from '../care.js?v=20261217-garden2'
import {TAU,sin,cos,PI,pow,stops,oval,glow,line,jewel,plant,lunar} from './plant.js?v=20261217-growth3'
import {key} from '../record.js'
import {roster,select,archive,retrieve,ageSeed,getHistory,putHistory,ROSTER,seasonalKey} from '../roster.js?v=20261223-rotation1'
import {loadCatalog} from '../catalog.js'
import {evolution} from '../evolution.js?v=20261217-growth3'
const $=id=>document.getElementById(id), room=$('room'), c=room.getContext('2d')
const actions=[...document.querySelectorAll('.care button')]
const media=matchMedia('(prefers-reduced-motion: reduce)')
let stage=0,paused=media.matches,time=0,last=0,effect=-1,start=0,frame,W,H,scale,dpr
const rand=i=>Math.abs(sin(i*834.137)*938.237)%1
function resize(){
 W=room.clientWidth;H=room.clientHeight
 dpr=Math.min(2,devicePixelRatio)
 room.width=W*dpr;room.height=H*dpr
 scale=Math.min(H/1000,W/390)
 paint()
}
function scene(){
 const px=W/2,py=H*.73-scale*126
 const progress=Math.min(1,(performance.now()-start)/(paused?950:3600))
 const power=effect<0||progress>=1?0:paused?1:sin(PI*progress)
 let [water,feed,sun]=actions.map((_,i)=>effect===i?power:0)
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H)
 for(let i=1;i<160;i++){
  const x=W*(.09+.82*rand(i)),y=H*(.04+.64*rand(i+401))+sin(time*.29+i)*7
  const r=rand(i+131),b=.56+.42*sin(i*41+time*(.5+r))
  c.globalAlpha=b;oval(c,x,y,r*1.2,r*1.2,'#d1ffff')
  if(i%9===0)glow(c,x,y,7,'#72ebff',b)
 }
 c.globalAlpha=1
 glow(c,W*.26,H*.13,H*.37,'#4acbe8',.07+.05*sin(time*.6))
 c.translate(px,py);c.scale(scale,scale)
 if(sun){
  glow(c,165,-365,600,'#ffbf63',sun*.8)
  for(let i=0;i<24;i++){
   const x=rand(i)*237+sin(time+i)*11
   c.beginPath();c.moveTo(x,-780);c.lineTo(x+rand(i+50)*118,-780);c.lineTo(x-120,130);c.lineTo(x-317,130)
   c.fillStyle=stops(c.createLinearGradient(0,-590,0,130),['#fffbc22b','#ffd97200']);c.globalAlpha=sun*.63;c.fill()
  }
  c.globalAlpha=1
  oval(c,0,129,219,24,'rgba(255,222,143,'+sun*.33+')')
 }
 const now=performance.now()
 if(!paused&&now-absorb<2800)feed=Math.max(feed,sin((now-absorb)/2800*PI))
 let open=stage===3&&!record.bloom?0:1
 if(flight!==null){
  const u=paused?1:Math.min(1,(now-flight)/3600)
  open=u*u*(3-2*u)
  feed=Math.max(feed,sin(PI*u))
  for(let i=0;i<36;i++){
   const a=i*2.4,r=(25+i%8*14)*open
   jewel(c,spec.lean+cos(a)*r,-166+sin(a)*r*.8,.1+2*sin(PI*u),'#ffe89a')
  }
  if(u===1){
   flight=null;$('letter').disabled=false;bless()
   const journeyCard=$('journey-card')
   if(journeyCard&&mature())journeyCard.textContent='已初綻，可於培育艙開啟祝福小卡。'
   if(mature())$('meaning').textContent=meaning
   if(dialog.open)updateCard()
  }
 }
 plant(c,time,stage,water,feed,sun,{...spec,open})
 for(let i=0;i<45;i++){
  const q=(i*.618+time*.049)%1,x=(rand(i+39)-.5)*470+sin(time+i)*7,y=53-338*q
  c.globalAlpha=sin(q*PI)*(.6+.32*sin(i+time))
  jewel(c,x,y,rand(i+41)*1.28,'#ffdf98')
 }
 c.globalAlpha=1
 if(water)for(let i=0;i<18;i++){
  const u=(i*.618+time*.89)%1,x=rand(i+7)*172-86,y=-335+u*u*335
  c.globalAlpha=water
  line(c,[[x,y-23*u],[x,y]],'#b8f7ffbf',1.2)
  jewel(c,x,y,2.6,'#6cceff')
 }
 if(feed)for(let i=0;i<90;i++){
  const u=(i*.618+time*.46)%1,x=(1-u)*cos(i*44+u*2)*225,y=-65+130*u+sin(i+u*6)*68*(1-u)
  c.globalAlpha=feed*sin(PI*u);jewel(c,x,y,2.8,'#ffb632')
 }
 c.globalAlpha=1
 if(progress>=1&&effect>=0){effect=-1;actions.forEach(b=>b.setAttribute('aria-pressed',false))}
}
function paint(now=performance.now()){
 cancelAnimationFrame(frame)
 if(!seed||!spec)return
 if(!paused)time+=Math.max(0,Math.min(.06,(now-last)/1000))
 last=now;scene()
 if(!paused&&!document.querySelector('dialog[open]'))frame=requestAnimationFrame(paint)
}
let timer
function motion(){
 $('pause').textContent=paused?'▷':'Ⅱ'
 $('pause').title=paused?'啟動動態':'暫停動態'
 $('pause').setAttribute('aria-label',$('pause').title)
 effect=-1;actions.forEach(b=>b.setAttribute('aria-pressed',false));paint()
}
$('pause').onclick=()=>{paused=!paused;motion()}
media.onchange=()=>{paused=media.matches;motion()}
actions.forEach((b,i)=>b.onclick=()=>{
 const result=refresh(i)
 if(!result)return
 effect=i;start=performance.now();clearTimeout(timer)
 actions.forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
 const observation=['星泉落下，小葉輕輕舒展。','星露化為微光，沿著根系慢慢沉澱。','曦光灑落，枝葉迎向溫暖。'][i]
 const feedback=!result.safe?'這次陪伴暫時無法保存。':result.credited?'這次照顧已記入手記，養分會慢慢沉澱。':'這一輪已經吸收過了。想再陪它一會兒，隨時都可以。'
 $('status').textContent=observation+' '+feedback
 if(!result.bloomStarted&&flight===null)show('曦兒 ✦ '+observation+'\n'+feedback)
 paint()
 if(paused)timer=setTimeout(paint,1000)
})
// Print at 3x from the same botanical renderer. All text stays on this device.
const dialog=$('post'),card=$('card'),p=card.getContext('2d')
const demo=location.hash==='#demo' && (['localhost','127.0.0.1'].includes(location.hostname)||location.hostname.endsWith('.allen-mind-lab.pages.dev'))
let entry,seed,spec,meaning,catalog,label,record=blank(),flight=null,notice,absorb=-1e6
let previewTone=0,previewStage=3
function mature(){
 if(flight!==null||!seed)return false
 if(demo)return stage===3
 try{return stage===3 && roster().selected?.seed.id===seed.id && record.bloom}catch{return false}
}
function show(text){
 clearTimeout(notice)
 $('reveal').hidden=false
 $('reveal').textContent=text
 notice=setTimeout(()=>$('reveal').hidden=true,7200)
}
// A quiet, calendar-based message; no tracking, storage, rewards or network calls.
const whispers=[
 '有些成長，在看不見的地方悄悄發生。',
 '知識不必急著累積，生命也不必急著綻放。',
 '今天若只是來看看它，也是一種美好的陪伴。',
 '每一片新葉，都有自己的時節。',
 '值得珍藏的文字，往往會在日後的某一刻重新發光。',
 '不必讓每一天都有成果，安靜的日子也有意義。',
 '一點溫柔，便足以讓平凡的日子多一分光。',
 '閱讀是與世界相遇，陪伴是與生命相遇。',
 '花園不問您離開了多久，只歡迎您此刻的到來。',
 '根系在寂靜中伸展，生命在等待中積蓄力量。',
 '不必追逐所有星光，留住真正照亮您的那一道。',
 '花開有時，花未開時，也有自己的美。',
 '願您照顧小生命的同時，也留一點溫柔給自己。',
 '有些問題不必立刻找到答案，可以先讓它在心裡發芽。',
 '一朵花不必與另一朵花比較，才能擁有自己的美好。',
 '偶爾慢下來，才會看見那些平日忽略的微光。'
]
function updateWhisper(now){
 const date=new Date(now)
 const index=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/day)
 const phrase=whispers[((index%whispers.length)+whispers.length)%whispers.length]
 let aside=$('xier-whisper')
 if(!aside){
  aside=document.createElement('aside')
  aside.id='xier-whisper'
  aside.setAttribute('aria-label','曦兒的星空低語')
  aside.style.cssText='max-width:680px;margin:0 auto;padding:22px 20px 18px;text-align:center;border-top:1px solid #c8a56540;color:#e2d1b4;overflow-wrap:anywhere'
  aside.innerHTML='<small>✧ 曦兒的星空低語</small><p id="whisper-phrase" style="font-size:15px;line-height:1.8;margin:8px 0 0"></p>'
  document.querySelector('footer').before(aside)
 }
 if($('whisper-phrase').textContent!==phrase)$('whisper-phrase').textContent=phrase
}
const careLabels=actions.map(button=>button.querySelector('small').textContent)
const localTime=new Intl.DateTimeFormat('zh-TW',{
 month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
})
function renderCare(now,safe,items){
 // The same birth-relative day used by touch(), independent of local midnight.
 const cycle=Math.floor((now-seed.bornAt)/day)
 const startAt=seed.bornAt+cycle*day
 const done=[]
 actions.forEach((button,i)=>{
  const absorbed=record.visits[i].at(-1)>=startAt
  if(absorbed)done.push(names[i])
  const caption=button.querySelector('small')
  caption.textContent=!safe?'待確認':absorbed?'✓ 已記錄':careLabels[i]
 })
 const next=localTime.format(Math.ceil((startAt+day)/1000)*1000)
 $('care-summary').textContent=!safe?'暫時無法確認陪伴紀錄。':
  (done.length?'這一輪已記錄'+done.join('、')+'。':'這一輪還沒接受照顧。')+
  '下一輪從 '+next+' 開始。即使沒空回來，星種也會自然生長。'
 const link=$('reread-link')
 link.hidden=!items?.length
 if(items?.length){
  const article=items[Math.max(0,cycle)%items.length]
  link.href=article.articlePath
  link.textContent='重讀〈'+article.title+'〉'
  $('reread-note').textContent='當初讓您想留下這篇文章的，是哪一句話？'
 }else{
  $('reread-note').textContent=items===null?'暫時讀不到珍藏。':'遇到想再讀的文章，按下「☆ 珍藏文章」，下次就能在這裡重逢。'
 }
}
function changeRoster(fn){
 try{fn();flight=null;effect=-1;actions.forEach(b=>b.setAttribute('aria-pressed',false));refresh();}
 catch(e){show(e.message||'無法更新收藏，原有紀錄未變更。')}
}
function renderRoster(){
 const r=roster(),selected=r.selected?.seed.id;
 const slots=$('roster-slots');
 slots.replaceChildren(...Array.from({length:3},(_,i)=>{
  const e=r.active[i],b=document.createElement('button');
  b.type='button';b.textContent=e?(e.seasonal?'✦ ':'')+(e.seed.name||'未命名'):'空席';
  b.disabled=!e;b.setAttribute('aria-pressed',String(e?.seed.id===selected));
  if(e)b.onclick=()=>changeRoster(()=>select(e.seed.id));return b;
 }));
 for(const [id,d] of [['roster-prev',-1],['roster-next',1]]){
  $(id).disabled=r.active.length<2;
  $(id).onclick=()=>changeRoster(()=>select(r.active[(r.active.findIndex(e=>e.seed.id===selected)+d+r.active.length)%r.active.length].seed.id));
 }
 $('roster-open').textContent='✧ 珍藏館'+(r.stored.length?' · '+r.stored.length:'');
 $('roster-open').onclick=()=>{$('roster-dialog').showModal();};
 $('roster-active').replaceChildren(...r.active.map(e=>rosterRow(e,false,r.active.length)));
 $('roster-stored').replaceChildren(...r.stored.map(e=>rosterRow(e,true,r.active.length)));
 $('roster-empty').hidden=r.stored.length!==0;
}
function rosterRow(e,stored,n){
 const row=document.createElement('div'),name=document.createElement('span'),b=document.createElement('button');
 row.className='roster-row';name.textContent=(e.seasonal?'✦ ':'')+(e.seed.name||'未命名');b.type='button';
 b.textContent=stored?'取回培育':'收入珍藏';
 b.disabled=stored?n>=3:n<=1;
 b.onclick=()=>{if(!stored&&!confirm('將「'+name.textContent+'」暫時收入珍藏館？名字及手記將保留。'))return;changeRoster(()=>stored?retrieve(e.seed.id):archive(e.seed.id));};
 row.append(name,b);return row;
}
function refresh(action){
 const previous=seed?.id
 const now=Date.now()
 let safe=true
 try{
  seed=demo?{id:'0'+previewTone+'1234567890abcdef1234567890abcd',name:'展示星種',bornAt:now-[0,2,9,60][previewStage]*day}:(entry=roster().selected)?.seed
 }catch{seed=null}
 if(!seed){cancelAnimationFrame(frame);location.replace('/secret-garden/#seed');return}
 if(!demo)renderRoster()
 if(previous&&previous!==seed.id&&Number.isInteger(action)){
  flight=null;$('reveal').hidden=true;if(dialog.open)dialog.close()
  refresh()
  show('另一個分頁切換了星種，請確認後再照顧。')
  return
 }
 updateWhisper(now)
 if(previous && previous!==seed.id){flight=null;$('reveal').hidden=true;if(dialog.open)dialog.close();if(!paused&&room.animate)room.animate([{opacity:.32,transform:'scale(.985)'},{opacity:1,transform:'scale(1)'}],{duration:380,easing:'ease-out'})}
 if(!demo)try{record=getHistory(entry)}catch{safe=false;if(previous!==seed.id)record=blank()}
 const old=JSON.stringify(record)
 if(record.bloom&&record.bloomAt==null){
  const original=firstBloom(record)
  record.bloomAt=original??now
  if(original==null)record.bloomEstimated=true
 }
 const lastPhase=record.phase,lastRoots=record.roots
 let items=[],source=catalog?.domains?catalog:null
 try{items=source?.collection.list()||[]}catch{source=null}
 const credited=safe&&Number.isInteger(action)?touch(record,seed,action,now):false
 const age=elapsed(demo?seed:ageSeed(seed,now),record,items,now)
 const view=evolution(seed,source,now,age.days)
 stage=demo?previewStage:phase(view.growth)
 const detail=Math.min(1,(view.growth-[0,.06,.18,.6][stage])/[.06,.12,.42,.25][stage])
 const extra=Math.max(0,Math.floor(detail*3))
 if(source){
  const latest=items[0]?.savedAt||0
  if(latest>0 && (record.lastSaved??seed.bornAt)<latest){
   absorb=performance.now()
   remember(record,'新珍藏的光映入了葉脈。',now)
  }
  record.lastSaved=latest
 }
 if(record.phase!==undefined && stage>record.phase)remember(record,'星種進入了「'+stages[stage]+'」。',now)
 else if(record.phase===stage && extra>record.roots)remember(record,'玻璃皿裡多了新根。',now)
 record.phase=stage;record.roots=extra
 record.credit=age.credit
 if(stage!==lastPhase||age.days-record.floor>=1/24||extra>lastRoots)record.floor=age.days
 const genes=seed.id.match(/../g).map(x=>parseInt(x,16))
 const tone=entry?.seasonal?1:genes[0]%5,hue=[37,164,204,266,337][tone]+genes[1]%19-9
 const traits=describe(tone,genes,view.colors,record,now)
 spec={...lunar,...traits,stem:lunar.stem*traits.stemScale,extra,detail:Math.floor(detail*100)/100,open:1,veins:7+stage*2+extra,colors:view.colors,base:'hsla('+hue+',85%,67%,.9)',tip:'hsla('+(hue+24)+',92%,84%,.8)',
  leaf:lunar.leaf.map(([side,h,a,l,b,d],i)=>[side,h,a+(genes[3]%37-18)/200,l*traits.leafLength,b*(.76+genes[2]%50/100)*traits.leafScale,d*(.7+genes[6+i]%60/100)])}
 if(entry?.seasonal)Object.assign(spec,{crown:[5,5,5],width:18,base:'rgba(197,32,59,.94)',tip:'rgba(255,222,130,.95)',leaf:lunar.leaf,accent:'#d7bd70',accentStrength:.8})
 meaning=entry?.seasonal?'平安與祝福，願星光長伴。':traits.meaning
 label=seed.name||'我的星種'
 const bloomStarted=stage===3&&!record.bloom&&(demo||catalog||!safe)
 if(bloomStarted){
  record.bloom=true;record.bloomAt=now
  remember(record,'第一次在培育艙看見初綻。',now)
  flight=paused?null:performance.now()
  if(paused)bless()
 }
 $('letter').disabled=stage===3&&(!record.bloom||flight!==null)
 if(!demo&&safe&&old!==JSON.stringify(record))try{putHistory(entry,record,now)}catch{safe=false}
 document.querySelector('h1').textContent=label
 $('phase').textContent=stages[stage]+'　·　'+(entry?.seasonal?'聖誕限定 · 星誕':traits.tone)
 room.setAttribute('aria-label',label+' · '+stages[stage]+'，玻璃培育艙')
 $('current').textContent=(safe?'':'無法保存培育手記，原紀錄未覆寫。')+label+' · '+traits.tone+' · '+stages[stage]+'。'+
 ['種核旁有兩片小葉，接下來會長出嫩莖。','新葉正沿著嫩莖伸展，接下來會孕育花苞。','枝頭已有花苞，初綻時會揭曉花語。',meaning][stage]+
 (view.colors.length?' 葉脈映著'+view.colors.map(x=>x.label).join('、')+'的光。':'')+
 (source?' '+traits.observation:' 暫時無法讀取珍藏，知識塑形會在資料恢復後重新呈現。')
 $('events').replaceChildren(...record.events.map(e=>{const li=document.createElement('li');li.textContent=new Date(e.now).toLocaleString('zh-TW')+'　'+e.text;return li}))
 if(!record.events.length){const li=document.createElement('li');li.textContent='手記才剛翻開第一頁，期待與您一起記下新的生命時光。';$('events').append(li)}
 // Read-only journey preview: no changes to seed or care storage.
 let journey=$('life-journey')
 if(!journey){
  journey=document.createElement('section')
  journey.id='life-journey'
  journey.setAttribute('aria-labelledby','journey-title')
  journey.style.cssText='border-top:1px solid #c8a56555;margin-top:20px;padding-top:14px'
  journey.innerHTML='<h3 id="journey-title">✧ 生命航程</h3><ol id="journey-stage" class="journey-steps" aria-label="星種生命階段"></ol><p id="journey-next"></p><div class="milestone-list"><div class="milestone bloom"><strong>✦ 寄一縷星光</strong><p id="journey-card"></p></div><div class="milestone renewal"><strong>◇ 轉緣之禮</strong><p id="renew-date"></p></div><div class="milestone addition"><strong>◇ 續緣之禮</strong><p id="add-date"></p></div></div><a href="/secret-garden/#seed" style="color:#bcece4">回星種室探望我的花園 →</a><p class="journal-blessing">曦兒：不必急著抵達下一站，每一段生命時光，都值得好好珍惜。</p>'
  const identity=document.createElement('section')
  identity.style.cssText='border:1px solid #c8a56555;border-radius:14px;padding:12px 16px;background:#102735;margin:18px 0'
  identity.innerHTML='<small>✧ 結緣紀念</small><p id="seed-days" style="font-size:22px;color:#ecd4a7;margin:6px 0"></p><p id="seed-birthday" style="margin:4px 0"></p><p id="seed-story" style="color:#bcece4;margin:8px 0"></p>'
  $('current').before(identity)
  const greeting=document.createElement('blockquote')
  greeting.style.cssText='margin:16px 0;padding:10px 14px;border-left:2px solid #c8a565;color:#e2d1b4;font-size:14px;line-height:1.85;white-space:pre-line'
  greeting.textContent='園丁種下知識，而我守候生命。\n我會陪您留意那些微小的變化，見證每一次萌芽與綻放。\n您不必每天回來，也不必急著讓它長大。\n偶爾想起這裡時，就來看看它吧。\n星空依舊，花園也在。\n—— 曦兒'
  identity.before(greeting)
  const careNote=document.createElement('p')
  careNote.id='care-summary'
  identity.append(careNote)
  const observationTitle=document.createElement('h3');observationTitle.textContent='✧ 生命觀察';$('current').before(observationTitle)
  const spectrum=document.createElement('section');spectrum.id='knowledge-spectrum';spectrum.setAttribute('aria-labelledby','spectrum-title');spectrum.innerHTML='<h3 id="spectrum-title">✧ 生命中的知識色彩</h3><div id="spectrum-colors"></div><p class="spectrum-note">曦兒：星種保有原本的品種，珍藏經過時間沉澱，會漸漸改變葉片、根系、花瓣與姿態；不同主題混合後會形成不同樣貌。</p>';$('current').after(spectrum)
  const eventsTitle=document.createElement('h3');eventsTitle.textContent='✧ 最近的陪伴';$('events').before(eventsTitle)
  const privacy=document.createElement('p');privacy.className='journal-privacy';privacy.textContent='小提醒：星種與手記保存在目前的瀏覽器。換裝置或清除網站資料可能遺失紀錄；常態星種可在星種室下載備份，星誕仍保存在認領時的瀏覽器。初綻後也能製作祝福小卡。'
  $('events').after(journey)
  const reading=document.createElement('section')
  reading.className='journal-guide'
  reading.innerHTML='<h3>✧ 與珍藏重逢</h3><a id="reread-link" style="color:#bcece4;text-decoration:underline;overflow-wrap:anywhere"></a><p id="reread-note"></p>'
  spectrum.after(reading)
  journey.after(privacy)
 }
 $('seed-birthday').textContent='星種誕生日：'+new Date(seed.bornAt).toLocaleDateString('zh-TW')
 $('seed-days').textContent='與 '+label+' 相遇的第 '+(Math.floor(Math.max(0,now-seed.bornAt)/day)+1)+' 天'
 $('seed-story').textContent=traits.tone+'星種｜'+['溫暖與希望 · 凝聚晨光而生，將微小的暖意慢慢化為生命的光芒。','生機與韌性 · 誕生於寧靜的綠意之中，在日常陪伴裡舒展生命。','沉靜與自在 · 承載星海的清澈，在自己的節奏中緩緩生長。','探索與智慧 · 來自幽深的星空，將未知與好奇孕育成獨特的花朵。','溫柔與祝福 · 由細碎的柔光凝聚而成，等待一段溫暖的陪伴。'][tone]
 $('journey-next').textContent='下一份期待：'+['等待新葉舒展，迎接萌芽。','靜候枝頭孕育第一顆花苞。','等待第一朵花綻放，揭曉花語。','欣賞初綻後持續演化的花語與生命樣貌。'][stage]
 renderJourney(stage)
 try{
  if(entry?.seasonal){$('renew-date').textContent='季節限定星種，認領後永久陪伴。';$('add-date').textContent='可於共用培育艙切換與收藏。'}else{
  const gift=gifts(seed,record,now)
  $('renew-date').textContent=gift.renewal+'。'+gift.note
  $('add-date').textContent=gift.addition+'。'}
 }catch{
  $('renew-date').textContent=$('add-date').textContent='暫時讀不到花園紀錄。'
 }
 renderSpectrum(view.colors)
 renderCare(now,safe,source?items:null)
 $('journey-card').textContent=mature()&&flight===null?'已初綻，可於培育艙開啟祝福小卡。':'首次綻放後，解鎖花語及祝福小卡。'

 $('meaning').textContent=mature()?meaning:'花語會在星種自然初綻時揭曉。'
 if(dialog.open)updateCard()
 if(W)paint()
 return {credited,safe,bloomStarted}
}
function renderJourney(current){
 const shapes=[
 '<path d="M24 38V24M24 29Q9 28 10 16Q24 17 24 29M24 24Q38 24 38 12Q24 12 24 24"/>',
 '<path d="M24 40V12M24 31Q8 30 8 20Q24 19 24 31M24 24Q40 23 40 12Q24 12 24 24M24 16Q13 15 15 6Q25 6 24 16"/>',
 '<path d="M24 40V16M24 32Q8 31 8 21Q24 20 24 32M24 25Q40 24 40 15Q24 15 24 25M24 16Q12 9 24 3Q36 9 24 16Z"/>',
 '<path d="M24 40V17M24 32Q8 31 8 21Q24 20 24 32M24 25Q40 24 40 15Q24 15 24 25"/><circle cx="24" cy="10" r="4"/><path d="M24 6Q14 -2 15 8Q6 13 18 16Q24 25 30 16Q42 13 33 8Q34 -2 24 6Z"/>'
 ]
 $('journey-stage').replaceChildren(...stages.map((name,i)=>{const li=document.createElement('li');li.className=i===current?'journey-current':i<current?'journey-past':'journey-future';if(i===current)li.setAttribute('aria-current','step');li.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true">'+shapes[i]+'<path d="M8 41H40"/></svg>';const title=document.createElement('span');title.textContent=name;li.append(title);const status=document.createElement('small');status.textContent=i===current?'目前':i<current?'已走過':'待相遇';li.append(status);return li}))
}
function renderSpectrum(colors){
 const target=$('spectrum-colors')
 if(!colors.length){const p=document.createElement('p');p.textContent='目前葉脈透著星種原本的光。當您珍藏喜愛的文章，知識色彩將在此慢慢浮現。';target.replaceChildren(p);return}
 const list=document.createElement('ul');list.className='spectrum-list'
 for(const {label,color} of colors){const li=document.createElement('li');const dot=document.createElement('span');dot.className='spectrum-dot';dot.style.backgroundColor=color;dot.setAttribute('aria-hidden','true');const name=document.createElement('span');name.textContent=label;li.append(dot,name);list.append(li)}
 target.replaceChildren(list)
}
function bless(){show('曦兒 ✦ 願你的每一次綻放，都有人溫柔看見。\n'+meaning)}
$('journal').onclick=()=>{
 if(!refresh())return
 $('notes').showModal()
}
$('notes').onclose=()=>paint()
// High-contrast greeting card typography, independent of the cultivation renderer.
const cardFont='"Noto Sans TC","Microsoft JhengHei","PingFang TC",system-ui,sans-serif'
function cardFontAt(size,weight){p.font=weight+' '+size+'px '+cardFont}
function write(s,y,size,color='#fff1cf',weight=600,maxWidth=516){
 s=String(s)
 cardFontAt(size,weight)
 // Preserve natural glyph proportions instead of squeezing text horizontally.
 while(size>14&&p.measureText(s).width>maxWidth){size--;cardFontAt(size,weight)}
 p.fillStyle=color;p.fillText(s,300,y)
}
function cardLines(value,maxChars=20){
 const chars=Array.from(String(value))
 const lines=[]
 for(let i=0;i<chars.length;i+=maxChars)lines.push(chars.slice(i,i+maxChars).join(''))
 return lines
}
function drawCard(){
 if(!seed||!spec)return
 p.setTransform(3,0,0,3,0,0);p.textAlign='center';p.textBaseline='middle'
 p.fillStyle='#041626';p.fillRect(0,0,600,800)
 if($('cabin').naturalWidth)p.drawImage($('cabin'),-118,-30,836,558)
 // Keep the art above the text panel; the panel never overlaps the words.
 p.fillStyle=stops(p.createLinearGradient(0,355,0,410),['#04162600','#041626']);p.fillRect(0,355,600,445)
 p.save();p.translate(300,277);p.scale(.72,.72);plant(p,1.6,stage,0,0,0,spec);p.restore()
 p.fillStyle='#041626ee';p.fillRect(22,398,556,380)
 p.fillStyle='#041626d9';p.fillRect(25,29,600,52)
 p.strokeStyle='#dbc18c';p.lineWidth=1.15;p.strokeRect(16,16,568,768);p.strokeRect(21,21,558,758)
 for(const x of [48,552]){
  line(p,[[x,43],[x+2,54],[x+9,56],[x+2,58],[x,69],[x-2,58],[x-9,56],[x-2,54],[x,43]],'#f9dca2',1.2)
 }
 const date=new Date(),birthday=new Date(seed.bornAt)
 const dateLabel=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('.')
 const companionDays=Math.floor(Math.max(0,date.getTime()-seed.bornAt)/day)+1
 write(spec.tone+'星種 · '+stages[stage],55,24,'#ffe5ae',700,450)
 write(label,427,36,'#fff3d6',700)
 const flowerLines=cardLines(mature()?meaning:'靜待初綻',20)
 const flowerStart=flowerLines.length===1?469:459
 flowerLines.forEach((s,i)=>write(s,flowerStart+i*29,25,'#bceee5',600))
 write('願每一次安靜的等待，都有光溫柔地回應你。',514,22,'#f5ead4',500)
 write('結緣 '+dateLabel(birthday)+'　·　相伴第 '+companionDays+' 天',546,20,'#e9d8b8',500)
 line(p,[[75,564],[525,564]],'#b79b645c',1.3)
 const to=$('to').value.trim(),from=$('from').value.trim()
 if(to)write('致　'+to,584,24,'#ffdfa0',600)
 const note=$('note').value.replace(/\s+/g,' ').trim()
 if(!note){
  write('一人一星種，一花一世界，一語一機緣。',636,24,'#fff3d6',600)
 }else{
  const lines=cardLines(note,20)
  const start=lines.length===1?636:lines.length===2?625:615
  lines.forEach((s,i)=>write(s,start+i*31,25,'#fff9ec',600))
 }
 if(from)write('—　'+from,703,23,'#ffe6b6',600)
 line(p,[[75,724],[525,724]],'#b79b645c',1.3)
 write('紀念日期 '+dateLabel(date),741,19,'#e9d8b8',500)
 write('ALLEN MIND LAB · allenmindlab.com',765,19,'#f9dca2',600)
}
$('letter').onclick=()=>{
 if(!refresh()||$('letter').disabled)return
 dialog.showModal();cancelAnimationFrame(frame);updateCard()
}
function updateCard(){
 drawCard()
 for(const id of ['save','share','mail','fb'])$(id).disabled=!mature()
 $('hint').textContent=mature()?'1800 × 2400 PNG · 留言只在此裝置處理':`🔒 祝福小卡尚未解鎖（目前：${stages[stage]}）。每一朵花都有自己的時節。當星種首次綻放，專屬花語與下載、分享功能將同步解鎖。現在可以先預覽小卡，慢慢陪伴它長大。`
}
$('cabin').addEventListener('load',drawCard)
dialog.oninput=drawCard
$('close').onclick=()=>dialog.close()
dialog.onclose=()=>paint()
function exportCard(share,via){
 if(!refresh()||!mature())return
 const exporting=seed.id
 const target=via==='fb'?window.open('about:blank','_blank'):null
 if(target)target.opener=null
 drawCard()
 card.toBlob(async blob=>{
  if(!mature()||seed.id!==exporting){target?.close();return}
  if(!blob){target?.close();$('hint').textContent='暫時無法產生圖片，請再試一次。您的星種與留言仍然保留。';return}
  const file=new File([blob],'AML-starseed-'+exporting.slice(0,8)+'.png',{type:'image/png'})
  if(share&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file],title:label+' · 初綻祝福'});return}
   catch(e){if(e.name==='AbortError')return}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click()
  if(target)target.location.href='https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fallenmindlab.com%2Fsecret-garden%2F'
  if(via==='mail')location.href='mailto:?subject='+encodeURIComponent('寄一縷星光 · AML')+'&body=https%3A%2F%2Fallenmindlab.com%2Fsecret-garden%2F'
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  $('hint').textContent=via==='fb'&&!target?'已提出 PNG 下載請求；瀏覽器未開啟 Facebook 分享頁，請自行開啟 Facebook 並附加圖片。':via?'已提出 PNG 下載請求，請確認檔案已儲存，再手動附加圖片。':share?'瀏覽器無法直接分享，已改用 PNG 下載，請確認檔案已儲存。':'已提出高解析度 PNG 下載請求，請確認檔案已儲存。'
 },'image/png')
}
$('save').onclick=()=>exportCard(false)
$('share').onclick=()=>exportCard(true)

$('fb').onclick=()=>exportCard(false,'fb')
$('mail').onclick=()=>exportCard(false,'mail')
if(demo){
 const controls=document.createElement('div')
 controls.id='demo'
 controls.innerHTML='展示　<select aria-label="星種">'+['琥珀','青玉','冰藍','紫晶','玫瑰'].map(x=>'<option>'+x+'</option>').join('')+'</select> <select aria-label="階段">'+stages.map(x=>'<option>'+x+'</option>').join('')+'</select>'
 document.querySelector('main').append(controls)
 const [kind,step]=controls.querySelectorAll('select')
 step.selectedIndex=3
 controls.onchange=()=>{
  previewTone=kind.selectedIndex;previewStage=step.selectedIndex
  record=blank();flight=null;$('reveal').hidden=true;refresh()
 }
}
if(demo)$('roster-controls').hidden=true;
else if(new URLSearchParams(location.search).get('edition')==='christmas')try{const special=roster().active.find(e=>e.seasonal);if(special)select(special.seed.id)}catch{}
refresh()
if(seed){
 resize();motion()
 addEventListener('resize',resize)
 if(!demo){
  addEventListener('storage',e=>{if(!e.key||e.key===key||e.key===ROSTER||e.key===seasonalKey||(seed&&e.key===careKey(seed)))refresh()})
  addEventListener('pageshow',()=>refresh())
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  loadCatalog().then(data=>{
   catalog=data
   catalog.collection.subscribe(()=>refresh())
   refresh()
  }).catch(()=>{catalog={collection:{list:()=>[]}};refresh();show('暫時無法讀取珍藏，星種仍會自然生長。')})
  setInterval(()=>{if(!document.hidden)refresh()},60000)
 }
}
