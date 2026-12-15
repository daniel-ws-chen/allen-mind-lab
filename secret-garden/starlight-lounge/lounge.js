const api="/api/starlight-lounge/";
const planets={earth:"🌏 地球",mars:"🔴 火星",moon:"🌙 月球",other:"🪐 其他星系"};
const colors=["gold","purple","green","pink","blue"];
const byId=id=>document.getElementById(id);
const node=(tag,txt)=>{const el=document.createElement(tag);el.textContent=txt;return el;};
async function load(kind){
 const list=byId(kind+"-list"),status=byId(kind+"-load"),submit=byId(kind+"-form").querySelector("[type=submit]");
 list.replaceChildren();submit.disabled=true;status.textContent="正在讀取星光…";
 try{
  const r=await fetch(api+kind,{cache:"no-store"});if(!r.ok)throw Error();
  const d=await r.json();
  if(kind==="notes"){
   for(const n of d.notes){const card=node("article",n.message);card.className="note "+(colors.includes(n.color)?n.color:"gold");card.append(node("small","— "+n.nickname));list.append(card);}
   status.textContent=d.notes.length?"":"尚無已公開的留言，歡迎留下第一道星光。";
  }else{
   for(const key of Object.keys(planets)){const total=d.counts.find(n=>n.planet===key)?.total||0;list.append(node("p",planets[key]+"："+total+" 次登記"));}
   status.textContent="以上為審核通過的登記次數。";
  }
  submit.disabled=false;
 }catch{status.textContent="星際通訊尚未啟用，暫時無法讀取或送出資料。";}
}
document.querySelectorAll("[data-open]").forEach(btn=>btn.addEventListener("click",()=>{const kind=btn.dataset.open;byId(kind+"-dialog").showModal();load(kind);}));
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",()=>btn.closest("dialog").close()));
for(const kind of ["notes","visitors"]){const form=byId(kind+"-form");form.addEventListener("submit",async e=>{
 e.preventDefault();const btn=form.querySelector("[type=submit]"),status=form.querySelector(".form-status");if(btn.disabled)return;btn.disabled=true;status.textContent="傳送中…";
 try{const r=await fetch(api+kind,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
 if(r.status===201){form.reset();status.textContent="已收到您的星光，待審核後公開。";}
 else if(r.status===429)status.textContent="目前留言量較多，請稍後再試。";
 else if(r.status===503)status.textContent="星際通訊尚未啟用，這次沒有儲存。";
 else status.textContent="資料未送出，請確認內容格式。";
 }catch{status.textContent="連線失敗，未能確認是否收到，請勿連續重送。";}finally{btn.disabled=false;}
 });}
