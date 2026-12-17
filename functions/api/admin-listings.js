import{json,guard,str,reservedHits}from'../_lib.js';
import{sendListingDecisionEmail}from'../_email.js';
export const onRequestGet=guard(async({request,env})=>{
  const f=new URL(request.url).searchParams.get('status')||'pending',w=['pending','approved','rejected','removed'].includes(f)?'WHERE p.status=?':'',st=env.DB.prepare(`SELECT p.*,v.business_name vendor,c.name category FROM vendor_products p JOIN vendors v ON v.id=p.vendor_id JOIN market_categories c ON c.id=p.category_id ${w} ORDER BY p.updated_at DESC LIMIT 300`);
  const rows=(await(w?st.bind(f):st).all()).results,terms=(await env.DB.prepare('SELECT term FROM reserved_terms').all()).results.map(x=>x.term);
  return json(rows.map(r=>({...r,hits:reservedHits(r.name+' '+r.description,terms)})));
});
export const onRequestPut=guard(async({request,env},adm)=>{
  const b=await request.json(),id=Number(b.id),origin=new URL(request.url).origin,now=Date.now();
  const p=await env.DB.prepare('SELECT p.id,p.name,p.status,v.id vendor_id,v.full_name,v.business_name,v.email FROM vendor_products p JOIN vendors v ON v.id=p.vendor_id WHERE p.id=?').bind(id).first();
  if(!p)throw Error('Listing not found');
  const vendor={id:p.vendor_id,full_name:p.full_name,business_name:p.business_name,email:p.email};
  if(b.action==='approve'){
    await env.DB.prepare("UPDATE vendor_products SET status='approved',reject_reason=NULL,updated_at=? WHERE id=?").bind(now,id).run();
    if(p.status!=='approved'){
      await sendListingDecisionEmail(env,{vendor,productId:p.id,productName:p.name,decision:'approved',origin,adminId:adm.id});
    }
    return json({ok:true});
  }
  if(b.action==='reject'||b.action==='remove'){
    const reason=str(b.reason,5,300,'Reason'),st=b.action==='reject'?'rejected':'removed';
    await env.DB.prepare('UPDATE vendor_products SET status=?,reject_reason=?,updated_at=? WHERE id=?').bind(st,reason,now,id).run();
    await sendListingDecisionEmail(env,{vendor,productId:p.id,productName:p.name,decision:st,reason,origin,adminId:adm.id});
    return json({ok:true});
  }
  if(b.action==='reclassify'){const c=await env.DB.prepare('SELECT * FROM market_categories WHERE id=?').bind(Number(b.category_id)).first();
    if(!c)throw Error('Choose a category that is open to sellers');
    await env.DB.prepare('UPDATE vendor_products SET category_id=?,updated_at=? WHERE id=?').bind(c.id,now,id).run();return json({ok:true})}
  throw Error('Unknown action');
});
