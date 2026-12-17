// Server-side only. No browser key, fixed model ID or browser-callable proxy.
import{sha}from'./_lib.js';
const BASE='https://api.groq.com/openai/v1';
let cache=null;
export class GroqFailure extends Error{constructor(code){super(code);this.code=code}}
const eligible=m=>m&&typeof m.id==='string'&&m.active!==false&&!/whisper|orpheus|tts|audio|speech|guard|embed|rerank|compound/i.test(m.id);
export async function groqCompletion(env,messages,{fetcher=fetch,now=Date.now,refresh=false}={}){
 const key=String(env.GROQ_API_KEY||'').trim();if(!key)throw new GroqFailure('not_configured');
 if(env.DB){const day=Math.floor(now()/86400000),limit=Math.max(1,Math.min(10000,Number(env.SUPPORT_AI_DAILY_LIMIT)||500));
  await env.DB.prepare('INSERT INTO support_limits(key,count,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1').bind('groq-day:'+day,(day+1)*86400000).run();
  const spent=await env.DB.prepare('SELECT count FROM support_limits WHERE key=?').bind('groq-day:'+day).first();
  if(spent.count>limit)throw new GroqFailure('daily_limit');
 }
 const fingerprint=(await sha(key)).slice(0,16),started=now();
 const headers={'authorization':'Bearer '+key,'content-type':'application/json'};
 const request=async(path,body)=>{try{return await fetcher(BASE+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(Math.max(100,Math.min(7000,18000-(now()-started))))})}catch{throw new GroqFailure('provider_unavailable')}};
 const discover=async()=>{const r=await request('/models');if(!r.ok)throw new GroqFailure(r.status===401||r.status===403?'credentials_rejected':r.status===429?'rate_limited':'discovery_unavailable');const d=await r.json().catch(()=>({}));
  const models=(Array.isArray(d.data)?d.data:[]).filter(eligible).sort((a,b)=>(Number(b.created)||0)-(Number(a.created)||0)||a.id.localeCompare(b.id));
  cache={fingerprint,expires:now()+600000,models,working:null};if(!models.length)throw new GroqFailure('no_compatible_models');return cache;
 };
 let state=!refresh&&cache?.fingerprint===fingerprint&&cache.expires>now()?cache:await discover();
 let tried=new Set(),rediscovered=false;
 while(tried.size<4&&now()-started<18000){
  const candidates=state.working?[state.models.find(m=>m.id===state.working),...state.models.filter(m=>m.id!==state.working)]:state.models;
  const model=candidates.find(m=>m&&!tried.has(m.id));if(!model)break;tried.add(model.id);
  const r=await request('/chat/completions',{model:model.id,messages,max_completion_tokens:900,temperature:0});
  if(r.ok){const data=await r.json().catch(()=>({}));const content=data.choices?.[0]?.message?.content;if(typeof content!=='string'||!content.trim())continue;
   try{const protocol=JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g,''));if(!['answer','handover','decline'].includes(protocol.action))continue}catch{continue}
   state.working=model.id;return{content,model:model.id}}
  if(r.status===401)throw new GroqFailure('credentials_rejected');
  if(r.status===403)continue;
  if(r.status===429)throw new GroqFailure('rate_limited');
  if([400,404,410,422].includes(r.status)){
   // Discovery metadata does not guarantee chat compatibility; actual completion is the probe.
   if(!rediscovered&&[404,410].includes(r.status)){state=await discover();rediscovered=true}continue;
  }
  if(r.status>=500)continue;
  throw new GroqFailure('provider_rejected');
 }
 throw new GroqFailure('no_compatible_models');
}
export const groqStatus=()=>({selected_model:cache?.working||null,discovered_models:cache?.models.length||0,refresh_after:cache?.expires||null});
