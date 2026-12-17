import{json,vguard,str,vendorStats,vendorFeeInfo}from'../_lib.js';
import{notifyAdmins}from'../_email.js';
// Seller Order Management API (Vendor-scoped via vguard)
// SECURITY: Vendors can ONLY set status to: 'accepted', 'rejected', 'paid', or 'delivered'.
// Vendors can NEVER set status='done', verification_status='verified', verified_by, or successful_orders.

export const onRequestGet=vguard(async({env},v)=>{
  const orders=(await env.DB.prepare('SELECT id,customer_name,phone,address,zone,items,subtotal,delivery_fee,total,status,reject_reason,token,created_at,accepted_at,paid_at,delivered_at,verification_status,verified_at,verification_reject_reason FROM vendor_orders WHERE vendor_id=? ORDER BY id DESC LIMIT 300').bind(v.id).all()).results;
  const counts=await vendorStats(env,v.id);
  const fee=vendorFeeInfo(v,counts.verified_successful);
  return json({orders,counts,fee});
});

export const onRequestPut=vguard(async({request,env},v)=>{
  const b=await request.json(),id=Number(b.id),act=String(b.action||''),now=Date.now();
  // Explicit security block if anyone attempts admin verification or order count manipulation from the vendor endpoint
  if(['done','complete','completed','verify','verified'].includes(act.toLowerCase())||b.verification_status!==undefined||b.successful_orders!==undefined){
    return json({error:'Forbidden: Only an authorized FUSTECHHub administrator can verify and complete orders.'},403);
  }
  const o=await env.DB.prepare('SELECT * FROM vendor_orders WHERE id=? AND vendor_id=?').bind(id,v.id).first();
  if(!o)throw Error('Order not found');
  if(o.verification_status==='verified'||o.status==='done')throw Error('This order has already been verified and completed by FUSTECHHub.');

  if(act==='accept'){
    if(o.status!=='new')throw Error('Only new orders can be accepted');
    await env.DB.prepare("UPDATE vendor_orders SET status='accepted',accepted_at=? WHERE id=? AND vendor_id=?").bind(now,id,v.id).run();
    return json({ok:true,status:'accepted'});
  }
  if(act==='reject'){
    if(!['new','accepted'].includes(o.status))throw Error('Paid or delivered orders cannot be rejected here. Contact FUSTECHHub if there is a dispute.');
    const reason=str(b.reason,5,300,'Rejection reason');
    await env.DB.prepare("UPDATE vendor_orders SET status='rejected',reject_reason=?,verification_status='none' WHERE id=? AND vendor_id=?").bind(reason,id,v.id).run();
    return json({ok:true,status:'rejected'});
  }
  if(act==='paid'){
    if(!['new','accepted'].includes(o.status))throw Error('Payment can only be recorded on new or accepted orders');
    const st=[env.DB.prepare("UPDATE vendor_orders SET status='paid',accepted_at=COALESCE(accepted_at,?),paid_at=? WHERE id=? AND vendor_id=?").bind(now,now,id,v.id)];
    const short=[];
    // Reduce finite stock once when vendor confirms payment received in bank account
    for(const i of JSON.parse(o.items)){
      const vpId=Number(String(i.id||'').replace(/^vp-/,''));
      if(!vpId)continue;
      const p=await env.DB.prepare('SELECT id,name,quantity FROM vendor_products WHERE id=? AND vendor_id=?').bind(vpId,v.id).first();
      if(!p||p.quantity<0)continue;
      if(p.quantity===0||i.qty>p.quantity)short.push(p.name);
      if(p.quantity>0)st.push(env.DB.prepare('UPDATE vendor_products SET quantity=MAX(quantity-?,0),available=CASE WHEN quantity-?<=0 THEN 0 ELSE available END,updated_at=? WHERE id=? AND vendor_id=? AND quantity>0').bind(i.qty,i.qty,now,p.id,v.id));
    }
    await env.DB.batch(st);
    return json({ok:true,status:'paid',short});
  }
  if(act==='delivered'){
    if(!['paid','accepted','delivered'].includes(o.status))throw Error('Confirm customer payment or accept the order before marking it as delivered.');
    // Allow re-submitting for verification ONLY if admin previously rejected verification (so vendor can fix proof/issue), never if already verified
    if(o.status==='delivered'&&o.verification_status==='pending_verification')throw Error('This order is already marked as delivered and awaiting FUSTECHHub admin verification.');
    await env.DB.prepare("UPDATE vendor_orders SET status='delivered',delivered_at=?,verification_status='pending_verification',verification_reject_reason=NULL WHERE id=? AND vendor_id=? AND verification_status!='verified'")
      .bind(now,id,v.id).run();
    await notifyAdmins(env,{
      subject:`Order FUSTECHHub-V${String(id).padStart(4,'0')} Marked Delivered — Verify Completion`,
      badge:'Order Verification Needed',
      lines:[`Seller "${v.business_name}" marked order FUSTECHHub-V${String(id).padStart(4,'0')} as Delivered.`, `Customer: ${o.customer_name} (${o.phone}) · ₦${Number(o.total).toLocaleString('en-NG')}`, `Review and click Mark as Done in Admin -> Order Verification once confirmed.`],
      ctaLabel:'Open Order Verification',
      origin:new URL(request.url).origin
    });
    return json({ok:true,status:'delivered',verification_status:'pending_verification'});
  }
  throw Error('Invalid order action');
});
