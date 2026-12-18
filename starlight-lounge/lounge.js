const api="/api/starlight-lounge/notes";
const planets={earth:"地球",mars:"火星",moon:"月球",other:"其他星系"};
const colors=["gold","purple","green","pink","blue"];
const byId=id=>document.getElementById(id);
const node=(tag,txt)=>{const el=document.createElement(tag);el.textContent=txt;return el;};
const form=byId("notes-form"),submit=form.querySelector("[type=submit]");
let offset=0,loading=false,sending=false,ready=false,more=false;
const list=byId("notes-list"),featuredList=byId("featured-list"),pager=byId("notes-pager"),home=byId("notes-home"),prev=byId("notes-prev"),next=byId("notes-next"),page=byId("notes-page"),loadStatus=byId("notes-load");
function sync(){
 submit.disabled=loading||sending||!ready;
 home.disabled=prev.disabled=next.disabled=loading||sending;
}
function cardFor(n,featured=false){
 const card=node("article","");card.className="note "+(colors.includes(n.color)?n.color:"gold")+(featured?" feature-note":"");
 if(featured){const label=node("span","✦ 精選留言");label.className="pin-label";card.append(label)}
 const message=node("span",typeof n.message==="string"?n.message:"");message.className="note-message";
 const author=typeof n.nickname==="string"&&n.nickname.trim()?n.nickname.trim():"匿名旅人";
 const meta=node("span","— "+author+(Object.hasOwn(planets,n.planet)?" · "+planets[n.planet]:""));meta.className="note-meta";
 card.append(message,meta);
 return card;
}
async function load(target=0){
 if(loading||sending)return;
 loading=true;sync();loadStatus.textContent="正在讀取星光…";
 try{
  const r=await fetch(api+"?offset="+target,{cache:"no-store"});if(!r.ok)throw Error();const d=await r.json();
  const selected=(Array.isArray(d.featured)?d.featured:[]).slice(0,2),ids=new Set(selected.map(n=>n.id));
  const notes=d.notes.filter(n=>!ids.has(n.id)).slice(0,6);
  if(target>0&&!notes.length){loading=false;return await load(Math.max(0,target-6));}
  offset=target;more=!!d.more;ready=true;
  featuredList.replaceChildren(...selected.map(n=>cardFor(n,true)));byId("featured-section").hidden=!selected.length;
  list.replaceChildren(...notes.map(n=>cardFor(n)));byId("notes-section-title").hidden=!notes.length;
  byId("notes-section-title").textContent=offset?"歷史星光":"最新星光";
  pager.hidden=!more&&!offset;home.hidden=!offset;prev.hidden=offset<=6;next.hidden=!more;
  next.textContent=offset?"下一頁":"更多星光";page.textContent=offset?"訪客留言第 "+(offset/6+1)+" 頁":"";
  loadStatus.textContent=notes.length||selected.length?"":"尚無已公開的訪客留言，歡迎留下第一道星光。";
 }catch{
  loadStatus.textContent=ready?"暫時無法讀取更多星光，請稍後重試。":"星際通訊尚未啟用或暫時無法連線，現在不能送出留言。";
 }finally{loading=false;sync();}
}
const refresh=byId("notes-refresh");
refresh.addEventListener("click",()=>load(0));
const messageField=form.querySelector('textarea[name="message"]'),counter=byId("notes-counter");
function updateCount(){counter.textContent=Array.from(messageField.value).length+" / 100 字";}
messageField.addEventListener("input",updateCount);updateCount();
home.addEventListener("click",()=>load(0));prev.addEventListener("click",()=>load(Math.max(0,offset-6)));next.addEventListener("click",()=>load(offset+6));
document.querySelectorAll('[data-open="notes"]').forEach(btn=>btn.addEventListener("click",()=>{byId("notes-dialog").showModal();load(0);}));
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",()=>btn.closest("dialog").close()));
form.addEventListener("submit",async e=>{e.preventDefault();const status=form.querySelector(".form-status");if(submit.disabled)return;sending=true;sync();status.textContent="傳送中…";
try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
if(r.status===201){form.reset();updateCount();status.textContent="已收到您的星光，待審核後公開。";}
else if(r.status===429)status.textContent="目前留言量較多，請稍後再試。";
else if(r.status===503)status.textContent="星際通訊尚未啟用或暫時無法連線，未確認儲存成功。";
else status.textContent="資料未送出，請確認內容格式。";
}catch{status.textContent="連線失敗，未能確認是否收到，請勿連續重送。";}finally{sending=false;sync();}});
