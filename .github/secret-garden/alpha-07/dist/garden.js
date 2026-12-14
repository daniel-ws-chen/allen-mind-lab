const starGarden=(()=>{
const key='aml:dawn:v1'
const species=[
 ['好奇','#8eeaff','我想再多問一句。','你最近一次說「原來還能這樣想」，是因為誰？',8],
 ['留白','#b2f4c4','我想慢一點，等一等。','哪件事，少做一步反而給了別人嘗試的機會？',1],
 ['勇氣','#ffc580','我想試試一直沒做的事。','把明天的第一步縮小到五分鐘，你會先做什麼？',7]]
const stage=(seed,d)=>Math.max(0,Math.min(2,d-seed.date))

const plotKey='aml:garden:2'
function safeName(t){return typeof t==='string'?Array.from(t.trim()).slice(0,16).join(''):''}
function valid(p){return p&&Number.isInteger(p.kind)&&p.kind>=0&&p.kind<3&&Number.isSafeInteger(p.date)&&p.date>=0&&p.date<=day()+1}
function clean(p){return valid(p)?{kind:p.kind,date:p.date,nick:safeName(p.nick)}:null}
let pots=[null,null,null],selected=0,local=true
try{
 const v=JSON.parse(localStorage.getItem(plotKey))
 if(Array.isArray(v?.pots)&&v.pots.length===3){pots=v.pots.map(clean);selected=[0,1,2].includes(v.selected)?v.selected:0}
 else pots[0]=clean(JSON.parse(localStorage.getItem(key)))
}catch{local=false}
let plant=pots[selected]
function save(){
 pots[selected]=plant
 try{localStorage.setItem(plotKey,JSON.stringify({pots,selected}));local=true;localStorage.removeItem(key)}catch{local=false}
}
function draw(k,n){
 const color=species[k][1]
 let stars='',rings='',flower=''
 for(let i=1;i<=96;i++){
 let a=i*2.4,r=35+Math.sqrt(i)*19
 stars+='<circle cx="'+(300+Math.sin(a)*r)+'" cy="'+(251+Math.cos(a)*r)+'" r="'+(.6+i%4*.43)+'" opacity="'+(.26+i%7*.1)+'" fill="'+color+'"/>'
 }
 for(let i=0;i<13;i++)rings+='<ellipse cx="300" cy="424" rx="'+(80+i*13)+'" ry="'+(16+i*3.1)+'" stroke="'+color+'" stroke-opacity="'+(.46-i*.029)+'" fill="none"/>'
 if(n>=1){
 flower='<path d="M300 415 C240 334 339 277 300 192" fill="none" stroke="url(#branch)" stroke-width="5"/>'
 for(let i=0;i<6;i++){
 let x=[283,282,292,305,311,309][i],y=376-i*27,d=i%2?1:-1
 flower+='<g transform="translate('+x+' '+y+') scale('+d*(1-i*.08)+' '+(1-i*.055)+')"><path d="M0 0 Q-12 -65 -117 -81 Q-103 -8 0 0" fill="url(#blade)" stroke="'+color+'"/><path d="M0 0 Q-68 -55 -117 -81 M-48 -36l-11 -25 M-62 -45l-28 -3" fill="none" stroke="#c4ffe5" opacity=".68"/></g>'
 }
 }
 if(n===2){
 let count=[8,6,12][k]
 for(let j=0;j<2;j++)for(let i=0;i<count;i++){
 let angle=360*(i+j*.5)/count,scale=j?.61:1
 flower+='<g transform="translate(300 183) rotate('+angle+') scale('+scale+')"><path d="'+['M0 0 Q-42 -42 0 -110 Q42 -42 0 0','M0 0 C-74 -48 -32 -115 0 -93 C32 -115 74 -48 0 0','M0 0 Q-27 -30 0 -118 Q27 -30 0 0'][k]+'" fill="url(#petal)" stroke="'+color+'" stroke-width="1.5"/><path d="M0 -8L0 -87" stroke="white" opacity=".45"/></g>'
 }
 flower+='<circle cx="300" cy="183" r="55" fill="url(#glow)"/><circle cx="300" cy="183" r="12" fill="#fff6d9"/>'
 }
 const orb=(x,y,c)=>'<g transform="translate('+x+' '+y+')"><circle r="62" fill="url(#glow)"/><path d="M0 -34Q-40 6 0 22Q40 6 0 -34" fill="'+c+'" stroke="#fff" stroke-width="2"/><path d="M0 -16V13" stroke="#fff" stroke-width="3"/></g>'
 if(n<0)flower+=species.map((s,i)=>orb(175+125*i,272-(i===1?77:0),s[1])).join('')
 else if(n<2)flower+=orb(300,n?190:393,color)
 return `<svg viewBox="0 0 600 524" aria-hidden="true">
 <defs><radialGradient id="glow"><stop stop-color="#fffada"/><stop offset=".32" stop-color="${color}" stop-opacity=".5"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
 <linearGradient id="blade" x2="1" y2="1"><stop stop-color="#8ff4cc" stop-opacity=".75"/><stop offset="1" stop-color="#135348" stop-opacity=".45"/></linearGradient>
 <linearGradient id="petal" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".15"/><stop offset=".65" stop-color="${color}" stop-opacity=".8"/><stop offset="1" stop-color="#fff4cd"/></linearGradient>
 <linearGradient id="branch"><stop stop-color="#45ab99"/><stop offset="1" stop-color="#ddffe4"/></linearGradient>
 <radialGradient id="dome" cx=".45" cy=".56" r=".61"><stop stop-color="#13283d" stop-opacity=".36"/><stop offset=".8" stop-color="#123752" stop-opacity=".54"/><stop offset=".97" stop-color="${color}" stop-opacity=".31"/><stop offset="1" stop-color="#fff" stop-opacity=".7"/></radialGradient></defs>
 <ellipse cx="300" cy="430" rx="239" ry="59" fill="#030918" stroke="#9aa6c6"/>
 <path d="M83 424V246a217 217 0 0 1 434 0V424Q300 505 83 424Z" fill="url(#dome)" stroke="${color}" opacity=".89"/>
 <path d="M102 290V249A198 198 0 0 1 231 64" stroke="white" stroke-width="6" opacity=".26" stroke-linecap="round" fill="none"/>
 ${stars}${rings}${n<0?'':irrigation.lights()}<ellipse cx="300" cy="415" rx="158" ry="33" fill="url(#glow)" opacity=".65"/>${flower}
 </svg>`
}
function mount(lab,back){
 const room=document.createElement('div');room.id='dawn';lab.append(room)
 let peek=false,erase=false,stamp=day()
 function render(){
 const age=plant?stage(plant,stamp):-1,k=plant?.kind??0,[name,tone,,prompt,b]=species[k],n=peek?2:age
 const pane=plant?['星種','新葉','花期'][n]:'漂浮的孢子'
 room.innerHTML=`<figure id="terrarium">${draw(k,n)}<figcaption>${peek?'時光鏡　·　預覽花期':plant?name+'　／　'+pane:pane}</figcaption></figure>
 <div id="folio"><small>我的小花園　／　黑洞裡的晨光</small><div id="plots" role="group" aria-label="選擇種植位"></div>
 <h1 id="sprout" tabindex="-1">${plant?peek?'兩天後的模樣':['星種睡著了','第一片葉子','花開的這一天'][n]:'今天，想種下什麼？'}</h1>
 <div id="naming"></div><div id="tale"></div><div id="buttons"></div>
 <p class="note">${local?'種植和閱讀紀錄保存在此瀏覽器。依臺灣日期成長，離開多久都不會枯萎。':'此瀏覽器無法保存星種，重新整理後進度會消失。'}</p>
 <footer id="out"></footer></div>`
 const add=(id,label,fn,cls='pill')=>{let el=document.createElement('button');el.className=cls;el.textContent=label;el.onclick=fn;$(id).append(el);return el}
 const tale=$('tale')
 pots.forEach((p,i)=>{
 const pot=add('plots','',()=>{selected=i;plant=pots[i];peek=erase=false;save();render()},'pot')
 pot.setAttribute('aria-pressed',selected===i)
 pot.style.setProperty('--petal',p?species[p.kind][1]:'#adc4cb')
 const icon=document.createElement('i'),label=document.createElement('b'),caption=document.createElement('span')
 icon.textContent=p?['✧','⚘','✿'][stage(p,stamp)]:'＋'
 label.textContent=p?p.nick||species[p.kind][0]:'空花盆'
 caption.textContent=p?['星種','新葉','花期'][stage(p,stamp)]:'點我種植'
 pot.append(icon,label,caption)
 })
 if(!erase){
 $('naming').innerHTML='<form><label for="nickname">星種名字</label><input id="nickname" maxlength="16" autocomplete="off" placeholder="例如，晨曦"><button type="submit">儲存名字</button></form><div role="status" id="tip"></div>'
 const field=$('nickname'),form=field.form
 field.value=plant?.nick||''
 if(!plant){form.lastElementChild.hidden=true;$('tip').textContent='可先取名，再選下方星種。留白會使用品種名。'}
 else{
 const since=new Date(plant.date*86400000).toISOString().slice(0,10)
 $('tip').textContent=since+' 種下 · 第 '+Math.max(1,stamp-plant.date+1)+' 天 · 全園共享 '+irrigation.count()+' 顆閱讀星'
 if(plant.nick)$('terrarium').querySelector('figcaption').prepend(plant.nick+'　·　')
 }
 form.onsubmit=e=>{e.preventDefault();if(plant){plant.nick=safeName(field.value);save();render();$('tip').textContent=local?'已儲存 · '+(plant.nick||name):'暫存於本頁'}}
 }
 if(!plant){
 tale.innerHTML='<p>園丁，昨天那株鹿角蕨把孢子撒進了黑洞。我追了一整夜，在這裡撿到三顆。你先挑一顆，另外兩顆我替你收好。</p>'
 species.forEach(([s,c,desc],i)=>{
 let el=add('buttons',s,()=>{plant={kind:i,date:day(),nick:safeName($('nickname').value)};stamp=plant.date;save();render()},'seed')
 el.innerHTML='<i aria-hidden="true"></i><b>'+s+'</b><span>'+desc+'</span>';el.style.setProperty('--seed',c)
 })
 }else if(erase){
 tale.textContent='要把「'+(plant.nick||name)+'」送回星海嗎？只清除此盆的名字、日期與品種，其他花盆與閱讀星會保留。'
 add('buttons','讓它留下',()=>{erase=false;render()},'pill primary')
 add('buttons','確認清除並重種',()=>{plant=null;save();erase=peek=false;render()})
 }else{
 const note=peek?'這是時光鏡裡的倒影。真正的它還在慢慢長，等花開了，我有一封信要給你。':[
 '剛才我把耳朵貼在玻璃上，聽到很輕的一聲。也許是它答應了。明天回來，我們一起找第一片葉子。',
 '我差點把那一點綠光當成儀表板的反光。你看，它真的長出來了。明天回來，看看花心裡藏著什麼。',
 ['園丁，還記得我們追著那顆孢子跑的夜晚嗎？如果那天你說「算了」，這座花園就少了一扇窗。謝謝你肯多問一句。','園丁，今天我把澆水的鬧鐘關掉，搬了把椅子坐在它旁邊。原來，陪一株植物長大，有時只需要一把椅子。','園丁，發芽那天，它先朝錯的方向長了一小段。後來它拐了個彎。現在那個小彎，剛好托住整朵花。'][k]
 ][age]
 tale.innerHTML='<p>'+note+'</p><blockquote>'+prompt+'</blockquote>'
 if(age<2)add('buttons',peek?'收起時光鏡':'透過時光鏡看花',()=>{peek=!peek;render()},'pill primary')
 if(!peek){
 let link=document.createElement('a');link.className='reading';link.href='https://allenmindlab.com/articles/'+books[b][2]+'.html';link.target='_blank';link.rel='noopener';link.textContent='曦兒選讀｜'+books[b][1]+' ↗';tale.append(link);irrigation.attach(link,b,render)
 }
 add('out','重新種植',()=>{erase=true;render()},'')
 }
 if(!erase){add('out','閱讀足跡 · '+irrigation.count()+'/12',()=>irrigation.journal(render),'');add('out','備份花園',backup,'');add('out','匯入花園',restore,'')}
 add('out','回觀測站',back,'')
 $('sprout').focus({preventScroll:true});scrollTo(0,0)
 }
 function backup(){
 const json=JSON.stringify({version:'AML-garden-1',pots,reads:irrigation.list()})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
 a.download='AML-garden-'+new Date(day()*86400000).toISOString().slice(0,10)+'.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 function restore(){
 const input=document.createElement('input');input.type='file';input.accept='.json'
 input.onchange=async()=>{
 const file=input.files[0];if(!file)return
 try{
 if(file.size>32000)throw Error()
 const data=JSON.parse(await file.text())
 if(data.version!=='AML-garden-1'||!Array.isArray(data.pots)||data.pots.length!==3||!data.pots.every(p=>p===null||valid(p))||!Array.isArray(data.reads)||!data.reads.every(i=>Number.isInteger(i)&&i>=0&&i<books.length))throw Error()
 if(!confirm('匯入後將以備份的 '+data.pots.filter(Boolean).length+' 株星種取代目前三盆，閱讀足跡會合併。確定繼續？'))return
 irrigation.merge(data.reads);pots=data.pots.map(clean);selected=Math.max(0,pots.findIndex(Boolean));plant=pots[selected];save();peek=erase=false;render()
 }catch{alert('無法匯入，請確認檔案為花園備份，且瀏覽器允許本機儲存。')}
 };input.click()
 }

 render()
 let timer=setInterval(()=>{if(stamp!==day()&&document.activeElement?.id!=='nickname'){stamp=day();peek=false;render()}},15000)
 return ()=>{clearInterval(timer);room.remove()}
}
return {mount,hasPlant:()=>pots.some(Boolean)}
})();
