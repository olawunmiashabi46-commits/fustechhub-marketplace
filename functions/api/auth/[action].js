import{IDLE_MS,json,hashPw,checkPw,sha,rand,admin,clientKey,checkRateLimit,recordAuthResult}from'../../_lib.js';
const cookie=(v,age)=>`fustech_s=${v}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`;
export async function onRequest(c){
  const{request:r,env}=c,a=c.params.action;
  if(a==='me')return(await admin(c))?json({ok:true}):json({error:'Unauthorised'},401);
  if(r.method!=='POST')return json({error:'Method not allowed'},405);
  if(r.headers.get('origin')!==new URL(r.url).origin)return json({error:'Bad origin'},403);
  const b=await r.json().catch(()=>({}));
  if(a==='password'){
    const me=await admin(c);if(!me)return json({error:'Unauthorised'},401);
    const u=await env.DB.prepare('SELECT * FROM admins WHERE id=?').bind(me.id).first();
    if(!u||!await checkPw(String(b.current||''),u.password_hash))return json({error:'Your current password is incorrect'},400);
    const np=String(b.password||'');
    if(np.length<10)return json({error:'New password must be at least 10 characters'},400);
    if(np===String(b.current))return json({error:'Choose a different password from the current one'},400);
    const m=(r.headers.get('cookie')||'').match(/fustech_s=([a-f0-9]{64})/),keep=m?await sha(m[1]):'';
    await env.DB.batch([env.DB.prepare('UPDATE admins SET password_hash=? WHERE id=?').bind(await hashPw(np),me.id),env.DB.prepare('DELETE FROM sessions WHERE admin_id=? AND token_hash!=?').bind(me.id,keep)]);
    return json({ok:true});
  }
  if(a==='reset'){
    if(!env.RESET_TOKEN||b.token!==env.RESET_TOKEN)return json({error:'Reset not allowed'},403);
    if((b.password||'').length<10)return json({error:'Password must be at least 10 characters'},400);
    const u=await env.DB.prepare('SELECT id FROM admins WHERE email=?').bind(String(b.email||'').toLowerCase()).first();
    if(!u)return json({error:'Reset not allowed'},403);
    await env.DB.batch([env.DB.prepare('UPDATE admins SET password_hash=? WHERE id=?').bind(await hashPw(b.password),u.id),env.DB.prepare('DELETE FROM sessions WHERE admin_id=?').bind(u.id)]);
    return json({ok:true});
  }
  if(a==='setup'){
    const n=await env.DB.prepare('SELECT COUNT(*) n FROM admins').first();
    if(n.n>0||!env.SETUP_TOKEN||b.token!==env.SETUP_TOKEN)return json({error:'Setup not allowed'},403);
    if(!/^\S+@\S+\.\S+$/.test(b.email||'')||(b.password||'').length<10)return json({error:'Valid email and 10+ character password required'},400);
    await env.DB.prepare('INSERT INTO admins(email,password_hash,created_at) VALUES(?,?,?)').bind(b.email.toLowerCase(),await hashPw(b.password),Date.now()).run();
    return json({ok:true});
  }
  if(a==='login'){
    const em=String(b.email||'').toLowerCase().trim(),rlKey=clientKey(r,'alogin',em);
    const rl=await checkRateLimit(env,rlKey);if(!rl.ok)return json({error:rl.error},429);
    const u=await env.DB.prepare('SELECT * FROM admins WHERE email=?').bind(em).first();
    if(!u||!await checkPw(String(b.password||''),u.password_hash)){
      await recordAuthResult(env,rlKey,false);
      return json({error:'Incorrect email or password'},401);
    }
    await recordAuthResult(env,rlKey,true);
    const t=rand();
    await env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(Date.now()).run();
    await env.DB.prepare('INSERT INTO sessions(token_hash,admin_id,expires_at) VALUES(?,?,?)').bind(await sha(t),u.id,Date.now()+IDLE_MS).run();
    return json({ok:true},200,{'set-cookie':cookie(t,604800)});
  }
  if(a==='logout'){
    const m=(r.headers.get('cookie')||'').match(/fustech_s=([a-f0-9]{64})/);
    if(m)await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha(m[1])).run();
    return json({ok:true},200,{'set-cookie':cookie('',0)});
  }
  return json({error:'Not found'},404);
}
