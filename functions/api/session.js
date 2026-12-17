import{json,sha,IDLE_MS}from'../_lib.js';
// GET checks only; POST refreshes only a still-valid session after client activity.
// Neither normal API reads nor background checks renew inactivity deadlines.
export async function onRequest({request,env}){
  const role=new URL(request.url).searchParams.get('role');
  if(!['admin','seller'].includes(role))return json({error:'Invalid role'},400);
  if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed'},405);
  if(request.method==='POST'&&request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Bad origin'},403);
  const table=role==='admin'?'sessions':'vendor_sessions',name=role==='admin'?'fustech_s':'fustech_v';
  const m=(request.headers.get('cookie')||'').match(new RegExp('(?:^|;\\s*)'+name+'=([a-f0-9]{64})(?:;|$)'));
  const h=m?await sha(m[1]):null,now=Date.now();
  let s=h?await env.DB.prepare(`SELECT expires_at FROM ${table} WHERE token_hash=?`).bind(h).first():null;
  const headers={'cache-control':'no-store'};
  if(!s||s.expires_at<=now){
    if(h)await env.DB.prepare(`DELETE FROM ${table} WHERE token_hash=? AND expires_at<=?`).bind(h,now).run();
    headers['set-cookie']=`${name}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
    return json({error:'Session expired',reason:'inactivity'},401,headers);
  }
  if(request.method==='POST'){
    await env.DB.prepare(`UPDATE ${table} SET expires_at=? WHERE token_hash=? AND expires_at>?`).bind(now+IDLE_MS,h,now).run();
    s=await env.DB.prepare(`SELECT expires_at FROM ${table} WHERE token_hash=?`).bind(h).first();
    if(!s)return json({error:'Session expired'},401,headers);
  }
  return json({ok:true,remaining_ms:Math.max(0,s.expires_at-Date.now()),idle_ms:IDLE_MS},200,headers);
}
