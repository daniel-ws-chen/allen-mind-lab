import { readModeration, setFeatured } from "./lounge-featured.js";
// Access tokens must be cryptographically verified: this Worker serves static assets,
// which means Cloudflare's ctx.access may not reach this handler.
const ROOT = "/api/starlight-lounge/admin/";
const HOST = "https://allenmindlab.com";
const STATES = ["pending", "approved", "rejected"];
const HEADERS = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","X-Robots-Tag":"noindex, nofollow"};
const reply = (data,status=200) => Response.json(data,{status,headers:HEADERS});
const decoder = new TextDecoder();
function bytes(s) {
 if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad_encoding");
 return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
}
// Record only coarse failure categories in private Worker logs. Never log claims or tokens.
function denied(stage){console.warn("[AML Lounge Access] "+stage);return false;}
export async function authorized(request,env) {
 let stage="request";
 try {
  if (new URL(request.url).origin!==HOST) return denied("host");
  if (!env.LOUNGE_ACCESS_ISSUER || !env.LOUNGE_ACCESS_AUD || !env.LOUNGE_ADMIN_EMAIL) return denied("configuration_missing");
  stage="issuer_configuration";
  const issuer=new URL(env.LOUNGE_ACCESS_ISSUER.trim());
  if (issuer.protocol!=="https:" || !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer.hostname) || issuer.port || issuer.username || issuer.password || issuer.pathname!=="/" || issuer.search || issuer.hash) return denied(stage);
  stage="assertion_header";
  const token=request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token || token.length>12000) return denied(stage);
  stage="token_format";
  const parts=token.split(".");
  if(parts.length!==3)return denied(stage);
  const [h,p,s]=parts, header=JSON.parse(decoder.decode(bytes(h))), claims=JSON.parse(decoder.decode(bytes(p)));
  const now=Math.floor(Date.now()/1000);
  if (header.alg!=="RS256" || typeof header.kid!=="string") return denied("algorithm");
  if (claims.iss!==issuer.origin) return denied("issuer_mismatch");
  if (!Array.isArray(claims.aud) || !claims.aud.includes(env.LOUNGE_ACCESS_AUD.trim())) return denied("audience_mismatch");
  if (typeof claims.exp!=="number" || claims.exp<=now ||
      (claims.nbf!==undefined && (typeof claims.nbf!=="number" || claims.nbf>now))) return denied("token_time");
  if (typeof claims.email!=="string" || claims.email.toLowerCase()!==env.LOUNGE_ADMIN_EMAIL.trim().toLowerCase()) return denied("email_mismatch");
  stage="signing_keys_fetch";
  // Workers before the 2026-12-22 compatibility date do not support redirect:"error".
  // Manual mode plus a successful-status check also rejects every redirect without following it.
  const res=await fetch(issuer.origin+"/cdn-cgi/access/certs",{redirect:"manual",headers:{Accept:"application/json"}});
  if(!res.ok)return denied(stage+"_http_"+res.status);
  stage="signing_key_lookup";
  const jwks=await res.json();
  const jwk=jwks.keys?.find(k=>k.kid===header.kid && k.kty==="RSA" && (!k.alg || k.alg==="RS256"));
  if(!jwk)return denied(stage);
  stage="signature_verification";
  const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,bytes(s),new TextEncoder().encode(h+"."+p)) || denied(stage);
 } catch {return denied(stage);}
}
export async function handleLoungeAdmin(request,env,url) {
 if (!await authorized(request,env)) return reply({error:"access_required"},403);
 if(!env.LOUNGE_DB)return reply({error:"not_ready"},503);
 const path=url.pathname;
 if ((path===ROOT || path===ROOT.slice(0,-1)) && request.method==="GET") return page();
 if(path!==ROOT+"notes")return reply({error:"not_found"},404);
 try {
  const db=env.LOUNGE_DB;
  if(request.method==="GET"){
   const status=url.searchParams.get("status")||"pending", offset=Number(url.searchParams.get("offset")||0);
   if(!STATES.includes(status)||!Number.isSafeInteger(offset)||offset<0||offset>100000)return reply({error:"invalid"},400);
   return reply(await readModeration(db,status,offset));
  }
  if(request.method!=="POST")return reply({error:"method"},405);
  if(request.headers.get("Origin")!==HOST || request.headers.get("Content-Type")?.split(";")[0].trim()!=="application/json")return reply({error:"invalid_origin"},403);
  const reader=request.body?.getReader();if(!reader)return reply({error:"invalid"},400);
  let total=0;const chunks=[];
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>1024){await reader.cancel();return reply({error:"too_large"},413)}chunks.push(value)}
  const buf=new Uint8Array(total);let at=0;for(const c of chunks){buf.set(c,at);at+=c.length}
  let body;try{body=JSON.parse(decoder.decode(buf))}catch{return reply({error:"invalid"},400)}
  if(!body||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.id||""))return reply({error:"invalid"},400);
  if(body.action==="featured"){
   if(typeof body.selected!=="boolean")return reply({error:"invalid"},400);
   const changed=await setFeatured(db,body.id,body.selected);
   return changed?reply({ok:true}):reply({error:"featured_limit_or_changed"},409);
  }
  if(body.action!==undefined||!STATES.includes(body.status)||!STATES.includes(body.previous)||body.status===body.previous)return reply({error:"invalid"},400);
  const r=await db.prepare("UPDATE lounge_notes SET status=? WHERE id=? AND status=?").bind(body.status,body.id,body.previous).run();
  return r.meta?.changes===1?reply({ok:true}):reply({error:"changed_or_missing"},409);
 }catch{return reply({error:"not_ready"},503)}
}
function page(){
 const nonce=crypto.randomUUID().replace(/-/g,"");
 return new Response(`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>艦長專屬留言審核室｜AML</title><style>
 :root{color-scheme:dark;font:16px/1.6 system-ui,sans-serif;background:#101a30;color:#e9edf5}*{box-sizing:border-box}body{margin:0}main{max-width:960px;margin:auto;padding:34px 18px 64px}h1{font-size:clamp(1.6rem,4vw,2.4rem);color:#f6dca5;margin:0}p{margin:.5rem 0 1.2rem;color:#c4cede}nav,.controls{display:flex;gap:10px;flex-wrap:wrap;align-items:center}nav{justify-content:space-between}a{color:#f6dca5}button{font:inherit;cursor:pointer;color:#f5f7fc;background:#253555;border:1px solid #627493;border-radius:9px;padding:9px 15px;min-height:44px}button[aria-pressed=true],button.approve{background:#f4dba0;color:#1b2436;border-color:#f4dba0}button:disabled{opacity:.5;cursor:not-allowed}button:focus-visible,a:focus-visible{outline:3px solid #fff;outline-offset:3px}.note{margin:14px 0;padding:19px;border:1px solid #42506c;border-radius:12px;background:#1b2843;overflow-wrap:anywhere}.note h2{font-size:1.05rem;margin:0;color:#f6dca5}.note p{white-space:pre-wrap;color:#fff;margin:.5rem 0 1rem}.meta{font-size:.86rem;color:#b6c5de}.feature-check{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 8px;color:#f6dca5;cursor:pointer}.feature-check input{accent-color:#f4dba0;width:20px;height:20px}.feature-check input:focus-visible{outline:2px solid white}.pager{margin-top:16px}#status{min-height:2em;margin:16px 0;color:#f6dca5}</style></head><body><main><nav><a href="/secret-garden/starlight-lounge/">← 返回會客廳</a><a href="/cdn-cgi/access/logout">登出</a></nav><h1>艦長專屬留言審核室</h1><p>核准後，便利貼會顯示在星空會客廳。已公開留言可勾選為精選星光，最多兩則。請勿公開含有個資的留言。</p><div id="tabs" class="controls" role="group" aria-label="留言狀態"></div><div id="status" role="status" aria-live="polite"></div><section id="list" aria-label="留言清單"></section><div class="controls pager"><button id="prev">上一頁</button><button id="next">下一頁</button><button id="refresh">重新整理</button></div></main><script nonce="${nonce}">
 const labels={pending:"待審核",approved:"已公開",rejected:"未通過"};
 const planets={earth:"地球",mars:"火星",moon:"月球",other:"其他星系"};
 let state="pending",offset=0,busy=false,more=false;
 const by=id=>document.getElementById(id),list=by("list"),status=by("status"),tabs=by("tabs");
 function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
 function btn(text,fn,cls){const n=el("button",text,cls);n.type="button";n.addEventListener("click",fn);return n}
 function sync(){for(const b of tabs.children){b.disabled=busy;b.setAttribute("aria-pressed",String(b.dataset.state===state))}by("prev").disabled=busy||offset===0;by("next").disabled=busy||!more;by("refresh").disabled=busy;for(const b of list.querySelectorAll("button,input"))b.disabled=busy}
 for(const key of Object.keys(labels)){const b=btn(labels[key],()=>{state=key;offset=0;load()});b.dataset.state=key;tabs.append(b)}
 by("prev").onclick=()=>{offset=Math.max(0,offset-50);load()};by("next").onclick=()=>{offset+=50;load()};by("refresh").onclick=()=>load();
 const endpoint="/api/starlight-lounge/admin/notes";
 async function load(message=""){if(busy)return;busy=true;sync();status.textContent="讀取中…";try{
 const r=await fetch(endpoint+"?status="+state+"&offset="+offset,{cache:"no-store"});if(!r.ok)throw Error();const d=await r.json();list.replaceChildren();more=d.more;if(!d.notes.length){list.append(el("p","目前沒有此狀態的留言。"))}
 for(const n of d.notes){const card=el("article",undefined,"note");card.append(el("h2",n.nickname),el("p",n.message),el("div",new Date(n.created_at).toLocaleString("zh-TW",{timeZone:"Asia/Taipei"})+" · "+(planets[n.planet]||"未指定星球"),"meta"));const actions=el("div",undefined,"controls");actions.style.marginTop="12px";
 for(const target of Object.keys(labels)){if(target===n.status)continue;const t=target==="approved"?"核准公開":target==="rejected"?"不公開":"退回待審";actions.append(btn(t,()=>change(n,target),target==="approved"?"approve":""))}
 if(n.status==="approved"){const label=el("label",undefined,"feature-check"),check=el("input");check.type="checkbox";check.checked=!!n.featured;check.addEventListener("change",()=>feature(n,check.checked));label.append(check,el("span","精選星光"));actions.append(label)}
 card.append(actions);list.append(card)}
 status.textContent=(message||"顯示 "+d.notes.length+" 筆"+labels[state]+"留言。")+(state==="approved"?" 精選 "+d.featuredCount+" / 2 則。":"");
 }catch{list.replaceChildren();more=false;status.textContent="無法讀取，請重新整理或重新登入。"}finally{busy=false;sync()}}
 async function change(n,target){if(busy)return;if(target==="approved"&&!confirm("確認公開這張便利貼？"))return;busy=true;sync();status.textContent="儲存中…";let msg;try{const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:n.id,previous:n.status,status:target})});msg=r.ok?"已更新留言狀態。":"未完成，已重新載入資料。"}catch{msg="連線失敗，已重新載入資料。"}finally{busy=false;await load(msg)}}
 async function feature(n,selected){if(busy)return;busy=true;sync();status.textContent="儲存精選…";let msg;try{const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"featured",id:n.id,selected})});msg=r.ok?(selected?"已設為精選星光。":"已取消精選。"):r.status===409?"精選最多兩則，或留言狀態已變更。請先取消一則精選再試。":"未完成，請稍後重試。"}catch{msg="連線失敗，已重新載入資料。"}finally{busy=false;offset=0;await load(msg)}}
 load();
 </script></body></html>`,{headers:{...HEADERS,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
}
