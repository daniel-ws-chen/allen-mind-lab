import {describe} from './species.js'
import {phases as stages,phase,day,blank,touch,remember,elapsed,historyFor,careKey} from '../care.js'
import {TAU,sin,cos,PI,pow,stops,oval,glow,line,jewel,plant,lunar} from './plant.js'
import {read,key} from '../record.js'
import {loadCatalog} from '../catalog.js'
import {evolution} from '../evolution.js'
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
  if(u===1){flight=null;$('letter').disabled=false;bless()}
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
 refresh(i)
 effect=i;start=performance.now();clearTimeout(timer)
 actions.forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
 $('status').textContent=['水滴落下，葉片舒展','星塵滲入根系，葉脈亮起','光束灑落，葉片向光'][i]
 paint()
 if(paused)timer=setTimeout(paint,1000)
})
// Print at 3x from the same botanical renderer. All text stays on this device.
const dialog=$('post'),card=$('card'),p=card.getContext('2d')
const demo=location.hash==='#demo' && (['localhost','127.0.0.1'].includes(location.hostname)||location.hostname.endsWith('.allen-mind-lab.pages.dev'))
let seed,spec,meaning,catalog,label,record=blank(),flight=null,notice,absorb=-1e6
let previewTone=0,previewStage=3
function mature(){
 if(demo)return stage===3
 try{return stage===3 && read()?.id===seed.id && record.bloom}catch{return false}
}
function show(text){
 clearTimeout(notice)
 $('reveal').hidden=false
 $('reveal').textContent=text
 notice=setTimeout(()=>$('reveal').hidden=true,7200)
}
function refresh(action){
 const previous=seed?.id
 const now=Date.now()
 let safe=true
 try{
  seed=demo?{id:'0'+previewTone+'1234567890abcdef1234567890abcd',name:'展示星種',bornAt:now-[0,2,9,60][previewStage]*day}:read()
 }catch{seed=null}
 if(!seed){location.replace('/secret-garden/#seed');return}
 if(previous && previous!==seed.id){flight=null;$('reveal').hidden=true;if(dialog.open)dialog.close()}
 if(!demo)try{record=historyFor(seed)}catch{safe=false;if(previous!==seed.id)record=blank()}
 const old=JSON.stringify(record)
 const lastPhase=record.phase,lastRoots=record.roots
 let items=[],source=catalog
 try{items=source?.collection.list()||[]}catch{source=null}
 if(Number.isInteger(action))touch(record,seed,action,now)
 const age=elapsed(seed,record,items,now)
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
 const tone=genes[0]%5,hue=[37,164,204,266,337][tone]+genes[1]%19-9
 const traits=describe(tone,genes,view.colors,record)
 spec={...lunar,...traits,extra,detail:Math.floor(detail*100)/100,open:1,veins:7+stage*2+extra,colors:view.colors,base:'hsla('+hue+',85%,67%,.9)',tip:'hsla('+(hue+24)+',92%,84%,.8)',
  leaf:lunar.leaf.map(([side,h,a,l,b,d],i)=>[side,h,a+(genes[3]%37-18)/200,l,b*(.76+genes[2]%50/100),d*(.7+genes[6+i]%60/100)])}
 meaning=traits.meaning
 label=seed.name||'我的星種'
 if(stage===3&&!record.bloom&&(demo||catalog||!safe)){
  record.bloom=true
  remember(record,'第一次在培育艙看見初綻。',now)
  flight=paused?null:performance.now()
  if(paused)bless()
 }
 $('letter').disabled=stage===3&&(!record.bloom||flight!==null)
 if(!demo&&safe&&old!==JSON.stringify(record))try{localStorage.setItem(careKey(seed),JSON.stringify(record))}catch{safe=false}
 document.querySelector('h1').textContent=label
 $('phase').textContent=stages[stage]+'　·　'+traits.tone
 room.setAttribute('aria-label',label+' · '+stages[stage]+'，玻璃培育艙')
 $('current').textContent=(safe?'':'無法保存培育手記，原紀錄未覆寫。')+label+' · '+traits.tone+' · '+stages[stage]+'。'+
 ['種核旁有兩片小葉，接下來會長出嫩莖。','新葉正沿著嫩莖伸展，接下來會孕育花苞。','枝頭已有花苞，初綻時會揭曉花語。',meaning][stage]+
 (view.colors.length?' 葉脈映著'+view.colors.map(x=>x.label).join('、')+'的光。':'')
 $('events').replaceChildren(...record.events.map(e=>{const li=document.createElement('li');li.textContent=new Date(e.now).toLocaleString('zh-TW')+'　'+e.text;return li}))
 // Read-only journey preview: no changes to seed or care storage.
 let journey=$('life-journey')
 if(!journey){
  journey=document.createElement('section')
  journey.id='life-journey'
  journey.setAttribute('aria-labelledby','journey-title')
  journey.style.cssText='border-top:1px solid #c8a56555;margin-top:20px;padding-top:14px'
  journey.innerHTML='<h3 id="journey-title">✧ 生命航程</h3><p id="seed-birthday"></p><p id="journey-stage" style="color:#bcece4"></p><p id="journey-card"></p><p>◇ 轉緣之禮｜規劃中：初綻後滿 7 天，可重新結緣。</p><p>◇ 續緣之禮｜規劃中：初綻後滿 14 天，可迎接第二株星種。</p><p>曦兒：不必急著抵達下一站，每一段生命時光，都值得好好珍惜。</p>'
  $('events').after(journey)
 }
 $('seed-birthday').textContent='星種誕生日：'+new Date(seed.bornAt).toLocaleDateString('zh-TW')
 $('journey-stage').textContent=stages.map((name,i)=>i===stage?'【'+name+' · 目前】':i<stage?'✓ '+name:name).join(' → ')
 $('journey-card').textContent=stage===3&&record.bloom?'✦ 寄一縷星光｜已初綻，可於培育艙開啟祝福小卡。':'◇ 寄一縷星光｜首次綻放後，解鎖花語及祝福小卡。'

 $('meaning').textContent=mature()?meaning:'花語會在星種自然初綻時揭曉。'
 if(dialog.open)updateCard()
 if(W)paint()
}
function bless(){show('曦兒 ✦ 願你的每一次綻放，都有人溫柔看見。\n'+meaning)}
$('journal').onclick=()=>$('notes').showModal()
$('notes').onclose=()=>paint()
function write(s,y,size,color='#fff1cf'){
 p.font=size+'px "Noto Serif CJK TC", "Songti TC", "PMingLiU", serif';p.fillStyle=color;p.fillText(s,300,y,515)
}
function drawCard(){
 p.setTransform(3,0,0,3,0,0);p.textAlign='center'
 p.fillStyle='#041626';p.fillRect(0,0,600,800)
 if($('cabin').naturalWidth)p.drawImage($('cabin'),-118,0,836,558)
 p.fillStyle=stops(p.createLinearGradient(0,390,0,514),['#04162600','#041626']);p.fillRect(0,390,600,410)
 p.save();p.translate(300,310);p.scale(.76,.76);plant(p,1.6,stage,0,0,0,spec);p.restore()
 p.strokeStyle='#dbc18c';p.lineWidth=.9;p.strokeRect(16,16,568,768);p.strokeRect(21,21,558,758)
 for(const x of [48,552]) {
  line(p,[[x,51],[x+2,64],[x+10,66],[x+2,68],[x,81],[x-2,68],[x-10,66],[x-2,64],[x,51]],'#f9dca2')
 }
 p.font='30px serif';p.fillStyle='#fff1cf';p.fillText(label,76,443);write(stages[stage],102,12)
 write(mature()?meaning:'靜待初綻',477,23)
 write('願每一次安靜的等待，都有光溫柔地回應你。',515,17,'#bce7df')
 const to=$('to').value.trim(),from=$('from').value.trim()
 if(to)write('致　'+to,563,18)
 const text=Array.from($('note').value.replace(/\s+/g,' ').trim())
 if(!text.length){
  write('一人一星種，一花一世界，一語一機緣。',633,19)
  line(p,[[253,663],[347,663]],'#dca962')
 }
 for(let i=0;i<text.length;i+=20)write(text.slice(i,i+20).join(''),601+1.62*i,20,'#fbfaf1')
 if(from)write('—　'+from,706,17)
 write('ALLEN MIND LAB　·　allenmindlab.com',756,14,'#f9dca2')
}
$('letter').onclick=()=>{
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
 refresh()
 if(!mature())return
 const exporting=seed.id
 const target=via==='fb'?window.open('about:blank','_blank'):null
 if(target)target.opener=null
 drawCard()
 card.toBlob(async blob=>{
  if(!mature()||!blob||seed.id!==exporting){target?.close();return}
  const file=new File([blob],'AML-starseed.png',{type:'image/png'})
  if(share&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file],title:label+' · 初綻祝福'});return}
   catch(e){if(e.name==='AbortError')return}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click()
  if(target)target.location.href='https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fallenmindlab.com%2Fsecret-garden%2F'
  if(via==='mail')location.href='mailto:?subject='+encodeURIComponent('寄一縷星光 · AML')+'&body=https%3A%2F%2Fallenmindlab.com%2Fsecret-garden%2F'
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  $('hint').textContent=via?'已下載小卡，請手動附加 PNG。':share?'瀏覽器無法直接分享，已改用 PNG 下載。':'已準備高解析度 PNG。'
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
refresh()
if(seed){
 resize();motion()
 addEventListener('resize',resize)
 if(!demo){
  addEventListener('storage',e=>{if(!e.key||e.key===key||e.key===careKey(seed))refresh()})
  addEventListener('pageshow',()=>refresh())
  loadCatalog().then(data=>{
   catalog=data
   catalog.collection.subscribe(()=>refresh())
   refresh()
  }).catch(()=>{catalog={collection:{list:()=>[]}};refresh();show('暫時無法讀取珍藏，星種仍會自然生長。')})
  setInterval(()=>{if(!document.hidden)refresh()},60000)
 }
}
