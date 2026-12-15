const api="/api/starlight-lounge/notes";
const planets={earth:"地球",mars:"火星",moon:"月球",other:"其他星系"};
const colors=["gold","purple","green","pink","blue"];
const byId=id=>document.getElementById(id);
const node=(tag,txt)=>{const el=document.createElement(tag);el.textContent=txt;return el;};
const form=byId("notes-form"),submit=form.querySelector("[type=submit]");
async function load(){
 const list=byId("notes-list"),status=byId("notes-load");list.replaceChildren();submit.disabled=true;status.textContent="正在讀取星光…";
 try{const r=await fetch(api,{cache:"no-store"});if(!r.ok)throw Error();const d=await r.json();
 for(const n of d.notes){const card=node("article",n.message);card.className="note "+(colors.includes(n.color)?n.color:"gold");card.append(node("small","— "+n.nickname+(Object.hasOwn(planets,n.planet)?" · "+planets[n.planet]:"")));list.append(card);}
 status.textContent=d.notes.length?"":"尚無已公開的訪客留言，歡迎留下第一道星光。";submit.disabled=false;
 }catch{status.textContent="星際通訊尚未啟用或暫時無法連線，現在不能送出留言。";}
}
document.querySelectorAll('[data-open="notes"]').forEach(btn=>btn.addEventListener("click",()=>{byId("notes-dialog").showModal();load();}));
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",()=>btn.closest("dialog").close()));
form.addEventListener("submit",async e=>{e.preventDefault();const status=form.querySelector(".form-status");if(submit.disabled)return;submit.disabled=true;status.textContent="傳送中…";
try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
if(r.status===201){form.reset();status.textContent="已收到您的星光，待審核後公開。";}
else if(r.status===429)status.textContent="目前留言量較多，請稍後再試。";
else if(r.status===503)status.textContent="星際通訊尚未啟用或暫時無法連線，未確認儲存成功。";
else status.textContent="資料未送出，請確認內容格式。";
}catch{status.textContent="連線失敗，未能確認是否收到，請勿連續重送。";}finally{submit.disabled=false;}});
