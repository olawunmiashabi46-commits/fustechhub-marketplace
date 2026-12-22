import{json,guard,str,vendorFeeInfo}from'../_lib.js';
import{sendSellerApprovalEmail,sendSellerRejectionEmail,buildSellerApprovalEmail}from'../_email.js';
const LIMIT=1000000000;
export const onRequestGet=guard(async({request,env})=>{
  const u=new URL(request.url);
  if(u.searchParams.get('preview_email')){
    const vid=Number(u.searchParams.get('preview_email'));
    const v=await env.DB.prepare('SELECT id,full_name,business_name,email,status,founding,founding_no,approval_email_status,approval_email_sent_at,approval_email_error,approval_email_attempts FROM vendors WHERE id=?').bind(vid).first();
    if(!v)throw Error('Vendor not found');
    const logs=(await env.DB.prepare('SELECT id,provider,status,message_id,error,created_at FROM email_logs WHERE vendor_id=? ORDER BY id DESC LIMIT 10').bind(vid).all()).results;
    return json({vendor:v,email:buildSellerApprovalEmail(v,u.origin),logs});
  }
  const rows=(await env.DB.prepare(`SELECT v.id,v.full_name,v.business_name,v.email,v.phone,v.whatsapp,v.description,v.location,v.delivery_note,
    v.bank_name,v.account_number,v.account_name,v.status,v.founding,v.founding_no,v.flags,v.reject_reason,v.created_at,
    v.verification_status,v.fee_due_at,v.fee_paid_at,v.approval_email_status,v.approval_email_sent_at,v.approval_email_error,v.approval_email_attempts,c.name category,
    (SELECT COUNT(*) FROM vendor_orders vo WHERE vo.vendor_id=v.id AND vo.status='done' AND vo.verification_status='verified' AND vo.verified_by IS NOT NULL) verified_orders,
    (SELECT COUNT(*) FROM vendor_orders vo WHERE vo.vendor_id=v.id AND vo.status='delivered' AND vo.verification_status='pending_verification') pending_verif_orders
    FROM vendors v JOIN market_categories c ON c.id=v.category_id ORDER BY v.id DESC LIMIT 500`).all()).results;
  const vendors=rows.map(v=>({...v,successful_orders:Number(v.verified_orders||0),fee:vendorFeeInfo(v,v.verified_orders)}));
  const used=(await env.DB.prepare('SELECT COUNT(*) n FROM vendors WHERE founding=1').first()).n;
  return json({vendors,founding:{used,limit:LIMIT}});
});
export const onRequestPut=guard(async({request,env},adm)=>{
  const b=await request.json(),id=Number(b.id),now=Date.now(),origin=new URL(request.url).origin;
  const v=await env.DB.prepare('SELECT id,full_name,business_name,email,status,founding,fee_paid_at,approval_email_status FROM vendors WHERE id=?').bind(id).first();
  if(!v)throw Error('Vendor not found');
  if(b.action==='approve'){
    if(!['pending','rejected'].includes(v.status))throw Error('Only pending or rejected applications can be approved');
    const prevStatus=v.status;
    const r=await env.DB.prepare("UPDATE vendors SET status='approved',founding=1,founding_no=(SELECT COALESCE(MAX(founding_no),0)+1 FROM vendors WHERE founding=1),decided_at=?,reject_reason=NULL WHERE id=? AND status IN ('pending','rejected') AND (SELECT COUNT(*) FROM vendors WHERE founding=1)<?").bind(now,id,LIMIT).run();
    if(!r.meta.changes){await env.DB.prepare("UPDATE vendors SET status='awaiting_terms' WHERE id=? AND status='pending'").bind(id).run();throw Error('All '+LIMIT+' founding spaces are taken. This application is now marked "awaiting future registration terms".')}
    // Automatically send seller approval email once approval is saved in DB (if not already sent).
    // Email failure never rolls back or cancels the seller's approval.
    let emailResult={ok:false,skipped:true};
    if(prevStatus==='pending'||v.approval_email_status!=='sent'){
      emailResult=await sendSellerApprovalEmail(env,{vendorId:id,adminId:adm.id,origin});
    }
    return json({ok:true,email:emailResult});
  }
  if(b.action==='retry_approval_email'){
    if(v.status!=='approved')throw Error('Approval email can only be sent to an approved vendor');
    if(v.approval_email_status==='sent')throw Error('Approval email has already been sent to this seller');
    const emailResult=await sendSellerApprovalEmail(env,{vendorId:id,adminId:adm.id,origin});
    return json({ok:true,email:emailResult});
  }
  if(b.action==='resend_approval_email'){
    if(v.status!=='approved')throw Error('Approval email can only be resent to an approved vendor');
    const emailResult=await sendSellerApprovalEmail(env,{vendorId:id,adminId:adm.id,origin,force:true});
    return json({ok:true,email:emailResult});
  }
  if(b.action==='reject'){
    if(!['pending','awaiting_terms'].includes(v.status))throw Error('Only pending applications can be rejected. Use Suspend for approved vendors.');
    const reason=str(b.reason,5,300,'Reason');
    await env.DB.prepare("UPDATE vendors SET status='rejected',reject_reason=?,decided_at=? WHERE id=?").bind(reason,now,id).run();
    const emailResult=await sendSellerRejectionEmail(env,{vendor:v,reason,origin,adminId:adm.id});
    return json({ok:true,email:emailResult});
  }
  if(b.action==='suspend'){if(v.status!=='approved')throw Error('Only approved vendors can be suspended');
    await env.DB.prepare("UPDATE vendors SET status='suspended',reject_reason=?,decided_at=? WHERE id=?").bind(str(b.reason,5,300,'Reason'),now,id).run();return json({ok:true})}
  if(b.action==='reactivate'){if(v.status!=='approved'&&v.status!=='suspended')throw Error('Only suspended vendors can be reactivated');
    if(v.status!=='suspended')throw Error('Only suspended vendors can be reactivated');
    await env.DB.prepare("UPDATE vendors SET status='approved',reject_reason=NULL,decided_at=? WHERE id=?").bind(now,id).run();return json({ok:true})}
  if(b.action==='mark_fee_paid'){
    if(!v.founding)throw Error('Only Founding Vendors have the ₦5,000 registration fee milestone');
    if(v.fee_paid_at)throw Error('Registration fee is already marked as paid');
    await env.DB.prepare('UPDATE vendors SET fee_paid_at=?,fee_verified_by=? WHERE id=?').bind(now,adm.id,id).run();
    return json({ok:true});
  }
  if(b.action==='delete'){
    const imgs=(await env.DB.prepare('SELECT DISTINCT image_key FROM vendor_products WHERE vendor_id=? AND image_key IS NOT NULL').bind(id).all()).results.map(x=>x.image_key).filter(Boolean);
    const stmts=[
      env.DB.prepare('DELETE FROM vendor_sessions WHERE vendor_id=?').bind(id),
      env.DB.prepare('DELETE FROM vendor_orders WHERE vendor_id=?').bind(id),
      env.DB.prepare('DELETE FROM vendor_products WHERE vendor_id=?').bind(id),
      env.DB.prepare('DELETE FROM email_logs WHERE vendor_id=?').bind(id),
      env.DB.prepare('DELETE FROM vendors WHERE id=?').bind(id)
    ];
    for(const k of imgs){
      stmts.push(env.DB.prepare('DELETE FROM images WHERE key=? AND NOT EXISTS(SELECT 1 FROM products WHERE image_key=?) AND NOT EXISTS(SELECT 1 FROM vendor_products WHERE image_key=? AND vendor_id!=?)').bind(k,k,k,id));
    }
    await env.DB.batch(stmts);
    // Keep Founding Vendor numbering contiguous (1..N) after deleting a test/removed vendor
    if(v.founding){
      const rem=(await env.DB.prepare('SELECT id FROM vendors WHERE founding=1 ORDER BY COALESCE(decided_at,created_at) ASC, id ASC').all()).results;
      if(rem.length){
        await env.DB.batch(rem.map((rv,idx)=>env.DB.prepare('UPDATE vendors SET founding_no=? WHERE id=?').bind(idx+1,rv.id)));
      }
    }
    return json({ok:true,deleted:true});
  }
  throw Error('Unknown action');
});
