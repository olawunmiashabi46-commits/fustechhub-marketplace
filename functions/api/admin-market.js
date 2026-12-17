import{json,guard,str,slug}from'../_lib.js';
export const onRequestGet=guard(async({env})=>json({categories:(await env.DB.prepare('SELECT * FROM market_categories ORDER BY id').all()).results,terms:(await env.DB.prepare('SELECT * FROM reserved_terms ORDER BY term').all()).results}));
export const onRequestPost=guard(async({request,env})=>{const b=await request.json();
  if(b.type==='term')return json({error:'Reserved-word restrictions are disabled.'},400);
  if(b.type==='category'){const n=str(b.name,2,40,'Name');try{await env.DB.prepare('INSERT INTO market_categories(name,slug,reserved) VALUES(?,?,0)').bind(n,slug(n)).run()}catch{throw Error('That category already exists')}return json({ok:true},201)}
  throw Error('Unknown request')});
export const onRequestPut=guard(async()=>json({error:'Categories are open to all approved vendors. Exclusivity is disabled.'},400));
export const onRequestDelete=guard(async({request,env})=>{await env.DB.prepare('DELETE FROM reserved_terms WHERE id=?').bind(Number(new URL(request.url).searchParams.get('term_id'))).run();return json({ok:true})});
