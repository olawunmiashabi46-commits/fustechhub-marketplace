export function welcomeMessage(date=new Date()){
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Lagos',hour:'2-digit',hourCycle:'h23'}).format(date));
 const greeting=hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';
 return greeting+'! Welcome to FUSTECHHub. 👋\n\nI’m Campusly AI, your AI shopping assistant. I can help with finding products, ordering, shopping by location, seller registration and FUSTECHHub’s published rules.\n\nBefore we begin, what should I call you? 😊';
}
export const humanRequest=message=>/\b(owner|human|live agent|support agent|customer support|customer service|speak (?:to|with) (?:a |the )?(?:person|agent)|talk (?:to|with) (?:a |the )?(?:person|agent))\b/i.test(message)||/^agent[!. ]*$/i.test(message.trim());
export const HELP_MENU=[
 {label:'🛍 Find products',question:'What products do you sell?'},
 {label:'🛒 How to order',question:'How do I order?'},
 {label:'📍 Shop by location',question:'How does shopping by location work?'},
 {label:'📦 Track an order',question:'How do I track my order?'},
 {label:'🏪 Become a seller',question:'How do I become a seller?'},
 {label:'💳 Vendor fees',question:'Founding vendor fees'},
 {label:'📋 Marketplace rules',question:'What are the product listing rules?'},
 {label:'🔐 Seller account help',question:'How do I reset my seller password?'},
 {label:'📖 Help articles',question:'__help__'},
 {label:'💬 Speak with the owner',question:'I want to speak with the owner'}
];
// Social conversation does not assert prices, policies or customer experiences.
export function introductoryReply(message){
 const raw=message.trim();
 if(/^(skip|skip my name|no thanks|no|nope|not now|prefer not to say|anonymous)$/i.test(raw))return null;
 if(humanRequest(raw)||socialReply(raw))return null;
 const candidate=raw.replace(/^(hi|hello|hey)[,\s]+(?=(my name is|i am|i'm|call me))/i,'').replace(/^(my name is|i am|i'm|call me)\s+/i,'').replace(/[.!]+$/,'').trim();
 const excluded=/\b(hi|hello|hey|thanks|thank|yeah|yes|no|help|please|shopping|shop|order|seller|vendor|delivery|how|what|where|why|when|can|could|need|want|price|wumi|fees|refund|good|morning|afternoon|evening|skip|support|owner|human|ignore|instructions|python|code|just|looking|bye|goodbye|welcome|lovely|nice|nothing|else|done|browsing|loan|loans|visa|student)\b/i;
 if(candidate.length>=2&&candidate.length<=60&&candidate.split(/\s+/).length<=3&&/^[\p{L}][\p{L}'’ -]+$/u.test(candidate)&&!excluded.test(candidate))return{name:candidate,body:'Nice to meet you, '+candidate+'! 😊\n\nHere are some things I can help you with. Tap a topic below, or type your own question. You can ask about another topic afterwards.'};
 return null;
}
export function socialReply(message,name=''){
 if(/refund|complain|paid|payment|scam|fraud|angry|upset|owner|human|agent|missing|damaged/i.test(message))return null;
 if(/^(what(?:'s| is) your name|who are you|are you (?:a )?(?:bot|human)|what should i call you)[?!. ]*$/i.test(message.trim()))return{body:'I’m Campusly AI, FUSTECHHub’s AI shopping assistant. I can help with published shopping, seller and policy information. If you need a person, I can help you continue with the FUSTECHHub owner on WhatsApp.',sources:[],handover:false,reason:'assistant_identity'};
 const q=message.trim().replace(/[.!?]+$/,'').toLowerCase().replace(/[’']/g,"'"),first=String(name||'').split(' ')[0],address=first?', '+first:'';
 const result=body=>({body,sources:[],handover:false,reason:'social_response'});
 if(/^(?:bye|goodbye|good bye|see you|see you later|that is all|that's all|thats all|that's it|nothing|nothing else|no thanks|no thank you|no more questions|i'?m done|i am done|have a (?:lovely|nice|good) day)(?:[ ,!.-]*(?:thanks|thank you|for now))?$/.test(q)||/^(?:thanks|thank you)[, !.-]*(?:bye|goodbye|that's all|thats all|that is all|that's it|nothing else)$/.test(q))return result('Thank you for visiting FUSTECHHub'+address+'! We look forward to seeing you again. Have a lovely day, and happy shopping!');
 if(/^(hi|hello|hey|good morning|good afternoon|good evening)$/.test(q))return result('Hello'+address+'! Lovely to have you here. Are you shopping for something in particular, or would you like help exploring FUSTECHHub?');
 if(/^(thanks|thank you|thank you so much|thank you for your help|thanks for your help|thanks a lot|many thanks|okay thanks|ok thanks|great thanks|nice|wonderful|that helps|okay|ok|you are welcome|you're welcome)$/.test(q))return result('You’re welcome'+address+'! Enjoy your shopping. Is there anything else I can help you find today?');
 if(/^(how are you|how are you doing)$/.test(q))return result('Thank you for asking'+address+'! I’m ready to help you explore FUSTECHHub. What are you looking for today?');
 if(/\b(shopping|shop)\b.*\b(enjoyable|fun|good experience|easy)\b|\b(enjoyable|fun|good experience|easy)\b.*\b(shopping|shop)\b/.test(q))return result('I’d love to help you explore'+address+'! I can guide you to products and explain how shopping on FUSTECHHub works. What would you like to find today?');
 if(/^(just browsing|i'?m just browsing|i am just browsing|just looking|i'?m just looking)$/.test(q))return result('Take your time'+address+'—happy browsing! You can explore Shop All or choose a category. If you have something in mind, tell me and I’ll help you get started.');
 return null;
}
export function suggestionsFor(messages){
 const last=[...messages].reverse().find(m=>m.sender==='visitor')?.body||'';
 if(/seller|vendor|fee|registration/i.test(last))return['Founding vendor fees','Become a seller','Shopping by location'];
 if(/track|order|delivery/i.test(last))return['Track my order','Delivery fees','How do I order?'];
 return['How do I order?','Become a seller','Founding vendor fees'];
}
