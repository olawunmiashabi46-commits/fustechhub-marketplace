import{json,rand}from'../_lib.js';import{buyer}from'../_market.js';
// Starts a WhatsApp enquiry. It is not a confirmed or paid order.
export const onRequestPost=async c=>{const{request,env}=c;
  if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Bad origin'},403);
  try{const b=await request.json(),key=String(b.product_key||''),qty=Number(b.qty);
    if(!Number.isInteger(qty)||qty<1||qty>99)return json({error:'Choose a quantity from 1 to 99'},400);
    const vendor=key.startsWith('vp-');
    const p=vendor
      ?await env.DB.prepare("SELECT vp.name,COALESCE(NULLIF(vp.discount_price,0),vp.price) price,vp.quantity,v.business_name seller,v.whatsapp FROM vendor_products vp JOIN vendors v ON v.id=vp.vendor_id WHERE vp.id=? AND vp.status='approved' AND vp.active=1 AND vp.available=1 AND v.status='approved'").bind(Number(key.slice(3))).first()
      :await env.DB.prepare("SELECT name,price,quantity,'FUSTECHHub' seller,(SELECT value FROM settings WHERE key='whatsapp_number') whatsapp FROM products WHERE id=? AND status='available'").bind(Number(key)).first();
    if(!p||p.quantity===0||!p.whatsapp)return json({error:'This item cannot be ordered right now'},404);
    const ref='FTH-'+String(await rand()).slice(0,10).toUpperCase(),user=await buyer(c);
    if(user)await env.DB.prepare('INSERT INTO enquiries(ref,buyer_id,product_key,quantity,unit_price,created_at) VALUES(?,?,?,?,?,?)').bind(ref,user.id,key,qty,p.price,Date.now()).run();
    const phone=String(p.whatsapp).replace(/\D/g,'').replace(/^0/,'234');
    const text=`Hello ${p.seller}, I want to order.\nRef: ${ref}\nItem: ${p.name}\nQuantity: ${qty}\nUnit price: ₦${Number(p.price).toLocaleString('en-NG')}`;
    return json({url:`https://wa.me/${phone}?text=${encodeURIComponent(text)}`});
  }catch(e){console.error(e);return json({error:'Could not start the order. Try again.'},500)}
};
