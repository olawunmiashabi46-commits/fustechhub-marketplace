import{json,vguard,listingCheck}from'../_lib.js';
import{notifyAdmins}from'../_email.js';
const own=(env,id,v)=>env.DB.prepare('SELECT * FROM vendor_products WHERE id=? AND vendor_id=?').bind(Number(id),v.id).first();
const limitOf=async env=>{const x=(await env.DB.prepare("SELECT value FROM settings WHERE key='vendor_product_limit'").first())?.value;return Number(x)>0?Number(x):30};
export const onRequestGet=vguard(async({env},v)=>json({limit:await limitOf(env),products:(await env.DB.prepare('SELECT * FROM vendor_products WHERE vendor_id=? ORDER BY id DESC').bind(v.id).all()).results}));
export const onRequestPost=vguard(async({request,env},v)=>{
  const b=await request.json(),lim=await limitOf(env);
  if((await env.DB.prepare('SELECT COUNT(*) n FROM vendor_products WHERE vendor_id=?').bind(v.id).first()).n>=lim)throw Error(`You have reached the limit of ${lim} products. Delete one or contact FUSTECHHub.`);
  const p=await listingCheck(env,v,b),now=Date.now();
  const r=await env.DB.prepare('INSERT INTO vendor_products(vendor_id,name,description,price,quantity,image_key,category_id,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(v.id,p.name,p.description,p.price,p.quantity,p.image_key,p.category_id,'pending',now,now).run();
  await notifyAdmins(env,{
    subject:`New Seller Product Submitted: ${p.name}`,
    badge:'Listing Review Needed',
    lines:[`${v.business_name} submitted a new product for FUSTECHHub quality review:`, `Product: ${p.name} (₦${Number(p.price).toLocaleString('en-NG')})`, `Category: ${v.category}`],
    ctaLabel:'Review in Admin Listings',
    origin:new URL(request.url).origin
  });
  return json({id:r.meta.last_row_id},201);
});
export const onRequestPut=vguard(async({request,env},v)=>{
  const b=await request.json(),o=await own(env,b.id,v);if(!o)throw Error('Product not found');
  if(b.action==='available'){await env.DB.prepare('UPDATE vendor_products SET available=?,updated_at=? WHERE id=?').bind(b.value?1:0,Date.now(),o.id).run();return json({ok:true})}
  if(b.action==='active'){await env.DB.prepare('UPDATE vendor_products SET active=?,updated_at=? WHERE id=?').bind(b.value?1:0,Date.now(),o.id).run();return json({ok:true})}
  if(o.status==='removed')throw Error('FUSTECHHub removed this listing. Please contact FUSTECHHub.');
  const p=await listingCheck(env,v,b);
  // changing what customers would see (name, text, photo) sends it back for FUSTECHHub review; price and stock changes do not
  const changed=o.category_id!==p.category_id||o.name!==p.name||o.description!==p.description||o.image_key!==p.image_key,status=(changed||o.status==='rejected')?'pending':o.status;
  await env.DB.prepare('UPDATE vendor_products SET name=?,description=?,price=?,quantity=?,image_key=?,category_id=?,status=?,reject_reason=?,updated_at=? WHERE id=?').bind(p.name,p.description,p.price,p.quantity,p.image_key,p.category_id,status,status==='pending'?null:o.reject_reason,Date.now(),o.id).run();
  if(o.image_key!==p.image_key)await env.DB.prepare('DELETE FROM images WHERE key=?').bind(o.image_key).run();
  return json({ok:true,status});
});
export const onRequestDelete=vguard(async({request,env},v)=>{
  const o=await own(env,new URL(request.url).searchParams.get('id'),v);if(!o)throw Error('Product not found');
  await env.DB.batch([env.DB.prepare('DELETE FROM vendor_products WHERE id=?').bind(o.id),env.DB.prepare('DELETE FROM images WHERE key=?').bind(o.image_key)]);
  return json({ok:true});
});
