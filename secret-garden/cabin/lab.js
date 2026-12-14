import {TAU,sin,cos,PI,pow,stops,oval,glow,line,jewel,plant,lunar} from './plant.js'
import {read,key} from '../record.js'
import {loadCatalog} from '../catalog.js'
import {evolution} from '../evolution.js'
const $=id=>document.getElementById(id), room=$('room'), c=room.getContext('2d')
const stages=['初生','萌芽','孕蕾','初綻'],actions=[...document.querySelectorAll('.care button')]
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
 const power=effect<0?0:paused?1:sin(PI*progress)
 const [water,feed,sun]=actions.map((_,i)=>effect===i?power:0)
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
 plant(c,time,stage,water,feed,sun,spec)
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
 if(!paused&&!document.querySelector('dialog').open)frame=requestAnimationFrame(paint)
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
 effect=i;start=performance.now();clearTimeout(timer)
 actions.forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
 $('status').textContent=['水滴落下，葉片舒展','星塵滲入根系，葉脈亮起','光束灑落，葉片向光'][i]
 paint()
 if(paused)timer=setTimeout(paint,1000)
})
// Print at 3x from the same botanical renderer. All text stays on this device.
const dialog=document.querySelector('dialog'),card=$('card'),p=card.getContext('2d')
let seed,spec,meaning,catalog,label
const meanings=['循著微光，慢慢長成自己的晨曦。','在安靜的深處，也能長出春天。','像月光下的潮汐，擁有自己的節奏。','把漫長的夜，釀成一朵星光。','願你溫柔地，為自己開一次花。']
function life(growth){
 return growth<.06?0:growth<.18?1:growth<.6?2:3
}
function mature(){
 try{
  const current=read()
  return stage===3 && current?.id===seed.id && life(evolution(current,null).growth)===3
 }catch{return false}
}
function refresh(){
 try{ seed=read() }catch{ seed=null }
 if(!seed){location.replace('/secret-garden/#seed');return}
 let view
 try{view=evolution(seed,catalog)}catch{view=evolution(seed,null)}
 stage=life(view.growth)
 const genes=seed.id.match(/../g).map(x=>parseInt(x,16))
 const tone=genes[0]%5,hue=[37,164,204,266,337][tone]+genes[1]%19-9
 spec={...lunar,colors:view.colors,base:'hsla('+hue+',85%,67%,.9)',tip:'hsla('+(hue+24)+',92%,84%,.8)',
  leaf:lunar.leaf.map(([side,h,a,l,b,d],i)=>[side,h,a+(genes[3]%37-18)/200,l,b*(.76+genes[2]%50/100),d*(.7+genes[6+i]%60/100)])}
 meaning=meanings[tone]
 label=seed.name||'我的星種'
 document.querySelector('h1').textContent=label
 $('phase').textContent=stages[stage]+'　·　'+['琥珀','青玉','冰藍','紫晶','玫瑰'][tone]
 room.setAttribute('aria-label',label+' · '+stages[stage]+'，玻璃培育艙')
 $('meaning').textContent=mature()?meaning:'花語會在星種自然初綻時揭曉。'
 if(dialog.open)updateCard()
 if(W)paint()
}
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
 $('save').disabled=$('share').disabled=!mature()
 $('hint').textContent=mature()?'1800 × 2400 PNG · 留言只在此裝置處理':'星種自然初綻後即可匯出與分享。'
}
$('cabin').addEventListener('load',drawCard)
dialog.oninput=drawCard
$('close').onclick=()=>dialog.close()
dialog.onclose=()=>paint()
function exportCard(share){
 if(!mature())return
 drawCard()
 card.toBlob(async blob=>{
  if(!mature()||!blob)return
  const file=new File([blob],'AML-starseed.png',{type:'image/png'})
  if(share&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file],title:label+' · 初綻祝福'});return}
   catch(e){if(e.name==='AbortError')return}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  $('hint').textContent=share?'瀏覽器無法直接分享，已改用 PNG 下載。':'已準備高解析度 PNG。'
 },'image/png')
}
$('save').onclick=()=>exportCard(false)
$('share').onclick=()=>exportCard(true)

refresh()
if(seed){
 resize();motion()
 addEventListener('resize',resize)
 addEventListener('storage',e=>{if(!e.key||e.key===key)refresh()})
 addEventListener('pageshow',refresh)
 loadCatalog().then(data=>{
  catalog=data
  catalog.collection.subscribe(refresh)
  refresh()
 }).catch(()=>{$('status').textContent='暫時無法讀取珍藏，星種仍會自然生長。'})
 setInterval(()=>{if(!document.hidden)refresh()},60000)
}
