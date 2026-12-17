import{json,guard,str,FEE_THRESHOLD,FEE_WINDOW_MS}from'../_lib.js';
import{sendSellerOrderStatusEmail}from'../_email.js';
// FUSTECHHub Admin-Only Order Verification API (`guard` enforces valid server-side admin session + CSRF origin check).
// Sellers (fustech_v cookies) have ZERO access to this endpoint.

export const onRequestGet=guard(async({request,env})=>{
  const filter=new URL(request.url).searchParams.get('filter')||'pending';
  let where="WHERE o.status='delivered' AND o.verification_status='pending_verification'";
  if(filter==='verified')where="WHERE o.verification_status='verified' AND o.status='done'";
  else if(filter==='rejected')where="WHERE o.verification_status='rejected'";
  else if(filter==='all_vendor')where="WHERE 1=1";

  const rows=(await env.DB.prepare(`SELECT o.*,v.business_name vendor_name,v.full_name vendor_owner,v.whatsapp vendor_whatsapp,v.founding,v.founding_no,v.fee_due_at,v.fee_paid_at,a.email verified_by_email,
    (SELECT COUNT(*) FROM vendor_orders vo2 WHERE vo2.vendor_id=o.vendor_id AND vo2.status='done' AND vo2.verification_status='verified' AND vo2.verified_by IS NOT NULL) vendor_verified_orders
    FROM vendor_orders o
    JOIN vendors v ON v.id=o.vendor_id
    LEFT JOIN admins a ON a.id=o.verified_by
    ${where}
    ORDER BY COALESCE(o.delivered_at,o.created_at) DESC, o.id DESC LIMIT 300`).all()).results;

  const summary=await env.DB.prepare(`SELECT
    SUM(CASE WHEN status='delivered' AND verification_status='pending_verification' THEN 1 ELSE 0 END) pending_count,
    SUM(CASE WHEN status='done' AND verification_status='verified' AND verified_by IS NOT NULL THEN 1 ELSE 0 END) verified_count,
    SUM(CASE WHEN verification_status='rejected' THEN 1 ELSE 0 END) rejected_count
    FROM vendor_orders`).first();

  return json({
    orders:rows,
    counts:{
      pending:Number(summary?.pending_count||0),
      verified:Number(summary?.verified_count||0),
      rejected:Number(summary?.rejected_count||0)
    }
  });
});

export const onRequestPut=guard(async({request,env},adm)=>{
  const b=await request.json(),id=Number(b.id),act=String(b.action||''),now=Date.now(),origin=new URL(request.url).origin;
  const o=await env.DB.prepare('SELECT o.id,o.vendor_id,o.status,o.verification_status,v.full_name,v.business_name,v.email,v.founding FROM vendor_orders o JOIN vendors v ON v.id=o.vendor_id WHERE o.id=?').bind(id).first();
  if(!o)throw Error('Vendor order not found');
  const vendor={id:o.vendor_id,full_name:o.full_name,business_name:o.business_name,email:o.email};

  if(act==='verify_done'){
    if(o.verification_status==='verified'||o.status==='done'){
      throw Error('This order has already been verified and counted. Duplicate verification is blocked.');
    }
    if(o.status!=='delivered'||o.verification_status!=='pending_verification'){
      throw Error('Only orders marked as Delivered and awaiting verification can be marked as Done.');
    }

    // 1. Atomic conditional UPDATE: transitions pending_verification -> verified + status='done' ONLY ONCE.
    //    If two admins or double-clicks race simultaneously, only the first gets meta.changes === 1.
    const upd=await env.DB.prepare(
      "UPDATE vendor_orders SET status='done',verification_status='verified',verified_by=?,verified_at=?,verification_reject_reason=NULL WHERE id=? AND status='delivered' AND verification_status='pending_verification'"
    ).bind(adm.id,now,id).run();

    if(!upd.meta.changes){
      throw Error('Order was already verified or is no longer awaiting verification.');
    }

    // 2. Recompute exact authoritative count of admin-verified orders from vendor_orders (tamper-proof)
    const cntRow=await env.DB.prepare(
      "SELECT COUNT(*) n FROM vendor_orders WHERE vendor_id=? AND status='done' AND verification_status='verified' AND verified_by IS NOT NULL"
    ).bind(o.vendor_id).first();
    const verifiedCount=Number(cntRow?.n||0);

    // 3. Sync cached successful_orders and, if Founding Vendor just reached the 6-order threshold and fee_due_at isn't set yet, start the 7-day ₦5,000 fee window!
    await env.DB.prepare(
      'UPDATE vendors SET successful_orders=?, fee_due_at=CASE WHEN founding=1 AND fee_paid_at IS NULL AND fee_due_at IS NULL AND ?>=? THEN ? ELSE fee_due_at END WHERE id=?'
    ).bind(verifiedCount,verifiedCount,FEE_THRESHOLD,now+FEE_WINDOW_MS,o.vendor_id).run();

    // 4. Notify seller via email (non-blocking: email failure never rolls back order verification)
    const emailResult=await sendSellerOrderStatusEmail(env,{
      vendor,orderId:id,orderNo:'FUSTECHHub-V'+String(id).padStart(4,'0'),
      decision:'verified',verifiedOrders:verifiedCount,founding:o.founding,origin,adminId:adm.id
    });

    return json({
      ok:true,
      order_id:id,
      status:'done',
      verification_status:'verified',
      verified_by_email:adm.email,
      verified_at:now,
      vendor_successful_orders:verifiedCount,
      email:emailResult
    });
  }

  if(act==='reject_verification'){
    if(o.verification_status==='verified'||o.status==='done'){
      throw Error('Verified completed orders cannot be rejected.');
    }
    if(o.status!=='delivered'||o.verification_status!=='pending_verification'){
      throw Error('Only orders currently awaiting verification can be rejected.');
    }
    const reason=str(b.reason,5,300,'Rejection reason');
    const upd=await env.DB.prepare(
      "UPDATE vendor_orders SET verification_status='rejected',verification_reject_reason=?,verified_by=?,verified_at=? WHERE id=? AND status='delivered' AND verification_status='pending_verification'"
    ).bind(reason,adm.id,now,id).run();
    if(!upd.meta.changes)throw Error('Could not reject verification — order state changed.');

    // Recompute authoritative count to guarantee rejected order never counts
    const cntRow=await env.DB.prepare(
      "SELECT COUNT(*) n FROM vendor_orders WHERE vendor_id=? AND status='done' AND verification_status='verified' AND verified_by IS NOT NULL"
    ).bind(o.vendor_id).first();
    const verifiedCount=Number(cntRow?.n||0);
    await env.DB.prepare('UPDATE vendors SET successful_orders=? WHERE id=?').bind(verifiedCount,o.vendor_id).run();

    const emailResult=await sendSellerOrderStatusEmail(env,{
      vendor,orderId:id,orderNo:'FUSTECHHub-V'+String(id).padStart(4,'0'),
      decision:'rejected',reason,verifiedOrders:verifiedCount,founding:o.founding,origin,adminId:adm.id
    });

    return json({
      ok:true,
      order_id:id,
      status:'delivered',
      verification_status:'rejected',
      reason,
      vendor_successful_orders:verifiedCount,
      email:emailResult
    });
  }

  throw Error('Unknown verification action');
});
