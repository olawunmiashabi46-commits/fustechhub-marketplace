import{json}from'../_lib.js';
// Public but protected by a long random token that only the customer (and seller/admin) have.
export const onRequestGet=async({request,env})=>{
  const u=new URL(request.url),vid=Number(u.searchParams.get('vid')),id=Number(u.searchParams.get('id')),t=u.searchParams.get('t')||'';
  if(vid){
    const o=await env.DB.prepare(`SELECT o.id,o.customer_name,o.phone,o.address,o.zone,o.items,o.subtotal,o.delivery_fee,o.total,o.created_at,o.status,o.token,
      v.business_name,v.bank_name,v.account_number,v.account_name,v.whatsapp
      FROM vendor_orders o JOIN vendors v ON v.id=o.vendor_id WHERE o.id=?`).bind(vid).first();
    if(!o||!o.token||o.token!==t)return json({error:'Receipt not found'},404);
    return json({
      seller_type:'vendor',seller_name:o.business_name,seller_whatsapp:o.whatsapp,
      bank:{bank_name:o.bank_name,account_number:o.account_number,account_name:o.account_name},
      no:'FUSTECHHub-V'+String(o.id).padStart(4,'0'),
      date:new Date(o.created_at).toLocaleDateString('en-NG',{timeZone:'Africa/Lagos',day:'numeric',month:'short',year:'numeric'}),
      name:o.customer_name,phone:o.phone,address:o.address,zone:o.zone,items:JSON.parse(o.items),
      subtotal:o.subtotal,fee:o.delivery_fee,total:o.total,status:o.status||'new'
    },200,{'cache-control':'no-store'});
  }
  const o=id?await env.DB.prepare('SELECT id,customer_name,phone,address,zone,items,subtotal,delivery_fee,total,created_at,status,token FROM orders WHERE id=?').bind(id).first():null;
  if(!o||!o.token||o.token!==t)return json({error:'Receipt not found'},404);
  return json({seller_type:'wumi',seller_name:'FUSTECHHub',no:'FUSTECHHub-'+String(o.id).padStart(4,'0'),date:new Date(o.created_at).toLocaleDateString('en-NG',{timeZone:'Africa/Lagos',day:'numeric',month:'short',year:'numeric'}),
    name:o.customer_name,phone:o.phone,address:o.address,zone:o.zone,items:JSON.parse(o.items),subtotal:o.subtotal,fee:o.delivery_fee,total:o.total,status:o.status||'new'},200,{'cache-control':'no-store'});
};
