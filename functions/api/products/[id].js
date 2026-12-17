import{json,guard,cleanProduct}from'../../_lib.js';
const old=(c)=>c.env.DB.prepare('SELECT * FROM products WHERE id=?').bind(Number(c.params.id)).first();
export const onRequestPut=guard(async c=>{
  const o=await old(c);if(!o)return json({error:'Not found'},404);
  const p=await cleanProduct(await c.request.json(),c.env);
  await c.env.DB.prepare('UPDATE products SET name=?,description=?,price=?,quantity=?,category_id=?,image_key=?,status=?,featured=?,is_new=?,best_seller=? WHERE id=?')
    .bind(p.name,p.description,p.price,p.quantity,p.category_id,p.image_key,p.status,p.featured,p.is_new,p.best_seller,o.id).run();
  if(o.image_key&&o.image_key!==p.image_key)await c.env.DB.prepare('DELETE FROM images WHERE key=?').bind(o.image_key).run();
  return json({ok:true});
});
export const onRequestDelete=guard(async c=>{
  const o=await old(c);if(!o)return json({error:'Not found'},404);
  await c.env.DB.prepare('DELETE FROM products WHERE id=?').bind(o.id).run();
  if(o.image_key)await c.env.DB.prepare('DELETE FROM images WHERE key=?').bind(o.image_key).run();
  return json({ok:true});
});
