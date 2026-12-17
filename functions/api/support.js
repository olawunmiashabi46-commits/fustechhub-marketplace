import{WHATSAPP_MARKER,whatsappDetails,whatsappUrl,redactSummary}from'../_support_whatsapp.js';
import{introductoryReply,socialReply,suggestionsFor,welcomeMessage,humanRequest,HELP_MENU}from'../_support_conversation.js';
import{aiRespond}from'../_support_ai.js';
import{json,sha,rand,str}from'../_lib.js';
import{knowledge,respond,supportLimit,HANDOVER}from'../_support.js';
const same=r=>r.headers.get('origin')===new URL(r.url).origin;
export async function onRequest(c){
 const {request,env}=c;
 if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed'},405);
 if(request.method==='POST'&&!same(request))return json({error:'Bad origin'},403);
 try{
  if(!await supportLimit(c,request.method==='GET'?'support-read':'support-write',request.method==='GET'?100:30))return json({error:'Too many requests. Please wait a minute.'},429);
  const b=request.method==='POST'?await request.json():{};
  if(b.action==='start'){
   if(!await supportLimit(c,'support-new',5))return json({error:'Please wait a minute before starting another chat.'},429);
   const token=rand(),now=Date.now();
   const result=await env.DB.prepare("INSERT INTO support_chats(token_hash,status,created_at,updated_at,expires_at) VALUES(?,'bot',?,?,?)").bind(await sha(token),now,now,now+86400000).run();
   const id=result.meta.last_row_id;
   await env.DB.prepare("INSERT INTO support_messages(chat_id,sender,body,created_at) VALUES(?,'assistant',?,?)").bind(id,welcomeMessage(new Date(now)),now).run();
   return json({token},201);
  }
  const token=request.headers.get('x-support-token')||'';
  if(!/^[a-f0-9]{64}$/.test(token))return json({error:'Please start a new chat.'},401);
  const chat=await env.DB.prepare('SELECT id,status,visitor_name,expires_at FROM support_chats WHERE token_hash=? AND expires_at>?').bind(await sha(token),Date.now()).first();
  if(!chat)return json({error:'Your chat session has expired. Please start a new chat.'},401);
  if(request.method==='GET'){
   const messages=(await env.DB.prepare('SELECT id,sender,body,source_json,created_at FROM support_messages WHERE chat_id=? ORDER BY id').bind(chat.id).all()).results;
   const whatsapp_handoff=messages.some(m=>m.source_json===WHATSAPP_MARKER);
   return json({help_menu:HELP_MENU,whatsapp_handoff,status:chat.status,visitor_name:chat.visitor_name||'',needs_name:chat.status==='bot'&&!chat.visitor_name,suggestions:suggestionsFor(messages),messages});
  }
  const now=Date.now();
  if(b.action==='prepare-whatsapp'){
   if(chat.status==='closed'&&!await env.DB.prepare('SELECT id FROM support_messages WHERE chat_id=? AND source_json=? LIMIT 1').bind(chat.id,WHATSAPP_MARKER).first())return json({error:'Start a new chat to request help.'},409);
   const details=await whatsappDetails(env,chat);return json(details);
  }
  if(b.action==='whatsapp-handoff'){
   if(b.consent!==true)throw Error('Please agree to share your reviewed summary with the owner on WhatsApp.');
   const name=str(b.name||chat.visitor_name||'',2,80,'Name');if(name.length<2)throw Error('Please use at least two characters for your name, or leave it blank.');
   const details=await whatsappDetails(env,chat),summary=redactSummary(str(b.summary,5,2400,'Summary'));
   if(name)await env.DB.prepare('UPDATE support_chats SET visitor_name=? WHERE id=?').bind(name,chat.id).run();
   if(chat.status==='closed'){
    if(!await env.DB.prepare('SELECT id FROM support_messages WHERE chat_id=? AND source_json=? LIMIT 1').bind(chat.id,WHATSAPP_MARKER).first())return json({error:'This chat is closed. Start a new chat.'},409);
    return json({ok:true,url:whatsappUrl(details.number,summary),paused:true});
   }
   await env.DB.batch([
    env.DB.prepare("INSERT INTO support_messages(chat_id,sender,body,source_json,created_at) SELECT id,'assistant',?,?,? FROM support_chats WHERE id=? AND status!='closed'").bind('Website bot paused. Continue with the FUSTECHHub owner on WhatsApp and press Send there. Opening WhatsApp does not send your message automatically. Select Start a new chat here to begin a fresh bot conversation.',WHATSAPP_MARKER,now,chat.id),
    env.DB.prepare("UPDATE support_chats SET status='closed',updated_at=? WHERE id=?").bind(now,chat.id)
   ]);
   return json({ok:true,url:whatsappUrl(details.number,summary),paused:true});
  }
  if(chat.status==='closed')return json({error:'This website chat is paused or closed. Continue on WhatsApp, or select New to start a fresh bot conversation.'},409);
  if(b.action==='handover')return json({error:'Please use Continue with owner on WhatsApp.'},409);
  if(await env.DB.prepare('SELECT id FROM support_messages WHERE chat_id=? AND source_json=? LIMIT 1').bind(chat.id,WHATSAPP_MARKER).first())return json({error:'Website bot paused. Continue on WhatsApp or select New.'},409);
  if(b.action!=='message')throw Error('Unknown action');
  const message=str(b.message,1,1000,'Message');
  // Avoid retaining common credential disclosures. Contacts belong in the consented handover form.
  if(/\b(?:otp|pin|password|cvv)\s*(?:is|:|=)\s*\S+|\b\d[\d -]{11,}\d\b/i.test(message))return json({error:'For your safety, do not send passwords, OTPs, PINs or card/account numbers. Describe the issue without those details.'},400);
  if(chat.status==='bot'&&!chat.visitor_name&&!humanRequest(message)){
   const intro=introductoryReply(message);
   if(intro){await env.DB.batch([
    env.DB.prepare('UPDATE support_chats SET visitor_name=?,updated_at=? WHERE id=?').bind(intro.name,now,chat.id),
    env.DB.prepare("INSERT INTO support_messages(chat_id,sender,body,created_at) VALUES(?,'visitor',?,?)").bind(chat.id,message,now),
    env.DB.prepare("INSERT INTO support_messages(chat_id,sender,body,created_at) VALUES(?,'assistant',?,?)").bind(chat.id,intro.body,now+1)
   ]);return json({ok:true,handover:false})}
   await env.DB.batch([
    env.DB.prepare("INSERT INTO support_messages(chat_id,sender,body,created_at) VALUES(?,'visitor',?,?)").bind(chat.id,message,now),
    env.DB.prepare("INSERT INTO support_messages(chat_id,sender,body,created_at) VALUES(?,'assistant',?,?)").bind(chat.id,'Before we continue, please enter your name so I know how to address you. You can use your first name or preferred name.',now+1)
   ]);return json({ok:true,handover:false});
  }
  const count=await env.DB.prepare('SELECT COUNT(*) n FROM support_messages WHERE chat_id=?').bind(chat.id).first();if(count.n>=295)return json({error:'Chat limit reached. Please start a new chat.'},409);
  const history=(await env.DB.prepare('SELECT sender,body FROM support_messages WHERE chat_id=? ORDER BY id DESC LIMIT 6').bind(chat.id).all()).results.reverse();
  const response=chat.status==='bot'?(humanRequest(message)?{body:HANDOVER,sources:[],handover:true,reason:'explicit_human_request'}:socialReply(message,chat.visitor_name)||(env.SUPPORT_AI_ENABLED==='0'?respond(message,await knowledge(c)):await aiRespond(c,message,history))):null;
  if(response){try{await env.DB.prepare('INSERT INTO support_ai_events(chat_id,outcome,reason,model,created_at) VALUES(?,?,?,?,?)').bind(chat.id,response.handover?'handover':'answered',response.reason||null,response.model||null,Date.now()).run()}catch{/* Telemetry must never break visitor handover. */}}
  const stmts=[env.DB.prepare("INSERT INTO support_messages(chat_id,sender,body,created_at) VALUES(?,'visitor',?,?)").bind(chat.id,message,now),env.DB.prepare('UPDATE support_chats SET updated_at=? WHERE id=?').bind(now,chat.id)];
  if(response)stmts.push(env.DB.prepare("INSERT INTO support_messages(chat_id,sender,body,source_json,created_at) SELECT id,'assistant',?,?,? FROM support_chats WHERE id=? AND status='bot'").bind(response.body,JSON.stringify(response.sources),now+1,chat.id));
  await env.DB.batch(stmts);
  return json({ok:true,handover:!!response?.handover});
 }catch(e){return json({error:e.message||'Unable to process chat. Please try again.'},400)}
}
