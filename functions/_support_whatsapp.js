export const WHATSAPP_MARKER=JSON.stringify([{kind:'whatsapp_handoff'}]);
export function redactSummary(value){return String(value||'').replace(/https?:\/\/\S+|\/[\w/-]*receipt[^\s]*/gi,'[private link removed]').replace(/\b(?:password|otp|pin|cvv|card(?: number)?|account(?: number)?)\s*(?:is|:|=)\s*\S+/gi,'[sensitive detail removed]').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[email removed]').replace(/\+?\d[\d ()-]{8,}\d/g,'[number removed]').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,2400)}
export async function whatsappDetails(env,chat){
 const setting=await env.DB.prepare("SELECT value FROM settings WHERE key='whatsapp_number'").first();const number=String(setting?.value||'').replace(/[\s+()-]/g,'');
 if(!/^[1-9]\d{7,14}$/.test(number))throw Error('WhatsApp support is not configured. Please use the website Contact page.');
 const rows=(await env.DB.prepare("SELECT sender,body FROM support_messages WHERE chat_id=? AND sender IN ('visitor','assistant') AND (source_json IS NULL OR source_json!=?) ORDER BY id DESC LIMIT 40").bind(chat.id,WHATSAPP_MARKER).all()).results.reverse();
 const clean=v=>redactSummary(v).replace(/[*_~`]/g,'').replace(/\s+/g,' ').trim();
 const rawName=clean(chat.visitor_name||'').slice(0,80),name=rawName||'Not provided';
 const questions=[];
 for(const m of rows){
  if(m.sender!=='visitor')continue;
  const text=clean(m.body);
  if(!text||text.toLowerCase()===rawName.toLowerCase()||/^(skip|my name is .{1,80}|i am .{1,60}|i'm .{1,60}|call me .{1,60}|hi|hello|thanks|thank you|no thanks|prefer not to say)[.! ]*$/i.test(text))continue;
  if(!questions.some(x=>x.toLowerCase()===text.toLowerCase()))questions.push(text);
 }
 const topics=questions.slice(-6),last=questions.at(-1)||'';
 const humanOnly=/^(?:(?:i (?:want|need|would like) to |can i |please )?(?:speak|talk|chat|connect)(?: to| with)? (?:a |the |your )?(?:live |human |support )?(?:agent|person|owner|support)|(?:live |human )?agent(?: request)?|customer support|human support|speak to owner)[.! ]*$/i.test(last);
 const needs=humanOnly?'The customer would like to speak with a human for further assistance.':last?'The customer needs help with this request: “'+last.slice(0,450)+'”':'The customer requested further assistance. Please ask them what they need help with.';
 const answer=rows.filter(m=>m.sender==='assistant'&&!/passed your request|whatsapp|what should i call you|nice to meet you|can help pass|website bot paused/i.test(m.body)).at(-1);
 const summary=redactSummary((rawName?"Hi! I'm "+rawName:"Hi! I've been visiting FUSTECHHub")+" and I've been chatting with the *Campusly AI bot* on the FUSTECHHub website and was directed to reach out for further assistance.\n\n*Name:* "+name+'\n*Website chat reference:* FUSTECHHub-S'+chat.id+"\n\n*Here's a quick summary of what I discussed with the bot:*\n\n"+(topics.length?topics.map(x=>'• '+x.slice(0,190)).join('\n\n'):'• Human support requested; no specific discussion topic provided.')+'\n\n*What I need help with:*\n\n'+needs+(answer&&!humanOnly?'\n\n*Last guidance from Campusly AI (excerpt):*\n'+clean(answer.body).slice(0,260):'')+'\n\nCould you please assist me? Thank you!');
 return{number,summary};
}
export const whatsappUrl=(number,summary)=>'https://wa.me/'+number+'?text='+encodeURIComponent(summary);
