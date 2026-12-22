import{json,guard,str,intlPhone,hashPw}from'../_lib.js';
export const onRequestGet=guard(async({env})=>json((await env.DB.prepare('SELECT * FROM business_profiles').all()).results));
export const onRequestPost=guard(async({request,env})=>{
  try{const b=await request.json(),email=str(b.email,5,120,'Email').toLowerCase(),name=str(b.business_name,2,80,'Business name'),contact=str(b.full_name,2,80,'Contact person'),
    desc=str(b.description,20,600,'Description'),address=str(b.address,3,200,'Address'),hours=str(b.hours,2,100,'Operating hours'),notes=str(b.notes||'',0,600,'Notes'),
    wa=intlPhone(b.whatsapp),password=str(b.password,10,128,'Temporary password');
    if(await env.DB.prepare('SELECT id FROM vendors WHERE email=?').bind(email).first())return json({error:'That email already has a vendor account'},400);
    const r=await env.DB.prepare("INSERT INTO vendors(full_name,business_name,email,phone,description,category_id,location,whatsapp,bank_name,account_number,account_name,password_hash,status,terms_version,terms_accepted_at,created_at,vendor_type) VALUES(?,?,?,?,?,?,?,?,'','','',?,'pending','admin-onboarded',0,?,'business')")
      .bind(contact,name,email,wa,desc,Number(b.category_id),address,wa,await hashPw(password),Date.now()).run();
    await env.DB.prepare('INSERT INTO business_profiles VALUES(?,?,?,?)').bind(r.meta.last_row_id,address,hours,notes).run();
    return json({ok:true},201);
  }catch(e){return json({error:e.message},400)}
});
