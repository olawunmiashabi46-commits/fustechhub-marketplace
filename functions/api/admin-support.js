import{groqStatus}from'../_groq.js';
import{liveSources}from'../_support_ai.js';
import{json,guard,str}from'../_lib.js';
import{knowledge}from'../_support.js';
export const onRequestGet=guard(async c=>{
 const {env,request}=c,u=new URL(request.url);
 if(u.searchParams.get('view')==='knowledge'){
  const k=await knowledge(c);
  const sources=await liveSources(c,k);
  let events=[];try{events=(await env.DB.prepare('SELECT outcome,reason,model,created_at FROM support_ai_events ORDER BY id DESC LIMIT 20').all()).results}catch{}
  const ai={enabled:env.SUPPORT_AI_ENABLED!=='0',configured:!!String(env.GROQ_API_KEY||'').trim(),...groqStatus(),events};
  return json({entries:(await env.DB.prepare('SELECT * FROM support_knowledge ORDER BY id DESC').all()).results,ai,website:{source_health:k.source_health,sources,features:[],policies:k.docs,products:k.products.map(p=>({id:p.id,name:p.name,description:p.description,price:p.price,seller:p.seller_name,category:p.category,quantity:p.quantity,status:p.status,source_url:'/#/product/'+p.id})),categories:k.categories,zones:k.zones,contact:Object.fromEntries(['contact_email','contact_phone','whatsapp_number','delivery_time'].map(key=>[key,k.settings[key]||'']))},updated_at:k.updated_at});
 }
 const id=Number(u.searchParams.get('id'));
 if(id){const chat=await env.DB.prepare('SELECT id,status,visitor_name,contact,summary,created_at,updated_at FROM support_chats WHERE id=?').bind(id).first();if(!chat)return json({error:'Chat not found'},404);
 return json({chat,messages:(await env.DB.prepare('SELECT id,sender,body,source_json,created_at FROM support_messages WHERE chat_id=? ORDER BY id').bind(id).all()).results})}
 const page=Math.max(1,Math.min(100000,Number(u.searchParams.get('page'))||1)),offset=(page-1)*50;
 const chats=(await env.DB.prepare("SELECT id,status,visitor_name,contact,summary,created_at,updated_at,(SELECT body FROM support_messages WHERE chat_id=support_chats.id ORDER BY id DESC LIMIT 1) last_message FROM support_chats ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'open' THEN 1 ELSE 2 END,updated_at DESC LIMIT 50 OFFSET ?").bind(offset).all()).results;
 const pending=await env.DB.prepare("SELECT COUNT(*) n FROM support_chats WHERE status='pending'").first();const total=await env.DB.prepare('SELECT COUNT(*) n FROM support_chats').first();return json({chats,pending:pending.n,page,total:total.n});
});
export const onRequestPost=guard(async({request,env})=>{
 const b=await request.json(),now=Date.now();
 if(b.action==='knowledge-save'){
  const title=str(b.title,2,120,'Title'),questions=str(b.questions,3,2500,'Approved questions'),answer=str(b.answer,2,3000,'Answer'),url=str(b.source_url||'',0,250,'Source link');
  if(url&&(!url.startsWith('/')||url.startsWith('//')||/[\s\\]/.test(url)))throw Error('Use a relative FUSTECHHub source link, such as /buyer-terms.html');
  if(b.id)await env.DB.prepare('UPDATE support_knowledge SET title=?,questions=?,answer=?,source_url=?,enabled=?,updated_at=? WHERE id=?').bind(title,questions,answer,url,b.enabled===false?0:1,now,Number(b.id)).run();
  else await env.DB.prepare('INSERT INTO support_knowledge(title,questions,answer,source_url,enabled,updated_at) VALUES(?,?,?,?,?,?)').bind(title,questions,answer,url,b.enabled===false?0:1,now).run();return json({ok:true});
 }
 if(b.action==='knowledge-delete'){await env.DB.prepare('DELETE FROM support_knowledge WHERE id=?').bind(Number(b.id)).run();return json({ok:true})}
 const id=Number(b.id);const chat=await env.DB.prepare('SELECT id,status FROM support_chats WHERE id=?').bind(id).first();if(!chat)return json({error:'Chat not found'},404);
 if(b.action==='reply'){
  const body=str(b.message,1,3000,'Reply');
  await env.DB.batch([env.DB.prepare("INSERT INTO support_messages(chat_id,sender,body,created_at) VALUES(?,'owner',?,?)").bind(id,body,now),env.DB.prepare("UPDATE support_chats SET status='open',updated_at=? WHERE id=?").bind(now,id)]);return json({ok:true});
 }
 if(b.action==='close'){await env.DB.prepare("UPDATE support_chats SET status='closed',updated_at=? WHERE id=?").bind(now,id).run();return json({ok:true})}
 if(b.action==='delete'){await env.DB.batch([env.DB.prepare('DELETE FROM support_messages WHERE chat_id=?').bind(id),env.DB.prepare('DELETE FROM support_chats WHERE id=?').bind(id)]);return json({ok:true})}
 throw Error('Unknown action');
});
