import { readBoard } from "./lounge-featured.js";
// Separate public guestbook database; never fall back to env.DB.
const prefix="/api/starlight-lounge/";
const planets=["earth","mars","moon","other"], colors=["gold","purple","green","pink","blue"];
const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function handleLounge(request,env,url,ctx){
 const route=url.pathname.slice(prefix.length);
 if(route!=="notes")return reply({error:"not_found"},404);
 if(!["GET","POST"].includes(request.method))return reply({error:"method"},405);
 if(!env.LOUNGE_DB)return reply({error:"not_ready"},503);
 const db=env.LOUNGE_DB;
 try{
 if(request.method==="GET"){
  const offset=Number(url.searchParams.get("offset")||0);
  if(!Number.isSafeInteger(offset)||offset<0||offset>100000||offset%6!==0)return reply({error:"invalid_request"},400);
  return reply(await readBoard(db,offset));
 }
 if(request.headers.get("Origin")!==url.origin||!request.headers.get("Content-Type")?.startsWith("application/json"))return reply({error:"invalid_request"},403);
 // Fail closed unless a separate Cloudflare rate-limiting binding is enabled.
 if(!env.LOUNGE_LIMIT)return reply({error:"not_ready"},503);
 const limit=await env.LOUNGE_LIMIT.limit({key:request.headers.get("CF-Connecting-IP")||"unknown"});
 if(!limit.success)return reply({error:"rate_limited"},429);
 const reader=request.body?.getReader(); if(!reader)return reply({error:"invalid_request"},400);
 let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return reply({error:"too_large"},413)}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
 let body;try{body=JSON.parse(new TextDecoder().decode(bytes))}catch{return reply({error:"invalid_request"},400)}
 if(!body||typeof body!=="object"||Array.isArray(body)||body.website)return reply({error:"invalid_request"},400);
 const nick=typeof body.nickname==="string"?body.nickname.trim():"";
 if([...nick].length>24)return reply({error:"invalid_request"},400);
 const now=new Date().toISOString(),day=now.slice(0,10),id=crypto.randomUUID();
 const name=nick||"匿名旅人";
 const msg=typeof body.message==="string"?body.message.trim():"";
 const planet=body.planet===undefined||body.planet===""?null:body.planet;
 if(!msg||[...msg].length>100||!colors.includes(body.color)||(planet!==null&&!planets.includes(planet)))return reply({error:"invalid_request"},400);
 const result=await db.prepare("INSERT INTO lounge_notes(id,nickname,message,color,planet,created_at,status) SELECT ?,?,?,?,?,?,'pending' WHERE (SELECT COUNT(*) FROM lounge_notes WHERE created_at>=?)<100 AND (SELECT COUNT(*) FROM lounge_notes WHERE status='pending')<300").bind(id,name,msg,body.color,planet,now,day).run();
 if(!result.meta?.changes)return reply({error:"capacity"},429);
 // Notifications are optional and cannot change the success of the stored note.
 if (env.LOUNGE_MAIL && env.LOUNGE_NOTIFY_FROM && env.LOUNGE_NOTIFY_TO && ctx?.waitUntil) {
  const send = Promise.resolve().then(()=>env.LOUNGE_MAIL.send({from:env.LOUNGE_NOTIFY_FROM,to:env.LOUNGE_NOTIFY_TO,subject:"【AML 星空會客廳】有新留言待審核",text:"有一張新便利貼等待審核。請使用艦長專屬審核室登入查看：https://allenmindlab.com/api/starlight-lounge/admin/"})).catch(()=>console.warn("lounge_notification_failed"));
  try { ctx.waitUntil(send); } catch { /* notification is non-critical */ }
 }
 return reply({status:"pending"},201);
 }catch{return reply({error:"not_ready"},503)}
}
