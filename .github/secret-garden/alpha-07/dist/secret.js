(()=>{
document.body.insertAdjacentHTML('beforeend',`
<dialog id="gate" aria-labelledby="trial"><small>曦兒　/　私人頻道</small><h2 id="trial">好吧……看來是瞞不住了。</h2><p>進去前，先回答我一件事。花園航艦的首要任務是什麼？</p><div id="choices"></div><p id="answer" role="status"></p><button class="pill" id="back">我還是回去看文章好了</button></dialog>
<div id="lab" hidden><header><strong>✧　事件視界</strong><small>AML　/　祕密基地　α 07</small><button id="still"></button><button class="pill" id="leave">回星空</button><a href="https://allenmindlab.com/#aml-map">返回 AML</a></header>
<div class="deck"><div class="chart" role="group" aria-label="三座觀測站">
<svg viewBox="0 0 440 400" fill="none" stroke="#ac9bd0" stroke-opacity=".5" aria-hidden="true"><circle cx="220" cy="192" r="166" stroke-dasharray="1 7"/><circle cx="220" cy="192" r="128"/><ellipse cx="220" cy="192" rx="209" ry="65" transform="rotate(-25 220 192)"/><path id="links" d="M106 100L338 105L220 307Z" stroke-dasharray="5 7"/></svg>
<button class="station"><i></i>回聲站</button><button class="station"><i></i>稜鏡站</button><button class="station"><i></i>溫室站</button><button class="station" id="core" aria-label="檢查中央訊號">✧</button></div>
<div id="panel" tabindex="-1"></div></div></div>`)
const main=document.querySelector('main'),gate=$('gate'),rift=$('rift'),lab=$('lab'),panel=$('panel'),stations=[...lab.querySelectorAll('.station')]
let knocks=0,pass=false,busy=false,found=new Set(),from=0
function btn(el,name,fn){let b=document.createElement('button');b.className='pill';b.textContent=name;b.onclick=fn;el.append(b);return b}
rift.onclick=()=>{
 if(pass||known||starGarden.hasPlant()){$('whisper').textContent='';return enter()}
 knocks++
 if(knocks<3){rift.classList.add('hot');$('whisper').textContent=knocks===1?'曦兒：這裡什麼都沒有喔。':'曦兒：你怎麼還在？再敲一下我就要開門了。';return}
 $('whisper').textContent='';$('answer').textContent='';gate.showModal()
}
$('back').onclick=()=>gate.close()
;['征服宇宙','統治地球','Building A Meaningful Life','幫園丁解套所有套牢的股票'].forEach((v,i)=>{
btn($('choices'),v,()=>{
 if(i===2){pass=true;gate.close();enter();return}
 $('answer').textContent=['曦兒：本艦連陽臺都快被鹿角蕨占領了。再猜猜？','曦兒：先讓園丁把自己的行事曆管好吧。再試一次？','','曦兒：這確實是園丁迫切的需求。可惜財務部已經駁回。再猜一次？'][i]
}).className=''
})
function enter(){
 if(busy)return
 busy=true;from=scrollY
 const finish=()=>{busy=false;welcome()}
 if(!live||reduce.matches)return finish()
 const c=document.createElement('canvas');c.id='tunnel';c.width=innerWidth;c.height=innerHeight;document.body.append(c)
 const g=c.getContext('2d'),start=performance.now(),R=Math.hypot(c.width,c.height)*.65
 const skip=btn(document.body,'跳過穿越',stop);skip.style.cssText='position:fixed;z-index:9;bottom:8%;left:50%;transform:translateX(-50%);background:#090a21';skip.focus()
 function esc(e){if(e.key==='Escape')stop()}
 function stop(){if(!c.isConnected)return;c.remove();skip.remove();removeEventListener('keydown',esc);finish()}
 addEventListener('keydown',esc)
 function fly(now){
 if(!c.isConnected)return
 let f=(now-start)/2050;if(f>=1||reduce.matches)return stop()
 g.setTransform(1,0,0,1,c.width/2,c.height/2);g.fillStyle='#05031455';g.fillRect(-c.width/2,-c.height/2,c.width,c.height)
 g.rotate(f*.34)
 for(let i=1;i<520;i++){let a=i*2.4,z=(i*.618+f*f*1.85)%1,r=R*(.045+z**3),l=r*(1+f*.32);g.beginPath();g.moveTo(r*Math.cos(a),r*Math.sin(a));g.lineTo(l*Math.cos(a),l*Math.sin(a));g.strokeStyle='hsla('+(192+i%99)+',90%,80%,'+z*.82+')';g.stroke()}
 g.beginPath();g.arc(0,0,R*(.045+f**11),0,Math.PI*2);g.fillStyle='#050313';g.fill();g.strokeStyle='#daaeff';g.stroke();requestAnimationFrame(fly)}
 requestAnimationFrame(fly)
}
$('still').onclick=()=>{motion.click();$('still').textContent=motion.textContent}
$('leave').onclick=()=>{lab.hidden=true;main.hidden=false;scrollTo(0,from);rift.focus({preventScroll:true})}
let known=false,harvest=false
try{known=localStorage.getItem('aml:leaf')==='open';harvest=localStorage.getItem('aml:fern')==='grown'}catch{}
if(location.hash==='#rift'){
 if(known){$('whisper').textContent='曦兒：認得你了。輕敲紫色光環就能回來。'}
 else {knocks=1;$('whisper').textContent='曦兒：咦？誰在敲門？這裡什麼都沒有喔。'}
 rift.classList.add('hot')
 rift.focus({preventScroll:true})
}
function door(){
 known=true
 try{localStorage.setItem('aml:leaf','open')}catch{}
 btn(panel,harvest?'✧　探望星光鹿角蕨':'✧　葉印正在發光',()=>greenhouse(harvest)).classList.add('primary')
}
function show(i){
 stations.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 panel.innerHTML='<small>曦兒　/　已收到 '+found.size+' 份訊號，共 3 份</small><div id="story"></div><output id="note"></output>'
 let body=$('story'),note=$('note')
 function hit(line){
 found.add(i);stations[i].lastChild.textContent=['回聲站','稜鏡站','溫室站'][i]+' ✓'
 panel.firstChild.textContent='曦兒　/　已收到 '+found.size+' 份訊號，共 3 份'
 note.textContent=line
 if(i===2)door()
 if(found.size===3){$('links').style.stroke='#ffe49a';$('core').textContent='✉';$('core').setAttribute('aria-label','讀取完整訊息')}
 btn(panel,found.size===3?'開啟中央來信':'前往下一站',()=>show([0,1,2].find(j=>!found.has(j))??3)).classList.add('primary')
 }
 if(i===3){
 btn(panel,'找曦兒',welcome)
 if(known)door()
 if(harvest||starGarden.hasPlant())btn(panel,'✧　黑洞花園',openGarden)
 if(found.size<3){
 body.innerHTML='<h1>來自明天的訊號</h1><p>噓，我是曦兒。剛才收到一封署名「明天的你」的信。穿過黑洞時，信散落在三顆星球上。</p><p>園丁正在澆鹿角蕨，這次只能靠你了。選一顆星球，我陪你去。</p>'
 btn(body,'接收訊號',()=>show([0,1,2].find(j=>!found.has(j))))
 }else{
 body.innerHTML='<h2>給昨天的我</h2><p>你把收音機調準了，換個角度看了那顆星，也終於肯把澆水壺放下。</p><p>謝謝你昨晚沒有急著替我決定。你多等的那幾秒，剛好夠我把那句「我想自己試試看」說完。</p><p>明天的你　留</p><hr><p>曦兒：我替你留了一篇回程讀物。下次想幫忙之前，也許可以先聽聽對方的節奏。</p><a target="_blank" rel="noopener" href="https://allenmindlab.com/articles/pbs-emotional-cycle-intervention-timing.html">明明是在幫他冷靜，為什麼結果可能完全不同？ ↗</a><br><br>'
 irrigation.attach(body.querySelector('a'),1)
 btn(body,'重新接收訊號',()=>{found.clear();$('core').textContent='✧';$('core').setAttribute('aria-label','檢查中央訊號');$('links').style.stroke='';stations.slice(0,3).forEach(b=>b.lastChild.textContent=b.textContent.replace(' ✓',''));show(3)})
 }
 }else if(i===0){
 body.innerHTML='<h2>有人在說話</h2><p>把頻率調到花園航艦的版本號。波形越高，聲音越清楚。</p><div id="signal" aria-hidden="true"></div><label for="tune">接收頻率　<span id="hz"></span> MHz</label><input id="tune" type="range" min="20" max="60" value="29" step="1">'
 let tune=$('tune');tune.oninput=()=>{let d=Math.abs(tune.value-40);$('hz').textContent=(tune.value/10).toFixed(1);$('signal').innerHTML=Array.from({length:42},(_,j)=>'<i style="height:'+ (3+Math.abs(Math.sin(j*42))*(54-2.6*d))+'px"></i>').join('');if(d===0){tune.disabled=true;hit('「先聽聽我……」第一段聲音清楚了。')}};tune.oninput()
 btn(body,'微調至 4.0 MHz',()=>{if(!tune.disabled){tune.value=40;tune.oninput()}})
 }else{
 let prism=i===1
 body.innerHTML=prism?'<h2>消失的星星</h2><p>一顆星突然消失了。旁邊的觀測站卻說它還亮著。你會怎麼查？</p>':'<h2>園丁留下的便條</h2><p>「剛澆過了，今天請讓它安靜一下。」鹿角蕨旁邊有把水壺，底下似乎壓著一張紙。</p>'
 let choices=document.createElement('div');body.append(choices)
 ;(prism?['把亮度調到最大','換到隔壁觀測站']:['再澆一點點','拿起水壺，讀紙條']).forEach((name,j)=>btn(choices,name,()=>{if(!j){note.textContent=prism?'亮度調高後，看見一片巨大的葉子擋在鏡頭前。':'曦兒偷偷關上了水龍頭。你看，壺底好像有字。';return}choices.remove();hit(prism?'「換個位置，你就看見我了。」原來是溫室的葉子擋住了望遠鏡。':'「等一等，讓我自己試試。」背面還有一枚小小的葉印。')}))
 }
 panel.focus({preventScroll:true});if(innerWidth<=760)panel.scrollIntoView({block:'start'})
}
stations.forEach((b,i)=>b.onclick=()=>show(i))
const vault=document.querySelector('.deck')
let mirrors=[1,0,0,1], sound=false, audioCtx
const positions=[[2,4],[2,1],[5,1],[5,3]]
function trace(m){
 let a=0,b=4,dx=1,dy=0,path=[[0,4]],order=[]
 for(let k=0;k<64;k++){
 a+=dx;b+=dy
 if(a<0||a>6||b<0||b>5||a===3&&b===3){path.push([a,b]);break}
 let id=positions.findIndex(([u,v])=>a===u&&b===v)
 if(id>=0){path.push([a,b]);order.push(id);let sign=m[id]?1:-1;[dx,dy]=[dy*sign,dx*sign]}
 }
 return {path,order,win:a===3&&b===3}
}
function chime(i){
 if(!sound||!audioCtx)return
 let ctx=audioCtx,t0=ctx.currentTime,o=ctx.createOscillator(),gain=ctx.createGain()
 o.frequency.value=[293.66,369.99,440,554.37,587.33][i]
 gain.gain.setValueAtTime(.001,t0);gain.gain.exponentialRampToValueAtTime(.065,t0+.02);gain.gain.exponentialRampToValueAtTime(.0001,t0+1.5)
 o.connect(gain);gain.connect(ctx.destination);o.start();o.stop(t0+1.6)
}
function greenhouse(visit=false){
 vault.hidden=true
 const room=document.createElement('div');room.id='greenhouse';lab.append(room)
 room.innerHTML=`<div id="lens">
 <svg viewBox="-50 -50 700 600" aria-hidden="true">
 <defs><pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse"><circle r="3" fill="#b7ebd6"/></pattern>
 <radialGradient id="orb"><stop stop-color="#fff"/><stop offset=".27" stop-color="#ffdf87"/><stop offset="1" stop-color="#ffb326" stop-opacity="0"/></radialGradient></defs>
 <rect x="-50" y="-50" width="700" height="600" fill="url(#grid)" opacity=".45"/>
 <g fill="none" stroke="#88daba" opacity=".32"><circle cx="300" cy="250" r="210"/><circle cx="300" cy="250" r="235" stroke-dasharray="4 16"/><path d="M300 0V500M50 250H550"/></g>
 <circle cx="0" cy="400" r="54" fill="url(#orb)"/><polyline id="ray" fill="none" stroke="#ffedab" stroke-width="5" stroke-linejoin="round"/>
 <g transform="translate(300 300)"><circle r="36" fill="#07372f" stroke="#91edbe"/><path d="M0 19Q-9 -19 22 -20Q23 5 0 7Q-24 5 -21 -13Q-5 -11 0 5" fill="#bff2b8"/></g></svg></div>
 <div id="log"><small>隱藏艙 02　／　曦兒的溫室</small><h1 tabindex="-1" id="bud">借一束星光</h1>
 <p>園丁不讓我再澆水了。所以……我把隔壁恆星的光借來了一點。你能轉動四面鏡子，把光送到中央的嫩芽嗎？</p>
 <output id="beam"></output><div id="help"></div><div id="actions"></div></div>`
 const controls=$('actions'),lens=$('lens')
 let finished=false
 const keys=positions.map(([u,v],i)=>{
 let key=btn(lens,String(i+1),()=>{mirrors[i]^=1;chime(i);draw()})
 key.className='glass';key.dataset.id=i+1;key.style.left=(u+.5)/7*100+'%';key.style.top=(v+.5)/6*100+'%';return key})
 const hint=btn(controls,'請曦兒提示',()=>{
 let i=trace(mirrors).order.at(-1)
 $('help').textContent='沿著光線走。現在轉動第 '+(i+1)+' 面鏡子，讓光線往'+['上','右','下','左'][i]+'走。'})
 const bell=btn(controls,'',async()=>{
 try{audioCtx??=new AudioContext();await audioCtx.resume();sound=!sound;updateBell();chime(1)}
 catch{$('help').textContent='這部裝置目前無法播放音效，仍可繼續解謎。'}})
 function updateBell(){bell.textContent=sound?'關閉琴音':'開啟琴音'}
 updateBell()
 function exitRoom(){room.remove();vault.hidden=false;$('leave').onclick=leave;show(3)}
 const leave=$('leave').onclick
 $('leave').onclick=()=>{exitRoom();leave()}
 btn(controls,'回觀測站',exitRoom)
 function draw(){
 let {path,order,win}=trace(mirrors)
 $('help').textContent=''
 keys.forEach((key,i)=>{key.dataset.tilt=mirrors[i];key.setAttribute('aria-label','鏡片 '+(i+1)+(mirrors[i]?'，左上至右下':'，左下至右上')+'，按下轉向');key.disabled=win})
 $('ray').setAttribute('points',path.map(([u,v])=>[u*100,v*100].join(',')).join(' '))
 $('beam').textContent='光源 → '+order.map(i=>'鏡 '+(i+1)).join(' → ')+(win?' → 嫩芽！':' → 艙外')
 if(win&&!finished){
 finished=true;chime(4);hint.remove();lens.classList.add('lit')
 let open=btn(controls,'讀取新葉上的字',bloom);open.classList.add('primary');open.focus({preventScroll:true})
 }}
 function bloom(){
 harvest=true;try{localStorage.setItem('aml:fern','grown')}catch{}
 let seed=day()%7
 let branches=''
 function grow(x,y,theta,len,depth){
 let u=x+len*Math.sin(theta),v=y-len*Math.cos(theta)
 branches+='<path d="M'+x+' '+y+' Q'+(x+Math.sin(theta)*len*.25)+' '+(y-len*.55)+' '+u+' '+v+'" stroke="hsl('+(135+seed*6-depth*4)+' 63% '+(83-depth*8)+'%)" stroke-width="'+(depth*3+1)+'"/>'
 if(depth){for(let sign of [-1,1])grow(u,v,theta+sign*(.26+seed*.022),len*.69,depth-1)}
 else branches+='<circle cx="'+u+'" cy="'+v+'" r="2" fill="#ffe8a7"/>'
 }
 for(let i=-2;i<=2;i++)grow(300,420,i*.58,112-Math.abs(i)*14,4)
 lens.innerHTML='<svg viewBox="0 0 600 530" aria-label="以星光長成的鹿角蕨" role="img"><circle cx="300" cy="266" r="228" fill="none" stroke="#6aaf98" stroke-dasharray="2 10"/><circle cx="300" cy="406" r="50" fill="#40705c" stroke="#e3c687"/><g fill="none" stroke-linecap="round">'+branches+'</g></svg>'
 $('bud').textContent='星光鹿角蕨'
 $('log').querySelector('p').textContent='我一直以為，自己該替每株植物找一顆太陽。今天才發現，挪一挪鏡子，光就進來了。—— 曦兒'
 $('beam').textContent=['今天，有哪件事，你願意先等一等？','誰曾經替你挪過一面鏡子？','如果今天只能少做一件事，你會選什麼？','哪一個微小的改變，曾讓你的生活容易許多？','有多久沒把陽光留給自己了？','你最近一次改變想法，是聽見了什麼？','你願意替明天的自己留一點什麼？'][seed]
 if(visit){hint.remove()}else controls.lastElementChild.remove()
 btn(controls,'✧　跟著孢子走',()=>{exitRoom();openGarden()}).classList.add('primary')
 btn(controls,'再借一束光',()=>{mirrors=[1,1,1,1];room.remove();$('leave').onclick=leave;greenhouse()})
 $('bud').focus({preventScroll:true})
 }
 $('bud').focus({preventScroll:true});if(visit)bloom();else draw();scrollTo(0,0)
}


function openGarden(){
 main.hidden=true;lab.hidden=false;vault.hidden=true
 $('still').textContent=motion.textContent
 const old=$('leave').onclick
 const close=starGarden.mount(lab,()=>{close();$('leave').onclick=old;vault.hidden=false;show(3)})
 $('leave').onclick=()=>{close();vault.hidden=false;$('leave').onclick=old;old()}
}
function welcome(){
 const planted=starGarden.hasPlant()
 const returning=planted||known
 const scene=document.createElement('div')
 scene.id='arrival'
 scene.innerHTML=`<img width="1536" height="1024" src="xier.webp" alt="身穿墨綠金邊制服的曦兒托著發光的鹿角蕨，身後是溫室與黑洞。">
 <div class="words"><small>曦兒　／　黑洞花園守護者</small>
 <h1 tabindex="-1" id="hello">${returning?'噓……你回來啦。':'噓……小聲一點。'}</h1>
 <p>${planted?'我把靠窗的位子留給了你的星種。<br>要不要一起看看，它今天有什麼變化？':returning?'你上次找到的那枚葉印，今天又亮了。<br>我有預感，溫室裡還藏著什麼。':'這座花園，連園丁都還沒完全探索過呢。<br>既然你找到這裡了，就陪我一起守住這個祕密，好嗎？'}</p>
 <div id="routes"></div></div>`
 main.hidden=true;lab.hidden=false;vault.hidden=true
 $('still').textContent=motion.textContent
 lab.append(scene)
 const prev=$('leave').onclick
 function exit(){scene.remove();vault.hidden=false;$('leave').onclick=prev}
 $('leave').onclick=()=>{exit();prev()}
 if(planted||harvest)btn($('routes'),planted?'探望我的星種':'去黑洞花園',()=>{exit();openGarden()}).classList.add('primary')
 const go=btn($('routes'),returning?'回觀測站':'好，我會保密',()=>{exit();show(3)})
 if(!planted&&!harvest)btn($('routes'),'種下第一顆星',()=>{exit();openGarden()})
 if(!planted&&!harvest)go.classList.add('primary')
 if(known&&!harvest)btn($('routes'),'跟著葉印去溫室',()=>{exit();greenhouse(false)})
 $('hello').focus({preventScroll:true});scrollTo(0,0)
}
if(location.hash==='#xier')welcome()
window.openPlot=openGarden
if(location.hash==='#wardrobe')history.replaceState(null,'','#dawn')
if(location.hash==='#dawn')openGarden()
})()
