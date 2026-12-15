// Separate public guestbook database; never fall back to env.DB.
const prefix="/api/starlight-lounge/";
const planets=["earth","mars","moon","other"], colors=["gold","purple","green","pink","blue"];
const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function handleLounge(request,env,url){
 const route=url.pathname.slice(prefix.length);
 if(!["notes","visitors"].includes(route))return reply({error:"not_found"},404);
 if(!["GET","POST"].includes(request.method))return reply({error:"method"},405);
 if(!env.LOUNGE_DB)return reply({error:"not_ready"},503);
 const db=env.LOUNGE_DB;
 try{
 if(request.method==="GET"){
  if(route==="notes"){
   const r=await db.prepare("SELECT id,nickname,message,color,created_at FROM lounge_notes WHERE status='approved' ORDER BY created_at DESC LIMIT 60").all();
   return reply({notes:r.results});
  }
  const r=await db.prepare("SELECT planet,COUNT(*) AS total FROM lounge_visitors WHERE status='approved' GROUP BY planet").all();
  return reply({counts:r.results});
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
 let result;
 if(route==="notes"){
  const msg=typeof body.message==="string"?body.message.trim():"";
  if(!msg||[...msg].length>100||!colors.includes(body.color))return reply({error:"invalid_request"},400);
  result=await db.prepare("INSERT INTO lounge_notes(id,nickname,message,color,created_at,status) SELECT ?,?,?,?,?,'pending' WHERE (SELECT COUNT(*) FROM lounge_notes WHERE created_at>=?)<100 AND (SELECT COUNT(*) FROM lounge_notes WHERE status='pending')<300").bind(id,name,msg,body.color,now,day).run();
 }else{
  if(!planets.includes(body.planet))return reply({error:"invalid_request"},400);
  result=await db.prepare("INSERT INTO lounge_visitors(id,nickname,planet,created_at,status) SELECT ?,?,?,?,'pending' WHERE (SELECT COUNT(*) FROM lounge_visitors WHERE created_at>=?)<100 AND (SELECT COUNT(*) FROM lounge_visitors WHERE status='pending')<300").bind(id,name,body.planet,now,day).run();
 }
 if(!result.meta?.changes)return reply({error:"capacity"},429);
 return reply({status:"pending"},201);
 }catch{return reply({error:"not_ready"},503)}
}
