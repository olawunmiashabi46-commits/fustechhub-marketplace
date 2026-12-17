import{guard}from'../_lib.js';
// Admin-only. Downloads SQL files you can keep. Admin logins (admins/sessions) are never included.
const q=v=>v==null?'NULL':typeof v==='number'?String(v):"'"+String(v).replace(/'/g,"''")+"'";
const ins=(t,r)=>`INSERT INTO ${t}(${Object.keys(r).join(',')}) VALUES(${Object.values(r).map(q).join(',')});\n`;
const H=(d,f)=>({'content-type':'application/sql; charset=utf-8','cache-control':'no-store','content-disposition':`attachment; filename="${f}-${d}.sql"`});
export const onRequestGet=guard(async({request,env})=>{
  const what=new URL(request.url).searchParams.get('what'),d=new Date().toISOString().slice(0,10);
  if(what==='photos'){
    const keys=(await env.DB.prepare('SELECT key FROM images').all()).results,{readable,writable}=new TransformStream(),w=writable.getWriter(),te=new TextEncoder();
    (async()=>{try{await w.write(te.encode(`-- FUSTECHHub photos backup ${d}\nDELETE FROM images;\n`));
      for(const k of keys){const r=await env.DB.prepare('SELECT * FROM images WHERE key=?').bind(k.key).first();if(r)await w.write(te.encode(ins('images',r)))}}finally{await w.close()}})();
    return new Response(readable,{headers:H(d,'wumi-photos')});
  }
  let out=`-- FUSTECHHub store backup ${d} (products, categories, delivery areas, orders, marketplace vendors, vendor listings, vendor orders, email logs, settings)\nDELETE FROM support_ai_events;\nDELETE FROM support_messages;\nDELETE FROM support_chats;\nDELETE FROM support_knowledge;\nDELETE FROM vendor_resets;\nDELETE FROM email_logs;\nDELETE FROM vendor_orders;\nDELETE FROM vendor_products;\nDELETE FROM vendors;\nDELETE FROM reserved_terms;\nDELETE FROM market_categories;\nDELETE FROM products;\nDELETE FROM categories;\nDELETE FROM zones;\nDELETE FROM orders;\nDELETE FROM settings;\n`;
  for(const t of ['categories','products','zones','orders','settings','market_categories','reserved_terms','vendors','vendor_products','vendor_orders','email_logs','support_chats','support_messages','support_knowledge','support_ai_events']){
    try{for(const r of (await env.DB.prepare('SELECT * FROM '+t).all()).results)out+=ins(t,r)}catch{}
  }
  return new Response(out,{headers:H(d,'wumi-backup')});
});
