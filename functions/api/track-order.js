import{json,intlPhone,clientKey,checkRateLimit,recordAuthResult}from'../_lib.js';
// Public Order Tracking: requires matching BOTH exact Order No (FUSTECHHub-0001 or FUSTECHHub-V0001) AND customer phone number
export const onRequestPost=async({request,env})=>{
  if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Bad origin'},403);
  try{
    const b=await request.json().catch(()=>({}));
    const rawCode=String(b.order_no||'').trim().toUpperCase().replace(/\s+/g,'');
    const rlKey=clientKey(request,'track',rawCode);
    const rl=await checkRateLimit(env,rlKey,10,900000);
    if(!rl.ok)return json({error:rl.error},429);

    const normPhone=intlPhone(b.phone);
    const m=rawCode.match(/^FUSTECHHub-(V?)0*([1-9]\d*)$/);
    if(!m){
      await recordAuthResult(env,rlKey,false,10,900000);
      throw Error('Enter a valid FUSTECHHub Order ID (for example: FUSTECHHub-0001 or FUSTECHHub-V0001)');
    }
    const isVendor=m[1]==='V',id=Number(m[2]),origin=new URL(request.url).origin;

    if(isVendor){
      const o=await env.DB.prepare(`SELECT vo.*,v.business_name,v.whatsapp,v.bank_name,v.account_number,v.account_name
        FROM vendor_orders vo JOIN vendors v ON v.id=vo.vendor_id WHERE vo.id=?`).bind(id).first();
      const oPhone=o?String(o.phone||'').replace(/\D/g,'').replace(/^0/,'234'):'';
      if(!o||oPhone!==normPhone){
        await recordAuthResult(env,rlKey,false,10,900000);
        throw Error('No order found matching that Order ID and phone number.');
      }
      await recordAuthResult(env,rlKey,true);
      const stepMap={new:1,accepted:2,paid:3,delivered:4,done:5,rejected:0};
      return json({
        order_no:'FUSTECHHub-V'+String(o.id).padStart(4,'0'),
        seller_type:'vendor',
        seller_name:o.business_name,
        seller_whatsapp:o.whatsapp,
        bank:{bank_name:o.bank_name,account_number:o.account_number,account_name:o.account_name},
        customer_name:o.customer_name,
        zone:o.zone,
        items:JSON.parse(o.items||'[]'),
        subtotal:o.subtotal,
        delivery_fee:o.delivery_fee,
        total:o.total,
        status:o.status,
        verification_status:o.verification_status,
        step:stepMap[o.status]??1,
        reject_reason:o.reject_reason||null,
        created_at:o.created_at,
        paid_at:o.paid_at,
        delivered_at:o.delivered_at,
        verified_at:o.verified_at,
        receipt_url:`${origin}/receipt.html?vid=${o.id}&t=${o.token}`
      });
    }else{
      const o=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(id).first();
      const oPhone=o?String(o.phone||'').replace(/\D/g,'').replace(/^0/,'234'):'';
      if(!o||oPhone!==normPhone){
        await recordAuthResult(env,rlKey,false,10,900000);
        throw Error('No order found matching that Order ID and phone number.');
      }
      await recordAuthResult(env,rlKey,true);
      const w=(await env.DB.prepare("SELECT value FROM settings WHERE key='whatsapp_number'").first())?.value||'';
      const stepMap={new:1,paid:3,done:5};
      return json({
        order_no:'FUSTECHHub-'+String(o.id).padStart(4,'0'),
        seller_type:'wumi',
        seller_name:'FUSTECHHub',
        seller_whatsapp:w,
        bank:null,
        customer_name:o.customer_name,
        zone:o.zone||o.location,
        items:JSON.parse(o.items||'[]'),
        subtotal:o.subtotal||o.total,
        delivery_fee:o.delivery_fee,
        total:o.total,
        status:o.status||'new',
        verification_status:o.status==='done'?'verified':'none',
        step:stepMap[o.status||'new']??1,
        created_at:o.created_at,
        receipt_url:o.token?`${origin}/receipt.html?id=${o.id}&t=${o.token}`:null
      });
    }
  }catch(e){return json({error:e.message},400)}
};
