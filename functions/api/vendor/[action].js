import{businessLocation}from'../../_locations.js';
import{IDLE_MS,json,hashPw,checkPw,sha,rand,str,intlPhone,reservedHits,vendorOf,vendorStats,vendorFeeInfo,storeSlug,clientKey,checkRateLimit,recordAuthResult}from'../../_lib.js';
import{sendSellerRegistrationReceivedEmail,sendSellerPasswordResetEmail,notifyAdmins}from'../../_email.js';
const LIMIT=Infinity,TERMS='v2-open-categories',ck=(v,age)=>`fustech_v=${v}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`;
const pub=(v,stats,fee)=>({
  vendor_type:v.vendor_type,logo_key:v.logo_key,description:v.description,delivery_note:v.delivery_note,store_state:v.store_state,store_city:v.store_city,verification_status:v.verification_status,id:v.id,business_name:v.business_name,store_slug:storeSlug(v.business_name,v.id),full_name:v.full_name,email:v.email,phone:v.phone,whatsapp:v.whatsapp,
  category_id:v.category_id,location:v.location,store_state:v.store_state||'',store_city:v.store_city||'',category:v.category,category_slug:v.category_slug,description:v.description,delivery_note:v.delivery_note||'',
  bank_name:v.bank_name,account_number:v.account_number,account_name:v.account_name,status:v.status,
  founding:v.founding,founding_no:v.founding_no,reason:v.reject_reason,
  successful_orders:stats.verified_successful,order_counts:stats,fee
});
export async function onRequest(c){
  const{request:r,env}=c,a=c.params.action;
  if(a==='notifications'){const v=await vendorOf(c);if(!v)return json({error:'Unauthorised'},401);return json((await env.DB.prepare('SELECT id,message,created_at,read_at FROM seller_notifications WHERE vendor_id=? ORDER BY id DESC LIMIT 50').bind(v.id).all()).results);}
  if(a==='me'){
    const v=await vendorOf(c);if(!v)return json({error:'Unauthorised'},401);
    const stats=await vendorStats(env,v.id),fee=vendorFeeInfo(v,stats.verified_successful);
    return json(pub(v,stats,fee));
  }
  if(r.method!=='POST')return json({error:'Method not allowed'},405);
  const origin=new URL(r.url).origin;
  if(r.headers.get('origin')!==origin)return json({error:'Bad origin'},403);
  const b=await r.json().catch(()=>({}));
  try{
    if(a==='request_verification'){const v=await vendorOf(c);if(!v)return json({error:'Unauthorised'},401);if(v.status!=='approved')return json({error:'Only approved sellers can request verification'},403);if(v.verification_status==='verified')return json({ok:true});const recent=await env.DB.prepare("SELECT id FROM marketplace_notifications WHERE record_type='verification' AND record_id=? AND created_at>?").bind(String(v.id),Date.now()-86400000).first();if(!recent)await env.DB.batch([env.DB.prepare("UPDATE vendors SET verification_status='pending' WHERE id=?").bind(v.id),env.DB.prepare("INSERT INTO marketplace_notifications(title,record_type,record_id,created_at) VALUES('Seller requests verification','verification',?,?)").bind(String(v.id),Date.now())]);return json({ok:true});}
    if(a==='register'){
      if(b.website)return json({ok:true,status:'pending',message:'Thank you. Your application has been received.'});
      const full=str(b.full_name,2,80,'Full name'),biz=str(b.business_name,2,80,'Business name'),email=str(b.email,5,120,'Email').toLowerCase();
      if(!/^\S+@\S+\.\S+$/.test(email))throw Error('Enter a valid email address');
      const phone=intlPhone(b.phone),wa=intlPhone(b.whatsapp),desc=str(b.description,20,600,'Business description'),loc=str(b.location,2,100,'Business location');
      const bank=str(b.bank_name,2,60,'Bank name'),acct=String(b.account_number||'').replace(/\s/g,''),accn=str(b.account_name,2,80,'Account name');
      if(!/^\d{10}$/.test(acct))throw Error('Account number must be 10 digits');
      if(String(b.password||'').length<10)throw Error('Password must be at least 10 characters');
      if(b.terms!==true)throw Error('Please read and accept the Vendor Terms to continue');
      const cat=await env.DB.prepare('SELECT * FROM market_categories WHERE slug=?').bind(String(b.category||'')).first();
      if(!cat||cat.active===0)throw Error('Please choose an active product category');
      if(await env.DB.prepare('SELECT id FROM vendors WHERE email=?').bind(email).first())throw Error('An application with this email already exists. Please log in instead.');
      const hits=[],geo=businessLocation(b);
      const used=(await env.DB.prepare('SELECT COUNT(*) n FROM vendors WHERE founding=1').first()).n,status=used>=LIMIT?'awaiting_terms':'pending';
      const ins=await env.DB.prepare('INSERT INTO vendors(full_name,business_name,email,phone,description,category_id,location,whatsapp,bank_name,account_number,account_name,password_hash,status,flags,terms_version,terms_accepted_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(full,biz,email,phone,desc,cat.id,loc,wa,bank,acct,accn,await hashPw(String(b.password)),status,hits.length?JSON.stringify(hits):null,TERMS,Date.now(),Date.now()).run();
      const newVid=ins.meta?.last_row_id;
      await env.DB.prepare('UPDATE vendors SET store_state=?,store_city=? WHERE id=?').bind(geo.state,geo.city,newVid).run();
      await sendSellerRegistrationReceivedEmail(env,{
        vendor:{id:newVid,full_name:full,business_name:biz,email,status},
        origin
      });
      await notifyAdmins(env,{
        subject:`New FUSTECHHub Seller Application: ${biz}`,
        badge:'New Seller Application',
        lines:[`A new seller has applied to join FUSTECHHub Marketplace:`, `Business: ${biz} (${cat.name})`, `Applicant: ${full} · ${loc}`, `Email: ${email} · WhatsApp: ${wa}`],
        ctaLabel:'Review in Admin Vendors',
        origin
      });
      return json({ok:true,status,message:status==='pending'?'Thank you! Your application has been received and is under review. You can log in any time to check its status.':'Thank you! All founding vendor spaces are currently taken, so your application is saved and marked as awaiting future registration terms. We will contact you when registration opens.'},201);
    }
    if(a==='login'){
      const em=String(b.email||'').toLowerCase().trim(),rlKey=clientKey(r,'vlogin',em);
      const rl=await checkRateLimit(env,rlKey);if(!rl.ok)return json({error:rl.error},429);
      const v=await env.DB.prepare('SELECT * FROM vendors WHERE email=?').bind(em).first();
      if(!v||!await checkPw(String(b.password||''),v.password_hash)){
        await recordAuthResult(env,rlKey,false);
        return json({error:'Incorrect email or password'},401);
      }
      await recordAuthResult(env,rlKey,true);
      const t=rand();await env.DB.prepare('DELETE FROM vendor_sessions WHERE expires_at<?').bind(Date.now()).run();
      await env.DB.prepare('INSERT INTO vendor_sessions(token_hash,vendor_id,expires_at) VALUES(?,?,?)').bind(await sha(t),v.id,Date.now()+IDLE_MS).run();
      return json({ok:true},200,{'set-cookie':ck(t,604800)});
    }
    if(a==='forgot'){
      const em=String(b.email||'').toLowerCase().trim();
      if(!/^\S+@\S+\.\S+$/.test(em))throw Error('Enter a valid email address');
      const rlKey=clientKey(r,'vforgot',em),rl=await checkRateLimit(env,rlKey,4,900000);
      if(!rl.ok)return json({error:rl.error},429);
      await recordAuthResult(env,rlKey,false,4,900000);
      const v=await env.DB.prepare('SELECT id,full_name,business_name,email FROM vendors WHERE email=?').bind(em).first();
      // Always return generic success message so attackers cannot enumerate registered emails
      if(v){
        const rawTok=rand(),tokHash=await sha(rawTok),now=Date.now();
        await env.DB.prepare('DELETE FROM vendor_resets WHERE vendor_id=? OR expires_at<?').bind(v.id,now).run();
        await env.DB.prepare('INSERT INTO vendor_resets(token_hash,vendor_id,expires_at,created_at) VALUES(?,?,?,?)').bind(tokHash,v.id,now+900000,now).run();
        const resetUrl=`${origin}/vendor/?reset=${rawTok}`;
        await sendSellerPasswordResetEmail(env,{vendor:v,resetUrl,origin});
      }
      return json({ok:true,message:'If a seller account exists for that email, we have sent a 15-minute password reset link. Please check your inbox (and Spam/Promotions folder).'});
    }
    if(a==='reset-password'){
      const rawTok=String(b.token||'').trim(),pw=String(b.password||'');
      if(!/^[a-f0-9]{64}$/.test(rawTok))throw Error('Invalid or expired reset link. Please request a new password reset.');
      if(pw.length<10)throw Error('New password must be at least 10 characters');
      const tokHash=await sha(rawTok),now=Date.now();
      const row=await env.DB.prepare('SELECT * FROM vendor_resets WHERE token_hash=? AND used_at IS NULL AND expires_at>?').bind(tokHash,now).first();
      if(!row)throw Error('This password reset link has expired or has already been used. Please request a new one.');
      const sessTok=rand();
      await env.DB.batch([
        env.DB.prepare('UPDATE vendor_resets SET used_at=? WHERE token_hash=?').bind(now,tokHash),
        env.DB.prepare('UPDATE vendors SET password_hash=? WHERE id=?').bind(await hashPw(pw),row.vendor_id),
        env.DB.prepare('DELETE FROM vendor_sessions WHERE vendor_id=?').bind(row.vendor_id),
        env.DB.prepare('INSERT INTO vendor_sessions(token_hash,vendor_id,expires_at) VALUES(?,?,?)').bind(await sha(sessTok),row.vendor_id,now+IDLE_MS)
      ]);
      return json({ok:true},200,{'set-cookie':ck(sessTok,604800)});
    }
    if(a==='password'){
      const v=await vendorOf(c);if(!v)return json({error:'Please log in'},401);
      if(!await checkPw(String(b.current||''),v.password_hash))throw Error('Your current password is incorrect');
      if(String(b.password||'').length<10)throw Error('New password must be at least 10 characters');
      const t=rand();
      await env.DB.batch([
        env.DB.prepare('UPDATE vendors SET password_hash=? WHERE id=?').bind(await hashPw(String(b.password)),v.id),
        env.DB.prepare('DELETE FROM vendor_sessions WHERE vendor_id=?').bind(v.id),
        env.DB.prepare('INSERT INTO vendor_sessions(token_hash,vendor_id,expires_at) VALUES(?,?,?)').bind(await sha(t),v.id,Date.now()+IDLE_MS)
      ]);
      return json({ok:true},200,{'set-cookie':ck(t,604800)});
    }
    if(a==='profile'){
      const v=await vendorOf(c);if(!v)return json({error:'Please log in'},401);
      const loc=str(b.location,2,100,'Business location'),wa=intlPhone(b.whatsapp),phone=intlPhone(b.phone),dnote=str(b.delivery_note??'',0,240,'Delivery note');
      const geo=businessLocation(b),desc=b.description===undefined?v.description:str(b.description,20,600,'Store description');
      let logo=v.logo_key;
      if(b.logo_key&&b.logo_key!==logo){logo=String(b.logo_key);
        if(!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(logo)||!await env.DB.prepare('SELECT 1 x FROM images WHERE key=?').bind(logo).first()||await env.DB.prepare('SELECT 1 x FROM vendor_products WHERE image_key=? OR instr(gallery,?)>0 UNION SELECT 1 FROM products WHERE image_key=?').bind(logo,logo,logo).first())return json({error:'Upload the logo again'},400)}
      await env.DB.prepare('UPDATE vendors SET description=?,logo_key=? WHERE id=?').bind(desc,logo,v.id).run();
      await env.DB.prepare('UPDATE vendors SET location=?,whatsapp=?,phone=?,delivery_note=?,store_state=?,store_city=? WHERE id=?').bind(loc,wa,phone,dnote,geo.state,geo.city,v.id).run();
      return json({ok:true});
    }
    if(a==='logout'){const m=(r.headers.get('cookie')||'').match(/fustech_v=([a-f0-9]{64})/);if(m)await env.DB.prepare('DELETE FROM vendor_sessions WHERE token_hash=?').bind(await sha(m[1])).run();return json({ok:true},200,{'set-cookie':ck('',0)})}
  }catch(e){return json({error:e.message},400)}
  return json({error:'Not found'},404);
}
