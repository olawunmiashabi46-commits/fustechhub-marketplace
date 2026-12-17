import{json,guard,str,slug}from'../_lib.js';
const clean=b=>{const name=str(b.name,2,40,'Name'),collection=slug(str(b.collection,2,30,'Collection'));if(!collection)throw Error('Invalid collection');return{name,collection,slug:slug(name)}};
export const onRequestGet=async({env})=>json((await env.DB.prepare('SELECT * FROM categories ORDER BY collection,name').all()).results);
export const onRequestPost=guard(async({request,env})=>{const c=clean(await request.json());
  try{await env.DB.prepare('INSERT INTO categories(name,slug,collection) VALUES(?,?,?)').bind(c.name,c.slug,c.collection).run()}catch{throw Error('That category already exists')}
  return json({ok:true},201)});
export const onRequestPut=guard(async({request,env})=>{const b=await request.json(),c=clean(b);
  try{await env.DB.prepare('UPDATE categories SET name=?,slug=?,collection=? WHERE id=?').bind(c.name,c.slug,c.collection,Number(b.id)).run()}catch{throw Error('That category already exists')}
  return json({ok:true})});
export const onRequestDelete=guard(async({request,env})=>{const id=Number(new URL(request.url).searchParams.get('id'));
  const n=await env.DB.prepare('SELECT COUNT(*) n FROM products WHERE category_id=?').bind(id).first();
  if(n.n)throw Error('Move or delete the '+n.n+' product(s) in this category first');
  await env.DB.prepare('DELETE FROM categories WHERE id=?').bind(id).run();return json({ok:true})});
