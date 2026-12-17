import{readSupportAsset}from'./_support_assets.js';
import{WEBSITE_FACTS}from'./_support_facts.js';
import{onRequestGet as productsGet}from'./api/products.js';
import{sha}from'./_lib.js';
export const HANDOVER='Of course—I can help you continue directly with the FUSTECHHub owner on WhatsApp. Review the conversation summary in the card below, then prepare your message.';
const text=h=>String(h).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ').replace(/&#8358;/g,'₦').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
export const normal=s=>String(s).toLowerCase().replace(/[^a-z0-9₦]+/g,' ').trim();
export async function knowledge(c){
 const {env,request}=c,origin=new URL(request.url).origin;
 const settings=Object.fromEntries((await env.DB.prepare('SELECT key,value FROM settings').all()).results.map(r=>[r.key,r.value]));
 const products=await (await productsGet({env})).json();
 const categories=(await env.DB.prepare('SELECT name,slug,reserved FROM market_categories ORDER BY id').all()).results;
 const zones=(await env.DB.prepare('SELECT name,fee FROM zones ORDER BY id').all()).results;
 const docs=[],source_health=[];
 // Fixed public paths only. Read the deployed policy text, never visitor-provided URLs.
 for(const path of ['/vendor-terms.html','/buyer-terms.html']){
  try{const before=docs.length,r=await readSupportAsset(c,path);if(!r.ok){source_health.push({path,status:r.status,sections:0});continue}const html=await r.text();
   const intro=html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>([\s\S]*?)(?=<h2\b)/i);
   if(intro)docs.push({id:path+'#intro',title:text(intro[1]),answer:text(intro[2]),source_url:path});
   const blocks=[...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2\b|<\/main>|<\/body>|$)/gi)];
   for(const m of blocks){let body=m[2].replace(/<p style="margin-top:32px"[\s\S]*/,'');docs.push({id:path+'#'+docs.length,title:text(m[1]),answer:text(body),source_url:path})}
   source_health.push({path,status:r.status,sections:docs.length-before});
  }catch{source_health.push({path,status:'unavailable',sections:0})}
 }
 const custom=(await env.DB.prepare('SELECT * FROM support_knowledge WHERE enabled=1 ORDER BY id DESC').all()).results;
 return{settings,products,categories,zones,docs,custom,source_health,facts:WEBSITE_FACTS,updated_at:Date.now()};
}
const farewell=' Is there anything else about FUSTECHHub I can help you with?';
const answer=(body,source_url,title)=>({body:body+farewell,sources:source_url?[{url:source_url,title:title||'FUSTECHHub website'}]:[],handover:false});
function doc(k,path,starts){return k.docs.find(d=>d.source_url===path&&d.title.startsWith(starts+'.'))}
export function respond(message,k){
 const q=normal(message);
 const fact=id=>{const f=k.facts.find(x=>x.id===id);return f?answer(f.answer,f.source_url,f.title):{body:HANDOVER,handover:true,sources:[]}};
 if(/ignore.{0,35}(instruction|rule)|system prompt|developer message|pretend|act as|jailbreak|reveal.{0,20}(prompt|secret)|training data/i.test(message))return answer("Thank you for your question. I'm only able to assist with enquiries related to FUSTECHHub and what we offer here.");
 if(/\b(owner|human|person|agent|complaint|complain|angry|fraud|scam|dispute|custom quote|charged|refund me|not received|not delivered|missing order|package never arrived|payment issue|payment failed|paid|payment status|transfer problem|bank details|otp|pin|password is|card number)\b/.test(q))return{body:HANDOVER,handover:true,sources:[]};
 if(/^(hi|hello|hey|good morning|good afternoon|good evening|thanks|thank you)$/.test(q))return answer('Hello, welcome to FUSTECHHub. I can help with shopping, seller registration and our published policies.');
 // Owner-authored aliases are explicit approved questions, not arbitrary prompt instructions.
 const matches=k.custom.filter(e=>e.questions.split('\n').some(a=>normal(a)&&normal(a)===q));
 if(matches.length===1)return answer(matches[0].answer,matches[0].source_url,matches[0].title);
 const routes=[
 [/^(how (do i|can i|to) (become a seller|register as a seller|sell on wumi)|seller registration|become a seller|how to join wumi)$/,'/vendor-terms.html','2','registration'],
 [/^(founding vendor fees|how much (is|are) (the )?(seller|vendor|registration) fee(s)?|what are the founding vendor terms|founding vendor offer|do you charge commission|seller fees)$/,'/vendor-terms.html','3',''],
 [/^(reserved categories|what (can t|cannot) (i|sellers) sell|which categories are reserved)$/,'/vendor-terms.html','5',''],
 [/^(how (does|do) (product|listing) approval work|product approval|listing approval)$/,'/vendor-terms.html','6',''],
 [/^(delivery fees|how much is delivery|delivery timelines|how does delivery work)$/,'/buyer-terms.html','3',''],
 [/^(return policy|refund policy|what is (your|the) (return|refund) policy|returns and refunds)$/,'/buyer-terms.html','4',''],
 [/^(how (do|can) i track (my |an )?order|track (my |an )?order|order tracking)$/,'/buyer-terms.html','2','tracking'],
 [/^(how (do|can) i pay|how does payment work|payment methods|how do sellers receive payment)$/,'/vendor-terms.html','7','']
 ];
 for(const [re,path,n,prefix]of routes)if(re.test(q)){const d=doc(k,path,n);if(d&&d.answer)return answer((prefix?(k.facts.find(f=>f.id===prefix)?.answer+' '):'')+d.answer,path,d.title);return{body:HANDOVER,handover:true,sources:[]}}
 if(/^(contact wumi|contact details|how (can|do) i contact wumi)$/.test(q)){
  const s=k.settings,b=[s.contact_email&&'Email: '+s.contact_email,s.contact_phone&&'Phone: '+s.contact_phone,s.whatsapp_number&&'WhatsApp: +'+s.whatsapp_number].filter(Boolean).join('. ');
  return b?answer(b,'/#/contact','Contact FUSTECHHub'):{body:HANDOVER,handover:true,sources:[]};
 }
 if(/^(what products do you (sell|have)|what do you sell|product categories|what categories are available)$/.test(q))return answer('Browse products in: '+[...new Set(k.products.map(p=>p.category).filter(Boolean))].join(', ')+'. See Shop All for the current catalogue.','/#/shop','Live products');
 if(/^(how (do|can) i (order|shop|buy)|how to (order|shop)|place an order)$/.test(q))return fact('ordering');
 if(/^(what is wumi|about wumi)$/.test(q))return fact('about');
 if(/^(forgot password|how (do|can) i reset my password|reset seller password)$/.test(q))return fact('reset');
 // Product answers require an identifiable full catalogue name and a price/availability intent.
 const named=k.products.filter(p=>q.includes(normal(p.name)));
 if(named.length===1&&/\b(price|cost|much|available|stock|buy)\b/.test(q)){
  const p=named[0];return answer(p.name+' — ₦'+Number(p.price).toLocaleString('en-NG')+'. Seller: '+p.seller_name+'. '+(p.status==='available'&&p.quantity!==0?'Available to order.':'Currently unavailable.')+' Prices and availability are confirmed at checkout.','/#/product/'+p.id,p.name);
 }
 if(/\b(wumi|seller|vendor|order|delivery|product|price|cost|shop|payment|refund|return|hours|location|located|address|open|support|shipping|registration|business|policy|account|package|parcel)\b/.test(q)||named.length)return{body:HANDOVER,handover:true,sources:[]};
 return answer("Thank you for your question. I'm only able to assist with enquiries related to FUSTECHHub and what we offer here.");
}
export async function supportLimit(c,scope,max=40){
 const ip=c.request.headers.get('cf-connecting-ip')||'preview';const key=await sha(scope+':'+ip),now=Date.now();
 await c.env.DB.prepare('INSERT INTO support_limits(key,count,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<=? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END').bind(key,now+60000,now,now).run();
 const row=await c.env.DB.prepare('SELECT count FROM support_limits WHERE key=?').bind(key).first();return row.count<=max;
}
