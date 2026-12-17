import{businessLocation}from'../_locations.js';
import{json,guard,str}from'../_lib.js';
const KEYS=['store_state','store_city','whatsapp_number','promo_text','contact_email','contact_phone','instagram_url','tiktok_url','facebook_url','hero_title','hero_subtitle','hero_image','unlimited_orders','delivery_time','vendor_product_limit'];
export const onRequestGet=async({env})=>json(Object.fromEntries((await env.DB.prepare('SELECT key,value FROM settings').all()).results.map(r=>[r.key,r.value])));
export const onRequestPut=guard(async({request,env})=>{
  const b=await request.json(),st=[];
  if('store_state' in b||'store_city' in b){const geo=businessLocation(b,false);b.store_state=geo.state;b.store_city=geo.city;}
  for(const k of KEYS){if(!(k in b))continue;let v=str(b[k],0,300,k);
    if(k==='whatsapp_number'){v=v.replace(/[\s+()-]/g,'');if(v&&!/^\d{8,15}$/.test(v))throw Error('WhatsApp number: digits only with country code, e.g. 234xxxxxxxxxx')}
    if(k==='vendor_product_limit'&&v&&!/^[1-9]\d{0,2}$/.test(v))throw Error('Product limit must be a number from 1 to 999');
    if(k==='unlimited_orders'&&v!=='0'&&v!=='1')throw Error('Invalid value');
    if(k==='hero_image'){if(v&&!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(v))throw Error('Invalid image');
      const o=(await env.DB.prepare("SELECT value FROM settings WHERE key='hero_image'").first())?.value;
      if(o&&o!==v)st.push(env.DB.prepare('DELETE FROM images WHERE key=?').bind(o))}
    if(k.endsWith('_url')&&v&&!/^https:\/\//.test(v))throw Error('Links must start with https://');
    st.push(env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(k,v));}
  await env.DB.batch(st);return json({ok:true});
});
