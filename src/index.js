const corsHeaders = {"Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store"};
function json(data, status=200){ return new Response(JSON.stringify(data), {status, headers:corsHeaders}); }
function b64url(bytes){ let s=""; for(const b of new Uint8Array(bytes)) s+=String.fromCharCode(b); return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,""); }
function fromB64url(s){ s=s.replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4)s+="="; return Uint8Array.from(atob(s),c=>c.charCodeAt(0)); }
async function sign(value, secret){ const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]); return b64url(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(value))); }
async function makeToken(secret){ const payload=b64url(new TextEncoder().encode(JSON.stringify({exp:Date.now()+8*60*60*1000,role:"admin"}))); return payload+"."+await sign(payload,secret); }
async function validToken(request,secret){ const h=request.headers.get("Authorization")||""; if(!h.startsWith("Bearer "))return false; const token=h.slice(7),parts=token.split("."); if(parts.length!==2)return false; const expected=await sign(parts[0],secret); if(expected!==parts[1])return false; try{return JSON.parse(new TextDecoder().decode(fromB64url(parts[0]))).exp>Date.now()}catch{return false} }
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname.startsWith("/api/")){
   if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":url.origin,"Access-Control-Allow-Methods":"GET,POST,PUT,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization"}});
   try{
    if(url.pathname==="/api/health"&&request.method==="GET") return json({ok:true,service:"CrownStage API"});
    if(url.pathname==="/api/login"&&request.method==="POST"){
     if(!env.ADMIN_PIN||!env.SESSION_SECRET) return json({error:"Falta configurar ADMIN_PIN y SESSION_SECRET en Cloudflare."},503);
     const body=await request.json(); if(String(body.pin||"")!==env.ADMIN_PIN) return json({error:"Unauthorized"},401);
     return json({token:await makeToken(env.SESSION_SECRET),expiresIn:28800});
    }
    if(url.pathname==="/api/data"){
     if(!await validToken(request,env.SESSION_SECRET||""))return json({error:"Unauthorized"},401);
     if(request.method==="GET"){
      const row=await env.DB.prepare("SELECT data, updated_at FROM crownstage_data WHERE id = ?").bind("main").first();
      return json({data:row?JSON.parse(row.data):null,updatedAt:row?.updated_at||null});
     }
     if(request.method==="PUT"){
      const body=await request.json(); if(!body||!body.data||!Array.isArray(body.data.editions))return json({error:"Formato de datos no válido"},400);
      const data=JSON.stringify(body.data); if(data.length>4_000_000)return json({error:"La información supera el límite permitido"},413);
      const updatedAt=new Date().toISOString();
      await env.DB.prepare("INSERT INTO crownstage_data (id,data,updated_at) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at").bind("main",data,updatedAt).run();
      return json({ok:true,updatedAt});
     }
     return json({error:"Método no permitido"},405);
    }
    return json({error:"Ruta no encontrada"},404);
   }catch(e){return json({error:"Error del servidor: "+e.message},500)}
  }
  return env.ASSETS.fetch(request);
 }
};
