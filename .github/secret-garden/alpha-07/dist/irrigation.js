const irrigation=(()=>{
 const key='aml:library:1'
 const done=new Set(),opened=new Set()
 let saved=true
 try{let a=JSON.parse(localStorage.getItem(key)||'[]');books.forEach((_,i)=>{if(a.includes(i))done.add(i)})}catch{saved=false}
 function add(i){if(!opened.has(i)||done.has(i))return;done.add(i);try{localStorage.setItem(key,JSON.stringify([...done]))}catch{saved=false}}
 const colors=['#95eab5','#95eab5','#95eab5','#95eab5','#dcacf9','#dcacf9','#ffd55e','#ffd55e','#6fe3ff','#6fe3ff','#dcacf9','#dcacf9']
 const labels=['翠綠','翠綠','翠綠','翠綠','紫','紫','金','金','藍','藍','紫','紫']
 function lights(){return books.map((_,i)=>{
 if(!done.has(i))return ''
 const a=(i-5.5)*.398
 return '<g transform="translate('+(300+191*Math.sin(a))+' '+(246-191*Math.cos(a))+')"><circle r="25" fill="url(#glow)"/><path d="M0 -20Q2 -2 14 0Q2 2 0 20Q-2 2 -14 0Q-2 -2 0 -20" fill="'+colors[i]+'" stroke="white"/></g>'
 }).join('')}
 function syncButtons(){
 document.querySelectorAll('.water').forEach(b=>{
 const i=Number(b.dataset.book)
 b.disabled=done.has(i)||!opened.has(i)
 b.textContent=done.has(i)?'✓ 已灌溉 · '+labels[i]+'星':opened.has(i)?'我讀完了，灌溉星種':'開啟原文後可灌溉'
 })
 }
 function attach(a,i,after){
 if(!a)return
 const wrap=document.createElement('div'),b=document.createElement('button'),notice=document.createElement('span')
 wrap.className='watering';b.className='pill water';b.dataset.book=i;notice.setAttribute('role','status')
 wrap.append(b,notice);a.after(wrap)
 a.addEventListener('click',()=>{opened.add(i);syncButtons()})
 b.onclick=()=>{
 if(done.has(i)||!opened.has(i))return
 add(i);syncButtons()
 notice.textContent=saved?'✧ 點亮一顆'+labels[i]+'星，累積 '+done.size+' / 12':'本次進度只保留在此頁。'
 if(after)after()
 }
 syncButtons()
 }
 const log=document.createElement('dialog');log.id='trail';log.setAttribute('aria-labelledby','trailTitle');document.body.append(log)
 function journal(after){
 log.onclose=()=>{if(after)after()}
 let filter=false
 function paint(){
 log.innerHTML='<button class="shutTrail" aria-label="關閉閱讀足跡">×</button><small>黑洞花園　／　閱讀足跡</small><h2 id="trailTitle">點亮了 '+done.size+' 顆星，共 12 顆</h2><div id="orbitStars"></div><p>從下方開啟文章，讀完回來按「我讀完了」。一篇點亮一顆星，尚未種植也能先累積。進度保存在這個瀏覽器。</p><button class="pill" id="filterTrail"></button><div id="shelfTrail"></div><button id="clearLog">清除閱讀足跡</button> <button id="toSeed" class="pill primary">去看星種</button>'
 log.querySelector('.shutTrail').onclick=()=>log.close()
 $('filterTrail').textContent=filter?'顯示全部':'只看未灌溉'
 $('filterTrail').onclick=()=>{filter=!filter;paint();$('filterTrail').focus()}
 $('clearLog').onclick=()=>{if(confirm('要清除全部閱讀紀錄和星光嗎？星種與名稱會保留。')){try{localStorage.removeItem(key)}catch{saved=false}done.clear();opened.clear();paint()}}
 $('toSeed').onclick=()=>{log.close();if(!after){location.hash='dawn';location.reload()}}
 books.forEach(([field,title,path],i)=>{
 let star=document.createElement('span');star.textContent=done.has(i)?'✦':'✧';star.style.color=done.has(i)?colors[i]:'#8291aa';star.setAttribute('aria-hidden','true');$('orbitStars').append(star)
 if(filter&&done.has(i))return
 const row=document.createElement('div'),a=document.createElement('a')
 a.textContent=title+' ↗';a.target='_blank';a.rel='noopener';a.href='https://allenmindlab.com/articles/'+path+'.html'
 let tag=document.createElement('small');tag.textContent=field;tag.style.color=colors[i];row.append(tag,a);$('shelfTrail').append(row)
 attach(a,i,()=>{paint();$('trailTitle').setAttribute('tabindex','-1');$('trailTitle').focus({preventScroll:true})})
 })
 if(filter&&done.size===books.length)$('shelfTrail').textContent='十二顆星都亮了。哪一篇讓你改變了想法？'
 if(!saved)$('trailTitle').textContent+='（僅本頁暫存）'
 }
 paint();log.showModal();log.scrollTop=0
 }
 return {list:()=>[...done],merge:items=>{for(const i of items)done.add(i);localStorage.setItem(key,JSON.stringify([...done]))},lights,attach,journal,count:()=>done.size}
})()
if(location.hash==='#trail')irrigation.journal()
