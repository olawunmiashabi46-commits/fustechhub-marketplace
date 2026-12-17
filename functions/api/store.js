import{json,storeSlug}from'../_lib.js';
// Public read-only storefront profile for any approved FUSTECHHub seller (allows visiting #/store/<slug> even before products are uploaded)
export const onRequestGet=async({request,env})=>{
  const raw=String(new URL(request.url).searchParams.get('slug')||'').trim().toLowerCase();
  if(!raw)return json({error:'Store not found'},404);
  const idMatch=raw.match(/(?:^|-)(\d+)$/);
  const rows=(await env.DB.prepare(`SELECT v.id,v.business_name,v.description,v.location,v.store_state,v.store_city,v.delivery_note,v.founding,v.founding_no,c.name category,c.slug category_slug
    FROM vendors v JOIN market_categories c ON c.id=v.category_id WHERE v.status='approved'`).all()).results;
  const hit=rows.find(v=>storeSlug(v.business_name,v.id)===raw||(idMatch&&v.id===Number(idMatch[1]))||v.business_name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')===raw);
  if(!hit)return json({error:'Seller shop not found'},404);
  return json({
    id:hit.id,
    business_name:hit.business_name,
    store_slug:storeSlug(hit.business_name,hit.id),
    description:hit.description||'',
    location:[hit.store_city,hit.store_state].filter(Boolean).join(', ')||hit.location||'',
    delivery_note:hit.delivery_note||'',
    category:hit.category,
    category_slug:hit.category_slug,
    founding:hit.founding?Number(hit.founding_no||1):0
  });
};
