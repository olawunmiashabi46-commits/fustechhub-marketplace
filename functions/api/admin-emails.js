import{json,guard}from'../_lib.js';
import{resendLoggedSellerEmail}from'../_email.js';
// Admin-only Email Notification Log & Resend API (`guard` enforces valid admin cookie + same-origin CSRF check).
// Never exposes API keys, reset tokens, or private banking info.

export const onRequestGet=guard(async({request,env})=>{
  const filter=new URL(request.url).searchParams.get('filter')||'all';
  let where='WHERE 1=1';
  if(filter==='failed')where="WHERE l.status='failed'";
  else if(filter==='sent')where="WHERE l.status='sent'";
  else if(filter==='orders')where="WHERE l.email_type IN ('new_vendor_order','order_verification_verified','order_verification_rejected')";
  else if(filter==='sellers')where="WHERE l.email_type IN ('seller_registration_received','seller_approval','seller_rejected','password_reset')";

  const rows=(await env.DB.prepare(`SELECT l.id,l.vendor_id,l.order_id,l.email_type,l.recipient,l.subject,l.provider,l.status,l.error,l.triggered_by,l.created_at,
    v.business_name vendor_name,a.email admin_email
    FROM email_logs l
    LEFT JOIN vendors v ON v.id=l.vendor_id
    LEFT JOIN admins a ON a.id=l.triggered_by
    ${where}
    ORDER BY l.id DESC LIMIT 250`).all()).results;

  const summary=await env.DB.prepare(`SELECT
    COUNT(*) total_count,
    SUM(CASE WHEN status='sent' THEN 1 ELSE 0 END) sent_count,
    SUM(CASE WHEN status='failed' THEN 1 ELSE 0 END) failed_count
    FROM email_logs`).first();

  return json({
    logs:rows.map(r=>({
      ...r,
      order_ref:r.order_id?'FUSTECHHub-V'+String(r.order_id).padStart(4,'0'):null,
      can_resend:r.email_type!=='password_reset'&&Boolean(r.vendor_id)
    })),
    counts:{
      total:Number(summary?.total_count||0),
      sent:Number(summary?.sent_count||0),
      failed:Number(summary?.failed_count||0)
    }
  });
});

export const onRequestPost=guard(async({request,env},adm)=>{
  const b=await request.json(),origin=new URL(request.url).origin;
  const logId=Number(b.log_id);
  if(!logId)throw Error('Invalid email log ID');
  const result=await resendLoggedSellerEmail(env,{logId,adminId:adm.id,origin});
  if(result.cooldown)return json({error:result.error},429);
  return json({ok:result.ok,email:result});
});
