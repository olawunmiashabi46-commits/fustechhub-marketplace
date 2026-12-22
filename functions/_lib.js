export const IDLE_MS=15*60*1000;
export const json=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store',...h}});
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const unhex=s=>new Uint8Array(s.match(/../g).map(h=>parseInt(h,16)));
export async function hashPw(pw,salt=crypto.getRandomValues(new Uint8Array(16))){
  const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:100000},k,256);
  return hex(salt)+':'+hex(b);
}
export const checkPw=async(pw,st)=>(await hashPw(pw,unhex(st.split(':')[0])))===st;
export const sha=async t=>hex(await crypto.subtle.digest('SHA-256',enc.encode(t)));
export const rand=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export async function admin(c){
  const m=(c.request.headers.get('cookie')||'').match(/fustech_s=([a-f0-9]{64})/); if(!m)return null;
  await c.env.DB.prepare('DELETE FROM sessions WHERE token_hash=? AND expires_at<=?').bind(await sha(m[1]),Date.now()).run();
  return c.env.DB.prepare('SELECT a.id,a.email FROM sessions s JOIN admins a ON a.id=s.admin_id WHERE s.token_hash=? AND s.expires_at>?').bind(await sha(m[1]),Date.now()).first();
}
// Wrap any handler: requires a valid admin session (server-side) + same-origin for writes. Passes authenticated admin as 2nd arg.
export const guard=fn=>async c=>{
  const a=await admin(c);
  if(!a)return json({error:'Unauthorised'},401);
  if(c.request.method!=='GET'&&c.request.headers.get('origin')!==new URL(c.request.url).origin)return json({error:'Bad origin'},403);
  try{return await fn(c,a)}catch(e){return json({error:e.message},400)}
};
export const num=(v,min,max,l='Number')=>{const n=Number(v);if(!Number.isInteger(n)||n<min||n>max)throw Error(l+' must be a whole number '+min+'-'+max);return n};
export const str=(v,min,max,l)=>{const s=String(v??'').trim();if(s.length<min||s.length>max)throw Error(l+' must be '+min+'-'+max+' characters');return s};
export const slug=n=>String(n||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const storeSlug=(name,id)=>{const s=slug(name);return s?`${s}-${id}`:String(id)};
// ---- brute-force rate limiting (gracefully degrades if migration 0011 hasn't been run yet) ----
export const clientKey=(req,scope,ident='')=>{
  const ip=(req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')||'local').split(',')[0].trim();
  return`${scope}:${ip}:${String(ident||'').toLowerCase().trim()}`;
};
export async function checkRateLimit(env,key,maxFails=6,windowMs=900000){
  try{
    const now=Date.now(),r=await env.DB.prepare('SELECT fails,locked_until,updated_at FROM login_attempts WHERE key=?').bind(key).first();
    if(!r)return{ok:true};
    if(r.locked_until&&r.locked_until>now){
      const mins=Math.max(1,Math.ceil((r.locked_until-now)/60000));
      return{ok:false,wait_mins:mins,error:`Too many failed attempts. Please wait ${mins} minute${mins===1?'':'s'} and try again.`};
    }
    if(now-r.updated_at>windowMs)await env.DB.prepare('DELETE FROM login_attempts WHERE key=?').bind(key).run();
    return{ok:true};
  }catch{return{ok:true}}
}
export async function recordAuthResult(env,key,success,maxFails=6,lockMs=900000){
  try{
    const now=Date.now();
    if(success){await env.DB.prepare('DELETE FROM login_attempts WHERE key=?').bind(key).run();return}
    const r=await env.DB.prepare('SELECT fails,updated_at FROM login_attempts WHERE key=?').bind(key).first();
    const fails=(r&&now-r.updated_at<=lockMs?Number(r.fails||0):0)+1;
    const locked=fails>=maxFails?now+lockMs:0;
    await env.DB.prepare('INSERT INTO login_attempts(key,fails,locked_until,updated_at) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET fails=excluded.fails,locked_until=excluded.locked_until,updated_at=excluded.updated_at')
      .bind(key,fails,locked,now).run();
  }catch{}
}
export const PSQL='SELECT p.*,c.name category,c.slug category_slug,c.collection FROM products p JOIN categories c ON c.id=p.category_id';
export async function cleanProduct(b,env){
  const cat=await env.DB.prepare('SELECT id FROM categories WHERE id=?').bind(Number(b.category_id)).first();
  if(!cat)throw Error('Choose a category');
  if(b.image_key&&!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(b.image_key))throw Error('Invalid image');
  return{name:str(b.name,2,120,'Name'),description:str(b.description,0,2000,'Description'),price:num(b.price,1,100000000,'Price'),quantity:b.unlimited?-1:num(b.quantity,0,100000,'Quantity'),
    category_id:cat.id,image_key:b.image_key||null,status:b.status==='sold_out'?'sold_out':'available',featured:+!!b.featured,is_new:+!!b.is_new,best_seller:+!!b.best_seller};
}
// ---- marketplace helpers ----
export const intlPhone=p=>{const d=String(p||'').replace(/\D/g,''),n=d.startsWith('0')?'234'+d.slice(1):d;if(!/^\d{10,15}$/.test(n))throw Error('Enter a valid phone number');return n};
// whole-word match of reserved terms inside any text (case-insensitive, punctuation ignored)
export const reservedHits=(text,terms)=>{const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),t=' '+norm(text)+' ';return terms.filter(w=>norm(w)&&t.includes(' '+norm(w)+' '))};
// ---- marketplace fee & order count constants (Vendor Terms v1: 6 orders -> ₦5,000 due within 7 calendar days) ----
export const FEE_AMOUNT=5000,FEE_THRESHOLD=Infinity,FEE_WINDOW_MS=7*86400*1000;
export function vendorFeeInfo(v,verifiedCount,now=Date.now()){
  const cnt=Number(verifiedCount)||0;
  if(!v.founding)return{state:'standard',fee_amount:FEE_AMOUNT,threshold:FEE_THRESHOLD,verified_orders:cnt,overdue:false,due_at:null,paid_at:v.fee_paid_at||null};
  if(v.fee_paid_at)return{state:'paid',fee_amount:FEE_AMOUNT,threshold:FEE_THRESHOLD,verified_orders:cnt,overdue:false,due_at:v.fee_due_at||null,paid_at:v.fee_paid_at};
  if(cnt<FEE_THRESHOLD||!v.fee_due_at)return{state:'not_due',fee_amount:FEE_AMOUNT,threshold:FEE_THRESHOLD,verified_orders:cnt,remaining:Math.max(0,FEE_THRESHOLD-cnt),overdue:false,due_at:null,paid_at:null};
  const overdue=now>v.fee_due_at;
  return{state:overdue?'overdue':'due',fee_amount:FEE_AMOUNT,threshold:FEE_THRESHOLD,verified_orders:cnt,overdue,due_at:v.fee_due_at,days_left:Math.max(0,Math.ceil((v.fee_due_at-now)/86400000)),paid_at:null};
}
export async function vendorStats(env,vendorId){
  const r=await env.DB.prepare(`SELECT
    COUNT(*) total_orders,
    SUM(CASE WHEN status IN ('new','accepted','paid') THEN 1 ELSE 0 END) awaiting_delivery,
    SUM(CASE WHEN status='delivered' OR (status='done' AND verification_status='verified') THEN 1 ELSE 0 END) marked_delivered,
    SUM(CASE WHEN status='delivered' AND verification_status='pending_verification' THEN 1 ELSE 0 END) awaiting_verification,
    SUM(CASE WHEN status='done' AND verification_status='verified' AND verified_by IS NOT NULL THEN 1 ELSE 0 END) verified_successful,
    SUM(CASE WHEN verification_status='rejected' THEN 1 ELSE 0 END) verification_rejected,
    SUM(CASE WHEN status='new' THEN 1 ELSE 0 END) new_orders
    FROM vendor_orders WHERE vendor_id=?`).bind(vendorId).first();
  return{
    total_orders:Number(r?.total_orders||0),
    new_orders:Number(r?.new_orders||0),
    awaiting_delivery:Number(r?.awaiting_delivery||0),
    marked_delivered:Number(r?.marked_delivered||0),
    awaiting_verification:Number(r?.awaiting_verification||0),
    verified_successful:Number(r?.verified_successful||0),
    verification_rejected:Number(r?.verification_rejected||0)
  };
}
export async function vendorOf(c){
  const m=(c.request.headers.get('cookie')||'').match(/fustech_v=([a-f0-9]{64})/);if(!m)return null;
  await c.env.DB.prepare('DELETE FROM vendor_sessions WHERE token_hash=? AND expires_at<=?').bind(await sha(m[1]),Date.now()).run();
  return c.env.DB.prepare('SELECT v.*,m.name category,m.slug category_slug FROM vendor_sessions s JOIN vendors v ON v.id=s.vendor_id JOIN market_categories m ON m.id=v.category_id WHERE s.token_hash=? AND s.expires_at>?').bind(await sha(m[1]),Date.now()).first();
}
// ---- vendor products ----
export const vguard=fn=>async c=>{
  const v=await vendorOf(c);
  if(!v)return json({error:'Please log in'},401);
  if(v.status!=='approved')return json({error:'Your seller account is not approved yet'},403);
  if(c.request.method!=='GET'&&c.request.headers.get('origin')!==new URL(c.request.url).origin)return json({error:'Bad origin'},403);
  try{return await fn(c,v)}catch(e){return json({error:e.message},400)}
};
// Vendors may select any marketplace category; edits remain vendor-scoped and moderated.
export async function listingCheck(env,v,b){
  const name=str(b.name,2,120,'Product name'),description=str(b.description,0,1500,'Description'),price=num(b.price,1,100000000,'Price'),quantity=b.unlimited?-1:num(b.quantity,0,100000,'Stock');
  const cat=await env.DB.prepare('SELECT * FROM market_categories WHERE id=?').bind(Number(b.category_id||v.category_id)).first();
  if(!cat||cat.active===0)throw Error('Choose an active product category');
  const key=String(b.image_key||'');
  if(!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(key))throw Error('Please add a product photo');
  if(!await env.DB.prepare('SELECT 1 x FROM images WHERE key=?').bind(key).first())throw Error('Photo not found. Please upload it again');
  const taken=await env.DB.prepare('SELECT 1 x FROM vendor_products WHERE image_key=? AND vendor_id!=?').bind(key,v.id).first()||await env.DB.prepare('SELECT 1 x FROM products WHERE image_key=?').bind(key).first();
  if(taken)throw Error('That photo cannot be used. Please upload your own photo');
  return{name,description,price,quantity,image_key:key,category_id:cat.id};
}
