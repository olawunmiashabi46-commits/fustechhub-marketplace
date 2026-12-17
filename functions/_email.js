// FUSTECHHub Transactional Email Service (Cloudflare Pages Functions compatible, zero external NPM dependencies)
// Supports:
//  - 'brevo'      (Default live provider for fustechhub-marketplace.invalid: 300 emails/day free, single verified sender OR custom domain)
//  - 'resend'     (Supported once a custom domain is verified: 3,000 emails/mo free)
//  - 'cloudflare' (Native Cloudflare Email Service binding env.SEND_EMAIL)
//  - 'mock'       (Development / sandbox capture mode for local preview & automated tests)

const escHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cleanOrigin=origin=>String(origin||'https://fustechhub-marketplace.invalid').replace(/\/+$/,'');
const fmtNaira=n=>'₦'+Number(n||0).toLocaleString('en-NG');

export const APPROVAL_SUBJECT='Congratulations! Your FUSTECHHub Seller Registration Has Been Approved';
export const NEW_ORDER_SUBJECT='You Have a New Order on FUSTECHHub!';

// Reusable royal-blue HTML email layout for all FUSTECHHub transactional notifications (desktop & mobile responsive)
function wrapWumiEmail({title,badge,badgeBg='#EEF3FB',badgeColor='#0F3378',bodyHtml,ctaLabel,ctaUrl,origin,footerNote}){
  const baseUrl=cleanOrigin(origin);
  return`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escHtml(title)}</title></head>
<body style="margin:0;padding:0;background-color:#EEF3FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#102347;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#EEF3FB;padding:26px 14px;"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#FFFFFF;border-radius:18px;overflow:hidden;border:1px solid #DCE6F5;box-shadow:0 8px 28px rgba(15,51,120,0.07);">
  <tr><td align="center" style="background:linear-gradient(135deg,#17429A 0%,#0F3378 65%,#0A2356 100%);padding:28px 24px 24px;">
    <div style="font-family:Georgia,'Times New Roman',serif;font-size:27px;font-weight:700;letter-spacing:0.14em;color:#FFFFFF;">FUSTECHHub</div>
    <div style="font-size:11px;font-weight:600;letter-spacing:0.16em;text-transform:uppercase;color:#BFD4FF;margin-top:5px;">Seller Marketplace</div>
  </td></tr>
  <tr><td style="padding:30px 28px 26px;font-size:15.5px;line-height:1.68;color:#1A2B4C;">
    ${badge?`<div style="display:inline-block;background-color:${badgeBg};color:${badgeColor};font-size:11.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:5px 12px;border-radius:999px;margin-bottom:18px;">${escHtml(badge)}</div>`:''}
    ${bodyHtml}
    ${ctaLabel&&ctaUrl?`<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 22px;"><tr><td align="center" style="border-radius:999px;background-color:#0F3378;"><a href="${escHtml(ctaUrl)}" target="_blank" rel="noopener" style="display:inline-block;padding:13px 28px;font-size:13.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#FFFFFF;text-decoration:none;border-radius:999px;">${escHtml(ctaLabel)}</a></td></tr></table>`:''}
    <div style="border-top:1px solid #E5ECF8;padding-top:16px;margin-top:18px;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:16px;color:#0F3378;">Your Campus. Your Sellers. One Student Marketplace.</div>
  </td></tr>
  <tr><td style="background-color:#F8FAFE;border-top:1px solid #E5ECF8;padding:16px 26px;font-size:12px;line-height:1.5;color:#5A6D94;text-align:center;">
    ${footerNote?escHtml(footerNote)+'<br>':''}FUSTECHHub Marketplace &middot; <a href="${escHtml(baseUrl)}" style="color:#0F3378;text-decoration:underline;">${escHtml(baseUrl)}</a>${ctaUrl?`<br>Direct link: <a href="${escHtml(ctaUrl)}" style="color:#0F3378;text-decoration:underline;">${escHtml(ctaUrl)}</a>`:''}
  </td></tr>
</table></td></tr></table></body></html>`;
}

function parseSender(env){
  const raw=String(env.EMAIL_FROM||'').trim();
  const defName=String(env.EMAIL_FROM_NAME||'FUSTECHHub Marketplace').trim();
  if(!raw)return{name:defName,email:''};
  const m=raw.match(/^(.+?)\s*<([^>]+)>$/);
  if(m)return{name:m[1].trim().replace(/^["']|["']$/g,'')||defName,email:m[2].trim()};
  return{name:defName,email:raw};
}

export async function dispatchTransactionalEmail(env,{toEmail,toName,subject,text,html}){
  const provider=String(env.EMAIL_PROVIDER||(env.BREVO_API_KEY?'brevo':env.RESEND_API_KEY?'resend':env.SEND_EMAIL?'cloudflare':'unconfigured')).toLowerCase().trim();
  const sender=parseSender(env);

  if(env.MOCK_EMAIL_FAIL==='1'||String(toEmail||'').includes('+fail@')){
    return{ok:false,provider,error:'Simulated SMTP/API delivery failure (test mode)'};
  }

  if(provider==='mock'){
    const msgId=`mock-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
    if(typeof globalThis.__onMockEmail==='function'){
      globalThis.__onMockEmail({messageId:msgId,provider:'mock',from:sender.email||'notifications@wumi-preview.local',fromName:sender.name,to:toEmail,toName,subject,text,html,sentAt:Date.now()});
    }
    return{ok:true,provider:'mock',messageId:msgId};
  }

  if(provider==='brevo'){
    const key=String(env.BREVO_API_KEY||'').trim();
    if(!key)return{ok:false,provider:'brevo',error:'BREVO_API_KEY secret is not configured in Cloudflare environment variables'};
    if(!sender.email)return{ok:false,provider:'brevo',error:'EMAIL_FROM verified sender address is not configured'};
    const res=await fetch('https://api.brevo.com/v3/smtp/email',{
      method:'POST',
      headers:{'accept':'application/json','content-type':'application/json','api-key':key},
      body:JSON.stringify({
        sender:{name:sender.name,email:sender.email},
        to:[{email:toEmail,name:toName||toEmail}],
        subject,
        htmlContent:html,
        textContent:text
      })
    });
    const data=await res.json().catch(()=>({}));
    if(!res.ok)return{ok:false,provider:'brevo',error:data.message||data.code||`Brevo HTTP ${res.status}`};
    return{ok:true,provider:'brevo',messageId:String(data.messageId||`brevo-${Date.now()}`)};
  }

  if(provider==='resend'){
    const key=String(env.RESEND_API_KEY||'').trim();
    if(!key)return{ok:false,provider:'resend',error:'RESEND_API_KEY secret is not configured in Cloudflare environment variables'};
    if(!sender.email)return{ok:false,provider:'resend',error:'EMAIL_FROM verified domain address is not configured'};
    const res=await fetch('https://api.resend.com/emails',{
      method:'POST',
      headers:{'content-type':'application/json','authorization':`Bearer ${key}`},
      body:JSON.stringify({from:`${sender.name} <${sender.email}>`,to:[toEmail],subject,html,text})
    });
    const data=await res.json().catch(()=>({}));
    if(!res.ok||data.error)return{ok:false,provider:'resend',error:data.error?.message||data.message||`Resend HTTP ${res.status}`};
    return{ok:true,provider:'resend',messageId:String(data.id||`resend-${Date.now()}`)};
  }

  if(provider==='cloudflare'){
    if(!env.SEND_EMAIL||typeof env.SEND_EMAIL.send!=='function'){
      return{ok:false,provider:'cloudflare',error:'Cloudflare SEND_EMAIL binding is not attached'};
    }
    if(!sender.email)return{ok:false,provider:'cloudflare',error:'EMAIL_FROM onboarded domain address is not configured'};
    try{
      const r=await env.SEND_EMAIL.send({from:{email:sender.email,name:sender.name},to:[toEmail],subject,html,text});
      return{ok:true,provider:'cloudflare',messageId:String(r?.messageId||`cf-${Date.now()}`)};
    }catch(e){
      return{ok:false,provider:'cloudflare',error:e.message||'Cloudflare Email Service send failed'};
    }
  }

  return{ok:false,provider:'unconfigured',error:'Email provider not configured yet (add BREVO_API_KEY and EMAIL_FROM in Cloudflare Pages Settings -> Variables and Secrets)'};
}

// Central helper: checks idempotency (prevents duplicate emails for the same event unless force=true,
// and blocks accidental rapid double-click resends within 45 seconds), sends, and logs to email_logs.
async function sendAndLogSellerEmail(env,{vendorId,orderId=null,type,eventKey=null,toEmail,toName,subject,text,html,payload=null,adminId=null,force=false}){
  if(!vendorId||!toEmail)return{ok:false,skipped:true};
  const now=Date.now();
  try{
    if(eventKey&&!force){
      const existing=await env.DB.prepare("SELECT id,created_at FROM email_logs WHERE event_key=? AND status='sent' LIMIT 1").bind(eventKey).first();
      if(existing)return{ok:true,already_sent:true,status:'sent',log_id:existing.id,sent_at:existing.created_at};
    }
    if(eventKey&&force){
      // Guard against accidental admin double-click on Resend within 30 seconds
      const recent=await env.DB.prepare("SELECT id,created_at FROM email_logs WHERE event_key=? AND status='sent' AND created_at>? ORDER BY id DESC LIMIT 1").bind(eventKey,now-30000).first();
      if(recent)return{ok:false,cooldown:true,error:'This email was just sent a few seconds ago. Please wait 30 seconds before resending again to avoid duplicates.'};
    }
  }catch{}

  const res=await dispatchTransactionalEmail(env,{toEmail,toName,subject,text,html}).catch(e=>({ok:false,provider:'unknown',error:e.message||'Unexpected email error'}));
  const errMsg=res.ok?null:String(res.error||'Email delivery failed').slice(0,300);
  const payloadStr=payload?JSON.stringify(payload):null;
  let logId=null;
  try{
    const ins=await env.DB.prepare(
      'INSERT INTO email_logs(vendor_id,order_id,email_type,event_key,recipient,subject,provider,status,message_id,error,payload_json,triggered_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)'
    ).bind(vendorId,orderId,type,eventKey,toEmail,subject,res.provider||'unconfigured',res.ok?'sent':'failed',res.messageId||null,errMsg,payloadStr,adminId,now).run();
    logId=ins.meta?.last_row_id||null;
  }catch{
    // Fallback if migration 0011 columns haven't been run yet
    try{
      const ins2=await env.DB.prepare(
        'INSERT INTO email_logs(vendor_id,email_type,recipient,subject,provider,status,message_id,error,triggered_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)'
      ).bind(vendorId,type,toEmail,subject,res.provider||'unconfigured',res.ok?'sent':'failed',res.messageId||null,errMsg,adminId,now).run();
      logId=ins2.meta?.last_row_id||null;
    }catch{}
  }
  return{ok:res.ok,status:res.ok?'sent':'failed',provider:res.provider||'unconfigured',message_id:res.messageId||null,error:errMsg,log_id:logId,sent_at:res.ok?now:null};
}

// ============================================================================
// TEMPLATE BUILDERS (Pure functions — used for sending, previewing, & resending)
// ============================================================================

// 1. Seller Registration Received
export function buildSellerRegistrationReceivedEmail(vendor,origin){
  const sellerName=String(vendor.full_name||vendor.business_name||'Seller').trim();
  const bizName=String(vendor.business_name||'').trim();
  const waitingTerms=vendor.status==='awaiting_terms';
  const dashUrl=`${cleanOrigin(origin)}/vendor/`;
  const subject='We Have Received Your FUSTECHHub Seller Registration';
  const text=[
    `Hello ${sellerName},`,
    '',
    `Thank you for applying to sell with FUSTECHHub Marketplace${bizName?` (${bizName})`:''}.`,
    '',
    waitingTerms
      ?'All 20 Founding Vendor spaces are currently filled, so your application has been saved on our priority list as awaiting future registration terms. We will notify you before asking you to accept any future terms.'
      :'Your seller registration has been received and is currently under review by the FUSTECHHub team. We will send you an email notification as soon as a decision has been made.',
    '',
    `You can also check your application status anytime here: ${dashUrl}`,
    '',
    'Thank you for your interest in FUSTECHHub Marketplace.',
    '',
    'Your Campus. Your Sellers. One Student Marketplace.'
  ].join('\n');

  const html=wrapWumiEmail({
    title:subject,
    badge:waitingTerms?'Application Saved · Priority Waitlist':'Application Received · Under Review',
    origin,
    bodyHtml:`<p style="margin:0 0 14px;font-size:17px;font-weight:600;color:#0F3378;">Hello ${escHtml(sellerName)},</p>
      <p style="margin:0 0 14px;">Thank you for submitting your seller registration${bizName?` for <strong>${escHtml(bizName)}</strong>`:''} on <strong>FUSTECHHub Marketplace</strong>.</p>
      <p style="margin:0 0 14px;">${waitingTerms
        ?'All 20 Founding Vendor spaces are currently allocated, so your application has been safely recorded as <strong>awaiting future registration terms</strong>. We will contact you as soon as general registration opens.'
        :'Your application is now under review by our team. As soon as your account is reviewed, you will receive an email update right here.'}</p>
      <p style="margin:0;">You can also log in at any time using your registered email and password to view your application status.</p>`,
    ctaLabel:'Check Application Status',
    ctaUrl:dashUrl,
    footerNote:'You received this email because a seller registration was submitted with this email address on FUSTECHHub.'
  });
  return{subject,text,html,ctaUrl:dashUrl};
}

// 2. Seller Registration Approved
export function buildSellerApprovalEmail(vendor,origin){
  const sellerName=String(vendor.full_name||vendor.business_name||'Seller').trim();
  const bizName=String(vendor.business_name||'').trim();
  const dashboardUrl=`${cleanOrigin(origin)}/vendor/`;
  const text=[
    `Hello ${sellerName},`,
    '',
    'Congratulations!',
    '',
    'We are pleased to inform you that your registration as a seller on the FUSTECHHub marketplace has been approved.',
    '',
    'You are now officially part of FUSTECHHub, where different businesses and different products come together in one marketplace.',
    '',
    'You can now access your seller dashboard, complete your business profile, and begin preparing your products for customers.',
    '',
    `Access your Seller Dashboard: ${dashboardUrl}`,
    '',
    'Thank you for choosing FUSTECHHub. We look forward to supporting your business as you grow.',
    '',
    'Welcome to FUSTECHHub!',
    '',
    'Your Campus. Your Sellers. One Student Marketplace.'
  ].join('\n');

  const html=wrapWumiEmail({
    title:APPROVAL_SUBJECT,
    badge:`Registration Approved${vendor.founding&&vendor.founding_no?` · Founding Vendor #${Number(vendor.founding_no)}`:''}`,
    badgeBg:'#E3F4E8',
    badgeColor:'#1D5A30',
    origin,
    bodyHtml:`<p style="margin:0 0 14px;font-size:17px;font-weight:600;color:#0F3378;">Hello ${escHtml(sellerName)},</p>
      <p style="margin:0 0 14px;font-weight:700;color:#102347;">Congratulations!</p>
      <p style="margin:0 0 14px;">We are pleased to inform you that your registration as a seller${bizName?` (<strong>${escHtml(bizName)}</strong>)`:''} on the FUSTECHHub marketplace has been approved.</p>
      <p style="margin:0 0 14px;">You are now officially part of FUSTECHHub, where different businesses and different products come together in one marketplace.</p>
      <p style="margin:0 0 6px;">You can now access your seller dashboard, complete your business profile, and begin preparing your products for customers.</p>`,
    ctaLabel:'Access Seller Dashboard',
    ctaUrl:dashboardUrl,
    footerNote:'Thank you for choosing FUSTECHHub. Welcome to FUSTECHHub!'
  });
  return{subject:APPROVAL_SUBJECT,text,html,dashboardUrl};
}

// 3. Seller Registration Rejected
export function buildSellerRejectionEmail(vendor,reason,origin){
  const sellerName=String(vendor.full_name||vendor.business_name||'Seller').trim();
  const bizName=String(vendor.business_name||'').trim();
  const reasonClean=String(reason||vendor.reject_reason||'Please review FUSTECHHub Vendor Terms for category and eligibility guidelines.').trim();
  const termsUrl=`${cleanOrigin(origin)}/vendor-terms.html`;
  const subject='Update on Your FUSTECHHub Seller Registration';
  const text=[
    `Hello ${sellerName},`,
    '',
    `Thank you for your interest in selling with FUSTECHHub Marketplace${bizName?` (${bizName})`:''}.`,
    '',
    'After reviewing your seller registration, we are unable to approve your application at this time.',
    '',
    `Reason: ${reasonClean}`,
    '',
    `You may review our seller eligibility and category rules in the FUSTECHHub Vendor Terms (${termsUrl}) or reach out to FUSTECHHub Support if you need clarification on next steps.`,
    '',
    'Thank you for considering FUSTECHHub Marketplace.',
    '',
    'Your Campus. Your Sellers. One Student Marketplace.'
  ].join('\n');

  const html=wrapWumiEmail({
    title:subject,
    badge:'Registration Decision',
    badgeBg:'#FDE8E8',
    badgeColor:'#7A1F1F',
    origin,
    bodyHtml:`<p style="margin:0 0 14px;font-size:17px;font-weight:600;color:#0F3378;">Hello ${escHtml(sellerName)},</p>
      <p style="margin:0 0 14px;">Thank you for your interest in selling with <strong>FUSTECHHub Marketplace</strong>${bizName?` (<strong>${escHtml(bizName)}</strong>)`:''}.</p>
      <p style="margin:0 0 14px;">After reviewing your registration, we are unable to approve your seller application at this time.</p>
      <div style="background:#FFF8E5;border:1px solid #EBD086;border-radius:12px;padding:13px 16px;margin:14px 0;font-size:14.5px;"><strong>Reviewer Note:</strong> ${escHtml(reasonClean)}</div>
      <p style="margin:0;">Please review our Vendor Terms for category rules and next steps, or contact FUSTECHHub Support on WhatsApp if you have questions or wish to update your details.</p>`,
    ctaLabel:'Review FUSTECHHub Vendor Terms',
    ctaUrl:termsUrl
  });
  return{subject,text,html,ctaUrl:termsUrl};
}

// 4. New Order Received (Matches exact FUSTECHHub specification + deep-links straight to the order in /vendor/)
export function buildSellerNewOrderEmail({vendor,orderId,orderNo,customerName,phone,zone,items=[],total,origin}){
  const sellerName=String(vendor.full_name||vendor.business_name||'Seller').trim();
  const bizName=String(vendor.business_name||'').trim();
  const ref=orderNo||(orderId?'FUSTECHHub-V'+String(orderId).padStart(4,'0'):'FUSTECHHub-ORDER');
  const viewOrderUrl=`${cleanOrigin(origin)}/vendor/?tab=orders&order=${encodeURIComponent(ref)}`;
  const naira=fmtNaira(total);
  const itemLines=items.length?items.map(i=>`• ${i.name} × ${i.qty} (${fmtNaira(i.price*i.qty)})`).join('\n'):'';

  const text=[
    `Hello ${sellerName},`,
    '',
    'Good news! You have received a new order through FUSTECHHub Marketplace.',
    '',
    'Please log in to your seller dashboard to view the order details and take the necessary action.',
    '',
    `Order Reference: ${ref}`,
    customerName?`Customer: ${customerName}${phone?` (${phone})`:''}`:'',
    zone?`Delivery Area: ${zone}`:'',
    itemLines?`Items:\n${itemLines}`:'',
    total!=null?`Items Subtotal: ${naira}`:'',
    '',
    `View New Order: ${viewOrderUrl}`,
    '',
    'Thank you for being part of FUSTECHHub Marketplace.',
    '',
    'Your Campus. Your Sellers. One Student Marketplace.'
  ].filter(x=>x!==null).join('\n').replace(/\n{3,}/g,'\n\n');

  const itemsHtml=items.length
    ?`<ul style="margin:8px 0 8px 18px;padding:0;font-size:14.5px;">${items.map(i=>`<li><strong>${escHtml(i.name)}</strong> &times; ${Number(i.qty)} &mdash; ${escHtml(fmtNaira(i.price*i.qty))}</li>`).join('')}</ul>`
    :'';

  const html=wrapWumiEmail({
    title:NEW_ORDER_SUBJECT,
    badge:`New Order · ${ref}`,
    badgeBg:'#E3F4E8',
    badgeColor:'#1D5A30',
    origin,
    bodyHtml:`<p style="margin:0 0 14px;font-size:17px;font-weight:600;color:#0F3378;">Hello ${escHtml(sellerName)},</p>
      <p style="margin:0 0 14px;">Good news! You have received a new order${bizName?` for <strong>${escHtml(bizName)}</strong>`:''} through <strong>FUSTECHHub Marketplace</strong>.</p>
      <p style="margin:0 0 14px;">Please log in to your seller dashboard to view the order details and take the necessary action.</p>
      <div style="background:#F8FAFE;border:1px solid #DCE6F5;border-radius:12px;padding:14px 16px;margin:16px 0;font-size:14.5px;">
        <div style="font-size:15.5px;color:#0F3378;"><strong>Order Reference:</strong> ${escHtml(ref)}</div>
        ${customerName?`<div style="margin-top:4px;"><strong>Customer:</strong> ${escHtml(customerName)}${phone?` &middot; ${escHtml(phone)}`:''}</div>`:''}
        ${zone?`<div><strong>Delivery Area:</strong> ${escHtml(zone)}</div>`:''}
        ${itemsHtml}
        ${total!=null?`<div style="margin-top:6px;font-weight:700;color:#0F3378;">Items Subtotal: ${escHtml(naira)}</div>`:''}
      </div>
      <p style="margin:0 0 10px;font-size:13.5px;color:#52658F;"><strong>Safety Reminder:</strong> Always confirm that funds have arrived in your bank account before dispatching.</p>
      <p style="margin:0;">Thank you for being part of FUSTECHHub Marketplace.</p>`,
    ctaLabel:'View New Order',
    ctaUrl:viewOrderUrl
  });

  return{subject:NEW_ORDER_SUBJECT,text,html,ctaUrl:viewOrderUrl};
}

// 5. Order Status / Verification Update (Admin marks Delivered order as Done OR Rejects Verification)
export function buildSellerOrderStatusEmail({vendor,orderId,orderNo,decision,reason,verifiedOrders,founding,feeThreshold=6,origin}){
  const sellerName=String(vendor.full_name||vendor.business_name||'Seller').trim();
  const ref=orderNo||(orderId?'FUSTECHHub-V'+String(orderId).padStart(4,'0'):'FUSTECHHub-ORDER');
  const viewOrderUrl=`${cleanOrigin(origin)}/vendor/?tab=orders&order=${encodeURIComponent(ref)}`;
  const verified=decision==='verified';
  const hitFeeMilestone=verified&&founding&&Number(verifiedOrders)===Number(feeThreshold);

  const subject=verified
    ?`Order ${ref} Verified & Completed on FUSTECHHub!`
    :`Action Needed: Verification Update for Order ${ref}`;

  const text=verified
    ?[
        `Hello ${sellerName},`,
        '',
        `Great news! FUSTECHHub Admin has verified delivery and marked Order ${ref} as Completed (Done).`,
        '',
        `Order Reference: ${ref}`,
        `Admin-Verified Successful Orders: ${verifiedOrders}${founding?` / ${feeThreshold}`:''}`,
        hitFeeMilestone?`\nMilestone Notice: Congratulations on completing ${feeThreshold} verified orders! Your one-time ₦5,000 Founding Vendor registration fee is now due within 7 calendar days. View details in your Seller Dashboard.`:'',
        '',
        `View Order in Dashboard: ${viewOrderUrl}`,
        '',
        'Thank you for delivering a great customer experience on FUSTECHHub Marketplace.',
        '',
        'Your Campus. Your Sellers. One Student Marketplace.'
      ].filter(Boolean).join('\n')
    :[
        `Hello ${sellerName},`,
        '',
        `FUSTECHHub Admin reviewed the delivery confirmation for Order ${ref}, and it could not be verified as completed yet.`,
        '',
        `Order Reference: ${ref}`,
        `Reviewer Note: ${reason||'Please confirm delivery with the customer and resubmit.'}`,
        '',
        `Please log in to your Seller Dashboard to review and resolve this order: ${viewOrderUrl}`,
        '',
        'Your Campus. Your Sellers. One Student Marketplace.'
      ].join('\n');

  const html=wrapWumiEmail({
    title:subject,
    badge:verified?`Order Verified · ${ref}`:`Verification Update · ${ref}`,
    badgeBg:verified?'#E3F4E8':'#FDE8E8',
    badgeColor:verified?'#1D5A30':'#7A1F1F',
    origin,
    bodyHtml:verified
      ?`<p style="margin:0 0 14px;font-size:17px;font-weight:600;color:#0F3378;">Hello ${escHtml(sellerName)},</p>
        <p style="margin:0 0 14px;">Great news! FUSTECHHub Admin has verified your delivery and officially marked <strong>${escHtml(ref)}</strong> as <strong>Completed (Done)</strong>.</p>
        <div style="background:#F8FAFE;border:1px solid #DCE6F5;border-radius:12px;padding:14px 16px;margin:14px 0;font-size:14.5px;">
          <div><strong>Order Reference:</strong> ${escHtml(ref)}</div>
          <div style="margin-top:4px;"><strong>Admin-Verified Successful Orders:</strong> ${Number(verifiedOrders||0)}${founding?` / ${Number(feeThreshold)}`:''}</div>
        </div>
        ${hitFeeMilestone?`<div style="background:#FFF8E5;border:1px solid #EBD086;border-radius:12px;padding:13px 16px;margin:14px 0;font-size:14.5px;"><strong>Founding Vendor Milestone Reached:</strong> Congratulations on completing ${Number(feeThreshold)} verified orders! Your one-time <strong>₦5,000</strong> Founding Vendor registration fee is now due within <strong>7 calendar days</strong>.</div>`:''}
        <p style="margin:0;">Thank you for being part of FUSTECHHub Marketplace.</p>`
      :`<p style="margin:0 0 14px;font-size:17px;font-weight:600;color:#0F3378;">Hello ${escHtml(sellerName)},</p>
        <p style="margin:0 0 14px;">FUSTECHHub Admin reviewed your delivery submission for <strong>${escHtml(ref)}</strong>, and it could not be verified as completed yet.</p>
        <div style="background:#FFF8E5;border:1px solid #EBD086;border-radius:12px;padding:13px 16px;margin:14px 0;font-size:14.5px;"><strong>Reviewer Note:</strong> ${escHtml(reason||'Please confirm delivery with the customer and resubmit.')}</div>
        <p style="margin:0;">Once resolved with the customer, you can re-submit the order as Delivered from your Seller Dashboard.</p>`,
    ctaLabel:'View Order in Dashboard',
    ctaUrl:viewOrderUrl
  });

  return{subject,text,html,ctaUrl:viewOrderUrl};
}

// 6. Product Listing Approved / Rejected
export function buildListingDecisionEmail({vendor,productName,decision,reason,origin}){
  const approved=decision==='approved';
  const name=String(vendor.full_name||vendor.business_name||'Seller').trim();
  const dashUrl=`${cleanOrigin(origin)}/vendor/?tab=products`;
  const subject=approved?`Your Product "${productName}" Is Now Live on FUSTECHHub!`:`Update on Your FUSTECHHub Product Listing: "${productName}"`;
  const text=approved
    ?`Hello ${name},\n\nGreat news! Your product "${productName}" has been reviewed and approved by FUSTECHHub and is now live on the marketplace for customers to order.\n\nManage your products: ${dashUrl}\n\nYour Campus. Your Sellers. One Student Marketplace.`
    :`Hello ${name},\n\nYour product listing "${productName}" was ${decision==='removed'?'removed':'not approved'} during FUSTECHHub review.\nReason: ${reason||'Please review FUSTECHHub Vendor Terms.'}\n\nVisit your Seller Dashboard to update your listing: ${dashUrl}\n\nYour Campus. Your Sellers. One Student Marketplace.`;
  const html=wrapWumiEmail({
    title:subject,
    badge:approved?'Product Live on FUSTECHHub':'Listing Needs Attention',
    badgeBg:approved?'#E3F4E8':'#FDE8E8',
    badgeColor:approved?'#1D5A30':'#7A1F1F',
    origin,
    bodyHtml:approved
      ?`<p style="margin:0 0 12px;font-size:16px;font-weight:600;color:#0F3378;">Hello ${escHtml(name)},</p>
        <p style="margin:0 0 12px;">Great news! Your product listing <strong>${escHtml(productName)}</strong> for <strong>${escHtml(vendor.business_name)}</strong> has been approved and is now live on the FUSTECHHub marketplace.</p>
        <p style="margin:0;">Keep your WhatsApp active and stock updated so customers enjoy fast service.</p>`
      :`<p style="margin:0 0 12px;font-size:16px;font-weight:600;color:#0F3378;">Hello ${escHtml(name)},</p>
        <p style="margin:0 0 12px;">Your product listing <strong>${escHtml(productName)}</strong> could not be published in its current form.</p>
        <div style="background:#FFF8E5;border:1px solid #EBD086;border-radius:10px;padding:12px 14px;margin:12px 0;"><strong>Reviewer Note:</strong> ${escHtml(reason||'Please review FUSTECHHub Vendor Terms.')}</div>
        <p style="margin:0;">You can edit and resubmit your product anytime from your Seller Dashboard.</p>`,
    ctaLabel:'View My Products',
    ctaUrl:dashUrl
  });
  return{subject,text,html,ctaUrl:dashUrl};
}

// ============================================================================
// HIGH-LEVEL SENDERS (Non-blocking, Idempotent, Logged, Resend-Ready)
// ============================================================================

export async function sendSellerRegistrationReceivedEmail(env,{vendor,origin,adminId=null,force=false}){
  const mail=buildSellerRegistrationReceivedEmail(vendor,origin);
  return sendAndLogSellerEmail(env,{
    vendorId:vendor.id,
    type:'seller_registration_received',
    eventKey:`reg_received:${vendor.id}`,
    toEmail:vendor.email,
    toName:vendor.full_name||vendor.business_name,
    subject:mail.subject,
    text:mail.text,
    html:mail.html,
    payload:{kind:'seller_registration_received',vendorId:vendor.id},
    adminId,
    force
  });
}

// Atomically claims, dispatches, and logs the seller approval email so duplicate clicks never double-send,
// and an email failure NEVER rolls back or invalidates the seller's approval.
export async function sendSellerApprovalEmail(env,{vendorId,adminId=null,origin,force=false}){
  const v=await env.DB.prepare('SELECT id,full_name,business_name,email,status,founding,founding_no,approval_email_status,approval_email_sent_at FROM vendors WHERE id=?').bind(vendorId).first();
  if(!v)throw Error('Vendor not found');
  if(v.status!=='approved')throw Error('Approval email can only be sent to an approved seller');
  if(!force&&v.approval_email_status==='sent'){
    return{ok:true,already_sent:true,status:'sent',sent_at:v.approval_email_sent_at};
  }
  if(force&&v.approval_email_sent_at&&Date.now()-Number(v.approval_email_sent_at)<30000){
    return{ok:false,cooldown:true,error:'Approval email was just sent a few seconds ago. Please wait 30 seconds before resending again.'};
  }

  const lockSql=force
    ?"UPDATE vendors SET approval_email_status='sending',approval_email_attempts=COALESCE(approval_email_attempts,0)+1 WHERE id=? AND status='approved' AND COALESCE(approval_email_status,'none')!='sending'"
    :"UPDATE vendors SET approval_email_status='sending',approval_email_attempts=COALESCE(approval_email_attempts,0)+1 WHERE id=? AND status='approved' AND COALESCE(approval_email_status,'none') NOT IN ('sent','sending')";
  const lock=await env.DB.prepare(lockSql).bind(vendorId).run();
  if(!lock.meta.changes){
    const cur=await env.DB.prepare('SELECT approval_email_status,approval_email_sent_at FROM vendors WHERE id=?').bind(vendorId).first();
    return{ok:cur?.approval_email_status==='sent',already_sent:cur?.approval_email_status==='sent',status:cur?.approval_email_status||'sending',sent_at:cur?.approval_email_sent_at||null};
  }

  const mail=buildSellerApprovalEmail(v,origin);
  const now=Date.now();
  const res=await dispatchTransactionalEmail(env,{
    toEmail:v.email,
    toName:v.full_name||v.business_name,
    subject:mail.subject,
    text:mail.text,
    html:mail.html
  }).catch(err=>({ok:false,provider:'unknown',error:err.message||'Unexpected network error while sending email'}));

  const payloadStr=JSON.stringify({kind:'seller_approval',vendorId});
  if(res.ok){
    await env.DB.prepare("UPDATE vendors SET approval_email_status='sent',approval_email_sent_at=?,approval_email_error=NULL,approval_email_message_id=? WHERE id=?").bind(now,res.messageId||null,vendorId).run();
    try{
      await env.DB.prepare("INSERT INTO email_logs(vendor_id,order_id,email_type,event_key,recipient,subject,provider,status,message_id,error,payload_json,triggered_by,created_at) VALUES(?,NULL,'seller_approval',?,?,?,?,'sent',?,NULL,?,?,?)")
        .bind(vendorId,`seller_approval:${vendorId}`,v.email,mail.subject,res.provider,res.messageId||null,payloadStr,adminId,now).run();
    }catch{
      await env.DB.prepare("INSERT INTO email_logs(vendor_id,email_type,recipient,subject,provider,status,message_id,error,triggered_by,created_at) VALUES(?,'seller_approval',?,?,?,'sent',?,NULL,?,?)")
        .bind(vendorId,v.email,mail.subject,res.provider,res.messageId||null,adminId,now).run();
    }
    return{ok:true,status:'sent',provider:res.provider,message_id:res.messageId||null,sent_at:now};
  }else{
    const errMsg=String(res.error||'Email delivery failed').slice(0,300);
    await env.DB.prepare("UPDATE vendors SET approval_email_status='failed',approval_email_error=? WHERE id=?").bind(errMsg,vendorId).run();
    try{
      await env.DB.prepare("INSERT INTO email_logs(vendor_id,order_id,email_type,event_key,recipient,subject,provider,status,message_id,error,payload_json,triggered_by,created_at) VALUES(?,NULL,'seller_approval',?,?,?,?,'failed',NULL,?,?,?,?)")
        .bind(vendorId,`seller_approval:${vendorId}`,v.email,mail.subject,res.provider||'unconfigured',errMsg,payloadStr,adminId,now).run();
    }catch{
      await env.DB.prepare("INSERT INTO email_logs(vendor_id,email_type,recipient,subject,provider,status,message_id,error,triggered_by,created_at) VALUES(?,'seller_approval',?,?,?,'failed',NULL,?,?,?)")
        .bind(vendorId,v.email,mail.subject,res.provider||'unconfigured',errMsg,adminId,now).run();
    }
    return{ok:false,status:'failed',provider:res.provider||'unconfigured',error:errMsg};
  }
}

export async function sendSellerRejectionEmail(env,{vendor,reason,origin,adminId=null,force=false}){
  const mail=buildSellerRejectionEmail(vendor,reason,origin);
  return sendAndLogSellerEmail(env,{
    vendorId:vendor.id,
    type:'seller_rejected',
    eventKey:`seller_rejected:${vendor.id}:${String(reason||'').slice(0,40)}`,
    toEmail:vendor.email,
    toName:vendor.full_name||vendor.business_name,
    subject:mail.subject,
    text:mail.text,
    html:mail.html,
    payload:{kind:'seller_rejected',vendorId:vendor.id,reason},
    adminId,
    force
  });
}

export async function sendSellerPasswordResetEmail(env,{vendor,resetUrl,origin}){
  const subject='Reset Your FUSTECHHub Seller Password';
  const name=vendor.full_name||vendor.business_name||'Seller';
  const text=`Hello ${name},\n\nWe received a request to reset your FUSTECHHub Seller Portal password.\n\nReset your password here (valid for 15 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email — your password will remain unchanged.\n\nYour Campus. Your Sellers. One Student Marketplace.`;
  const html=wrapWumiEmail({
    title:subject,badge:'Password Reset · Valid 15 Mins',origin,
    bodyHtml:`<p style="margin:0 0 12px;font-size:16px;font-weight:600;color:#0F3378;">Hello ${escHtml(name)},</p>
      <p style="margin:0 0 12px;">We received a request to reset the password for your FUSTECHHub seller account (<strong>${escHtml(vendor.business_name)}</strong>).</p>
      <p style="margin:0 0 12px;">Click the button below to choose a new password. For your security, this link expires in <strong>15 minutes</strong> and can only be used once.</p>
      <p style="margin:0;font-size:13.5px;color:#52658F;">If you did not request a password reset, you can safely ignore this message.</p>`,
    ctaLabel:'Reset Seller Password',ctaUrl:resetUrl
  });
  // Never store raw reset token in payload_json so tokens remain strictly ephemeral & private!
  return sendAndLogSellerEmail(env,{
    vendorId:vendor.id,
    type:'password_reset',
    eventKey:null,
    toEmail:vendor.email,
    toName:name,
    subject,
    text,
    html,
    payload:null,
    force:true
  });
}

export async function sendListingDecisionEmail(env,{vendor,productId=null,productName,decision,reason,origin,adminId=null,force=false}){
  const mail=buildListingDecisionEmail({vendor,productName,decision,reason,origin});
  return sendAndLogSellerEmail(env,{
    vendorId:vendor.id,
    type:'listing_'+decision,
    eventKey:`listing_${decision}:${vendor.id}:${productId||productName}`,
    toEmail:vendor.email,
    toName:vendor.full_name||vendor.business_name,
    subject:mail.subject,
    text:mail.text,
    html:mail.html,
    payload:{kind:'listing_decision',vendorId:vendor.id,productId,productName,decision,reason:reason||''},
    adminId,
    force
  });
}

export async function sendSellerNewOrderEmail(env,{vendor,orderId,orderNo,customerName,phone,zone,items,total,origin,adminId=null,force=false}){
  if(!vendor?.email)return{ok:false,skipped:true};
  const ref=orderNo||(orderId?'FUSTECHHub-V'+String(orderId).padStart(4,'0'):'');
  const mail=buildSellerNewOrderEmail({vendor,orderId,orderNo:ref,customerName,phone,zone,items,total,origin});
  return sendAndLogSellerEmail(env,{
    vendorId:vendor.id,
    orderId:orderId||null,
    type:'new_vendor_order',
    eventKey:orderId?`new_vendor_order:${orderId}`:`new_vendor_order:${ref}`,
    toEmail:vendor.email,
    toName:vendor.full_name||vendor.business_name,
    subject:mail.subject,
    text:mail.text,
    html:mail.html,
    payload:{kind:'new_vendor_order',vendorId:vendor.id,orderId:orderId||null,orderNo:ref},
    adminId,
    force
  });
}

export async function sendSellerOrderStatusEmail(env,{vendor,orderId,orderNo,decision,reason='',verifiedOrders=0,founding=0,origin,adminId=null,force=false}){
  if(!vendor?.email)return{ok:false,skipped:true};
  const ref=orderNo||(orderId?'FUSTECHHub-V'+String(orderId).padStart(4,'0'):'');
  const mail=buildSellerOrderStatusEmail({vendor,orderId,orderNo:ref,decision,reason,verifiedOrders,founding,origin});
  return sendAndLogSellerEmail(env,{
    vendorId:vendor.id,
    orderId:orderId||null,
    type:'order_verification_'+decision,
    eventKey:`order_verif_${decision}:${orderId||ref}:${decision==='rejected'?String(reason).slice(0,30):'done'}`,
    toEmail:vendor.email,
    toName:vendor.full_name||vendor.business_name,
    subject:mail.subject,
    text:mail.text,
    html:mail.html,
    payload:{kind:'order_status',vendorId:vendor.id,orderId:orderId||null,orderNo:ref,decision,reason:reason||''},
    adminId,
    force
  });
}

// Re-hydrates and resends any eligible seller notification from an email_logs row ID (Admin-only)
export async function resendLoggedSellerEmail(env,{logId,adminId,origin}){
  const row=await env.DB.prepare('SELECT * FROM email_logs WHERE id=?').bind(Number(logId)).first();
  if(!row)throw Error('Email log record not found');
  if(row.email_type==='password_reset'){
    throw Error('For security, password reset links are single-use and cannot be resent by an admin. Ask the seller to click "Forgot password?" on /vendor/.');
  }
  const v=await env.DB.prepare('SELECT id,full_name,business_name,email,status,founding,founding_no,reject_reason FROM vendors WHERE id=?').bind(row.vendor_id).first();
  if(!v)throw Error('The seller associated with this email no longer exists');

  if(row.email_type==='seller_approval'){
    return sendSellerApprovalEmail(env,{vendorId:v.id,adminId,origin,force:true});
  }
  if(row.email_type==='seller_registration_received'){
    return sendSellerRegistrationReceivedEmail(env,{vendor:v,origin,adminId,force:true});
  }
  if(row.email_type==='seller_rejected'){
    let p={};try{p=JSON.parse(row.payload_json||'{}')}catch{}
    return sendSellerRejectionEmail(env,{vendor:v,reason:p.reason||v.reject_reason||'',origin,adminId,force:true});
  }
  if(row.email_type==='new_vendor_order'){
    let p={};try{p=JSON.parse(row.payload_json||'{}')}catch{}
    const oid=Number(row.order_id||p.orderId||0);
    const o=oid?await env.DB.prepare('SELECT * FROM vendor_orders WHERE id=? AND vendor_id=?').bind(oid,v.id).first():null;
    if(!o)throw Error('Related seller order record was not found');
    const items=JSON.parse(o.items||'[]');
    return sendSellerNewOrderEmail(env,{
      vendor:v,orderId:o.id,orderNo:'FUSTECHHub-V'+String(o.id).padStart(4,'0'),
      customerName:o.customer_name,phone:o.phone,zone:o.zone,items,total:o.total,origin,adminId,force:true
    });
  }
  if(row.email_type.startsWith('order_verification_')){
    let p={};try{p=JSON.parse(row.payload_json||'{}')}catch{}
    const oid=Number(row.order_id||p.orderId||0);
    const o=oid?await env.DB.prepare('SELECT * FROM vendor_orders WHERE id=? AND vendor_id=?').bind(oid,v.id).first():null;
    if(!o)throw Error('Related seller order record was not found');
    const cntRow=await env.DB.prepare("SELECT COUNT(*) n FROM vendor_orders WHERE vendor_id=? AND status='done' AND verification_status='verified' AND verified_by IS NOT NULL").bind(v.id).first();
    const dec=row.email_type==='order_verification_verified'?'verified':'rejected';
    return sendSellerOrderStatusEmail(env,{
      vendor:v,orderId:o.id,orderNo:'FUSTECHHub-V'+String(o.id).padStart(4,'0'),
      decision:dec,reason:p.reason||o.verification_reject_reason||'',
      verifiedOrders:Number(cntRow?.n||0),founding:v.founding,origin,adminId,force:true
    });
  }
  if(row.email_type.startsWith('listing_')){
    let p={};try{p=JSON.parse(row.payload_json||'{}')}catch{}
    const dec=row.email_type.replace(/^listing_/,'');
    return sendListingDecisionEmail(env,{
      vendor:v,productId:p.productId||null,productName:p.productName||'Product Listing',
      decision:dec,reason:p.reason||'',origin,adminId,force:true
    });
  }
  throw Error(`Email type "${row.email_type}" cannot be resent automatically`);
}

// Admin Operational Alert Email
export async function notifyAdmins(env,{subject,badge,lines,ctaLabel,ctaPath='/admin/',origin}){
  try{
    const admins=(await env.DB.prepare('SELECT email FROM admins LIMIT 5').all()).results;
    if(!admins.length)return;
    const ctaUrl=cleanOrigin(origin)+ctaPath;
    const text=lines.join('\n')+`\n\nOpen FUSTECHHub Admin: ${ctaUrl}`;
    const bodyHtml=lines.map(l=>`<p style="margin:0 0 10px;">${escHtml(l)}</p>`).join('');
    const html=wrapWumiEmail({title:subject,badge,origin,bodyHtml,ctaLabel:ctaLabel||'Open FUSTECHHub Admin',ctaUrl});
    for(const a of admins){
      await dispatchTransactionalEmail(env,{toEmail:a.email,toName:'FUSTECHHub Admin',subject,text,html}).catch(()=>{});
    }
  }catch{}
}
