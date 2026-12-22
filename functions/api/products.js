import{json,guard,cleanProduct,PSQL,FEE_THRESHOLD,storeSlug}from'../_lib.js';
export const onRequestGet=async({env})=>{
  const now=Date.now();
  const settings=Object.fromEntries((await env.DB.prepare("SELECT key,value FROM settings WHERE key IN ('store_state','store_city')").all()).results.map(r=>[r.key,r.value]));
  const wumi=(await env.DB.prepare(PSQL+' ORDER BY p.id DESC').all()).results.map(p=>({...p,seller_type:'wumi',seller_name:'FUSTECHHub',seller_slug:'wumi',seller_state:settings.store_state||'',seller_city:settings.store_city||'',seller_location:[settings.store_city,settings.store_state].filter(Boolean).join(', ')}));
  let vprods=[];
  try{
    const rows=(await env.DB.prepare(`SELECT vp.id,vp.vendor_id,vp.name,vp.description,vp.price,vp.quantity,vp.available,vp.image_key,vp.created_at,vp.featured,vp.featured_priority,vp.kind,vp.details,vp.discount_price,vp.item_condition,vp.delivery,vp.pickup,vp.pickup_location,vp.gallery,v.vendor_type,v.logo_key,
      mc.name category,mc.slug category_slug,v.business_name seller_name,v.description seller_bio,v.location seller_location,v.store_state seller_state,v.store_city seller_city,v.delivery_note seller_delivery_note,
      v.verification_status,v.founding,v.founding_no,v.fee_due_at,v.fee_paid_at,
      (SELECT COUNT(*) FROM vendor_orders vo WHERE vo.vendor_id=v.id AND vo.status='done' AND vo.verification_status='verified' AND vo.verified_by IS NOT NULL) verified_cnt
      FROM vendor_products vp
      JOIN vendors v ON v.id=vp.vendor_id
      JOIN market_categories mc ON mc.id=vp.category_id
      WHERE vp.status='approved' AND vp.active=1 AND v.status='approved' AND mc.active=1
      ORDER BY vp.featured_priority DESC,vp.id DESC`).all()).results;
    vprods=rows.map(r=>{
      const overdue=!!(r.founding&&!r.fee_paid_at&&Number(r.verified_cnt)>=FEE_THRESHOLD&&r.fee_due_at&&now>r.fee_due_at);
      const isAvail=r.available&&r.quantity!==0&&!overdue;
      return{
        id:'vp-'+r.id,raw_id:r.id,vendor_id:r.vendor_id,seller_type:'vendor',
        seller_name:r.seller_name,seller_slug:storeSlug(r.seller_name,r.vendor_id),seller_bio:r.seller_bio||'',
        seller_state:r.seller_state,seller_city:r.seller_city,seller_location:[r.seller_city,r.seller_state].filter(Boolean).join(', ')||r.seller_location,seller_delivery_note:r.seller_delivery_note||'',
        seller_verified:r.verification_status==='verified',seller_founding:r.founding?Number(r.founding_no||1):0,
        seller_logo:r.logo_key,seller_kind:r.vendor_type,kind:r.kind,details:r.details,name:r.name,description:r.description,price:r.discount_price||r.price,was:r.discount_price?r.price:0,item_condition:r.item_condition,delivery:r.delivery,pickup:r.pickup,pickup_location:r.pickup_location,gallery:JSON.parse(r.gallery),quantity:r.quantity,
        category_id:'mc-'+r.category_slug,category:r.category,category_slug:r.category_slug,collection:({jewellery:'jewels','food-snacks':'bites'}[r.category_slug]||r.category_slug),
        image_key:r.image_key,status:isAvail?'available':'sold_out',temporarily_unavailable:overdue?1:0,
        featured:r.featured,is_new:0,best_seller:0,created_at:r.created_at
      };
    });
  }catch{}
  return json(wumi.concat(vprods),200,{'cache-control':'no-cache'});
};
export const onRequestPost=guard(async({request,env})=>{
  const p=await cleanProduct(await request.json(),env);
  const r=await env.DB.prepare('INSERT INTO products(name,description,price,quantity,category_id,image_key,status,featured,is_new,best_seller,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .bind(p.name,p.description,p.price,p.quantity,p.category_id,p.image_key,p.status,p.featured,p.is_new,p.best_seller,Date.now()).run();
  return json({id:r.meta.last_row_id},201);
});
