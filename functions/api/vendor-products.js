import{json,vguard,listingCheck}from'../_lib.js';
import{notifyAdmins}from'../_email.js';
const extras=(v,b)=>{const kind=['digital','course'].includes(b.kind)?b.kind:'physical';
  if(kind!=='physical'&&v.vendor_type==='business')throw Error('Business vendors can list physical products only');
  const details=String(b.details||'').trim().slice(0,3000),link=kind==='physical'?'':String(b.access_link||'').trim().slice(0,500);
  if(kind!=='physical'){if(details.length<20)throw Error('Describe what the buyer receives');if(!/^https:\/\/\S+$/.test(link))throw Error('Add a secure https access link');b.unlimited=true}
  const phys=kind==='physical',discount=phys?Math.floor(Number(b.discount_price)||0):0;
  if(discount<0||(discount&&discount>=Number(b.price)))throw Error('Discount price must be lower than the price');
  const gallery=Array.isArray(b.gallery)?b.gallery.slice(0,4):[];
  return{kind,details,link,discount,condition:b.item_condition==='used'?'used':'new',delivery:Number(b.delivery??0)?1:0,pickup:Number(b.pickup??1)?1:0,place:String(b.pickup_location||'').trim().slice(0,200),gallery:JSON.stringify(gallery)}};
// every photo must exist and must not belong to someone else's listing
async function photos(env,v,keys){for(const k of keys){if(!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(k)||!await env.DB.prepare('SELECT 1 x FROM images WHERE key=?').bind(k).first()
  ||await env.DB.prepare('SELECT 1 x FROM vendor_products WHERE vendor_id!=? AND (image_key=? OR instr(gallery,?)>0) UNION SELECT 1 FROM products WHERE image_key=?').bind(v.id,k,k,k).first())throw Error('Photo not found. Please upload it again')}}
const save=(env,id,x)=>env.DB.prepare('UPDATE vendor_products SET kind=?,details=?,access_link=?,discount_price=?,item_condition=?,delivery=?,pickup=?,pickup_location=?,gallery=? WHERE id=?').bind(x.kind,x.details,x.link,x.discount,x.condition,x.delivery,x.pickup,x.place,x.gallery,id).run();
const own=(env,id,v)=>env.DB.prepare('SELECT * FROM vendor_products WHERE id=? AND vendor_id=?').bind(Number(id),v.id).first();
const limitOf=async env=>{const x=(await env.DB.prepare("SELECT value FROM settings WHERE key='vendor_product_limit'").first())?.value;return Number(x)>0?Number(x):30};
export const onRequestGet=vguard(async({env},v)=>json({limit:await limitOf(env),products:(await env.DB.prepare('SELECT * FROM vendor_products WHERE vendor_id=? ORDER BY id DESC').bind(v.id).all()).results}));
export const onRequestPost=vguard(async({request,env},v)=>{
  const b=await request.json(),lim=await limitOf(env);
  if((await env.DB.prepare('SELECT COUNT(*) n FROM vendor_products WHERE vendor_id=?').bind(v.id).first()).n>=lim)throw Error(`You have reached the limit of ${lim} products. Delete one or contact FUSTECHHub.`);
  const x=extras(v,b),p=await listingCheck(env,v,b),now=Date.now();
  await photos(env,v,[p.image_key,...JSON.parse(x.gallery)]);
  const r=await env.DB.prepare('INSERT INTO vendor_products(vendor_id,name,description,price,quantity,image_key,category_id,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(v.id,p.name,p.description,p.price,p.quantity,p.image_key,p.category_id,'pending',now,now).run();
  await save(env,r.meta.last_row_id,x);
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
  for(const k of ['item_condition','discount_price','delivery','pickup','pickup_location'])b[k]??=o[k];
  b.gallery??=JSON.parse(o.gallery);b.kind??=o.kind;b.details??=o.details;b.access_link??=o.access_link;
  const x=extras(v,b),p=await listingCheck(env,v,b);
  // changing what customers would see (name, text, photo) sends it back for FUSTECHHub review; price and stock changes do not
  await photos(env,v,[p.image_key,...JSON.parse(x.gallery)]);
  const changed=o.item_condition!==x.condition||o.gallery!==x.gallery||o.pickup_location!==x.place||o.kind!==x.kind||o.details!==x.details||o.access_link!==x.link||o.category_id!==p.category_id||o.name!==p.name||o.description!==p.description||o.image_key!==p.image_key,status=(changed||o.status==='rejected')?'pending':o.status;
  await env.DB.prepare('UPDATE vendor_products SET name=?,description=?,price=?,quantity=?,image_key=?,category_id=?,status=?,reject_reason=?,updated_at=? WHERE id=?').bind(p.name,p.description,p.price,p.quantity,p.image_key,p.category_id,status,status==='pending'?null:o.reject_reason,Date.now(),o.id).run();
  if(o.image_key!==p.image_key)await env.DB.prepare('DELETE FROM images WHERE key=?').bind(o.image_key).run();
  await save(env,o.id,x);
  for(const k of JSON.parse(o.gallery))if(!x.gallery.includes(k)&&k!==p.image_key)await env.DB.prepare('DELETE FROM images WHERE key=?').bind(k).run();
  return json({ok:true,status});
});
export const onRequestDelete=vguard(async({request,env},v)=>{
  const o=await own(env,new URL(request.url).searchParams.get('id'),v);if(!o)throw Error('Product not found');
  await env.DB.batch([env.DB.prepare('DELETE FROM vendor_products WHERE id=?').bind(o.id),env.DB.prepare('DELETE FROM images WHERE key=?').bind(o.image_key),...JSON.parse(o.gallery).map(k=>env.DB.prepare('DELETE FROM images WHERE key=?').bind(k))]);
  return json({ok:true});
});
