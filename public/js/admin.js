const $=s=>document.querySelector(s),view=$('#view'),J={'content-type':'application/json'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const naira=n=>'₦'+Number(n).toLocaleString('en-NG');
const intl=p=>{const d=String(p||'').replace(/\D/g,'');return d.startsWith('0')?'234'+d.slice(1):d};
const ono=x=>'FUSTECHHub-'+String(x.id).padStart(4,'0'),when=()=>S.delivery_time||'within the next few days';
const wa=(x,t)=>'https://wa.me/'+intl(x.phone)+'?text='+encodeURIComponent(t);
const paidMsg=x=>`Hello ${x.customer_name}, FUSTECHHub has confirmed your payment of ${naira(x.total)} for order ${ono(x)}. Thank you! Your order will be delivered ${when()}.`+(x.token?`\nYour receipt: ${location.origin}/receipt.html?id=${x.id}&t=${x.token}`:'');
const shipMsg=x=>`Hello ${x.customer_name}, your FUSTECHHub order ${ono(x)} is on its way to you. Delivery: ${when()}. Please keep your phone close so the rider can reach you.`;
let P=[],C=[],S={},VP=0,EF=0;const av=p=>p.seller_type!=='vendor'&&p.status==='available'&&p.quantity!==0;
const fmtD=ts=>ts?new Date(ts).toLocaleString('en-NG',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
const api=async(u,o)=>{const r=await fetch(u,o),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Something went wrong');return d};
const toast=(m,bad)=>{const t=$('#toast');t.textContent=m;t.className='toast show'+(bad?' bad':'');clearTimeout(t._t);t._t=setTimeout(()=>t.className='toast',3000)};
const load=async()=>{const[allP,cats,sets,verif,em]=await Promise.all([api('/api/products'),api('/api/categories'),api('/api/settings'),api('/api/admin-order-verification?filter=pending').catch(()=>({counts:{pending:0}})),api('/api/admin-emails?filter=failed').catch(()=>({counts:{failed:0}}))]);
  P=allP.filter(p=>p.seller_type!=='vendor');C=cats;S=sets;VP=verif.counts?.pending||0;EF=em.counts?.failed||0};
const TABS=['Overview','Products','Categories','Delivery','Orders','Order Verification','Vendors','Listings','Emails','Reserved','Settings','Account'];
function nav(t){$('#out').hidden=false;$('#tabs').innerHTML=TABS.map(x=>{const lbl=x==='Order Verification'&&VP?`Order Verification (${VP})`:x==='Emails'&&EF?`Emails (${EF} failed)`:x;return`<button class="ghost sm ${x===t?'on':''}" style="${x===t?'background:var(--mist)':''}" data-t="${x}">${lbl}</button>`}).join('');
  view.innerHTML='<div class="load">Loading…</div>';T[t]()}
$('#tabs').onclick=e=>e.target.dataset.t&&nav(e.target.dataset.t);
$('#out').onclick=async()=>{await api('/api/auth/logout',{method:'POST',headers:J,body:'{}'});location.reload()};
function login(){view.innerHTML=`<form id="lf" style="max-width:380px;margin:30px auto"><h2>Administrator login</h2><label>Email<input name="email" type="email" required autocomplete="username"></label><label>Password<input name="password" type="password" required autocomplete="current-password"></label><button class="btn" style="width:100%">Log in</button></form>`;
  $('#lf').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await api('/api/auth/login',{method:'POST',headers:J,body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});await load();nav('Overview')}catch(x){toast(x.message,1);b.disabled=false}}}
async function shrink(f,m=1000){const b=await createImageBitmap(f),s=Math.min(1,m/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*s);c.height=Math.round(b.height*s);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.8))}
const row=p=>`<div class="row">${p.image_key?`<img loading="lazy" src="/api/images/${p.image_key}" alt="">`:'<div class="ph"><img class="ph-mark" src="/assets/fustechhub-logo.png" alt="FUSTECHHub"></div>'}<div class="g"><b>${esc(p.name)}</b><br>${naira(p.price)} · ${esc(p.category)} · ${p.quantity<0?'Unlimited stock':'qty '+p.quantity} · ${av(p)?'Available':'Sold out'}${p.featured?' · ★':''}${p.is_new?' · New':''}${p.best_seller?' · Best':''}</div>
<button class="ghost sm" data-e="${p.id}">Edit</button><button class="ghost sm" data-d="${p.id}">Delete</button></div>`;
const T={
Overview(){const a=P.filter(av).length;view.innerHTML=`<div class="stats"><div><b>${P.length}</b>FUSTECHHub products</div><div><b>${a}</b>Available</div><div><b>${C.length}</b>Categories</div><div><b>${VP}</b>Orders awaiting verification</div></div>
  <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="np">+ Add product</button>${VP?`<button class="ghost" id="gov">Review Order Verification (${VP})</button>`:''}</p>${!S.whatsapp_number?'<p><b>Reminder:</b> add your WhatsApp number under Settings, or customers cannot place orders.</p>':''}`;$('#np').onclick=()=>pform();if($('#gov'))$('#gov').onclick=()=>nav('Order Verification')},
Products(){view.innerHTML=`<p><button class="btn" id="np">+ Add product</button></p>${P.map(row).join('')||'<p class="muted">No products yet.</p>'}`;$('#np').onclick=()=>pform();
  view.onclick=async e=>{const d=e.target.dataset;if(d.e)pform(P.find(p=>p.id==d.e));if(d.d&&confirm('Delete this product and its photo permanently?')){try{await api('/api/products/'+d.d,{method:'DELETE',headers:J});toast('Deleted');await load();nav('Products')}catch(x){toast(x.message,1)}}}},
Categories(){const dl=[...new Set(C.map(c=>c.collection))];view.innerHTML=`<form id="cf" class="row" style="flex-wrap:wrap"><input name="name" placeholder="Category name" required style="flex:2;min-width:140px"><input name="collection" list="cl" placeholder="Collection (jewels / bites / new)" required style="flex:2;min-width:140px"><datalist id="cl">${dl.map(x=>`<option value="${x}">`).join('')}</datalist><button class="btn sm">Add</button></form>
  ${C.map(c=>`<div class="row"><div class="g"><b>${esc(c.name)}</b> <span class="muted">· ${esc(c.collection)}</span></div><button class="ghost sm" data-r="${c.id}">Rename</button><button class="ghost sm" data-x="${c.id}">Delete</button></div>`).join('')}`;
  $('#cf').onsubmit=async e=>{e.preventDefault();try{await api('/api/categories',{method:'POST',headers:J,body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});toast('Added');await load();nav('Categories')}catch(x){toast(x.message,1)}};
  view.onclick=async e=>{const d=e.target.dataset,c=C.find(x=>x.id==(d.r||d.x));try{if(d.r){const n=prompt('New name',c.name);if(n){await api('/api/categories',{method:'PUT',headers:J,body:JSON.stringify({...c,name:n})});await load();nav('Categories')}}
    if(d.x&&confirm('Delete category?')){await api('/api/categories?id='+c.id,{method:'DELETE',headers:J});await load();nav('Categories')}}catch(x){toast(x.message,1)}}},
Account(){view.onclick=null;view.innerHTML=`<h2>Change password</h2><p class="muted">Use at least 10 characters. Any other devices logged in to your admin will be signed out.</p><form id="pf" style="max-width:420px"><label>Current password<input name="current" type="password" required autocomplete="current-password"></label><label>New password<input name="password" type="password" required minlength="10" autocomplete="new-password"></label><label>Repeat new password<input name="again" type="password" required minlength="10" autocomplete="new-password"></label><button class="btn">Change password</button></form><h2 style="margin-top:34px">Backup</h2><p class="muted">Download a copy of your store and keep it somewhere safe, such as Google Drive. The files contain customer phone numbers and addresses, so keep them private. Do this every couple of weeks.</p><p><a class="btn" href="/api/backup?what=data">Download store backup</a> <a class="ghost" href="/api/backup?what=photos">Download photos backup</a></p>`;
  $('#pf').onsubmit=async e=>{e.preventDefault();const b=e.submitter,d=Object.fromEntries(new FormData(e.target));if(d.password!==d.again)return toast('The new passwords do not match',1);b.disabled=true;
    try{await api('/api/auth/password',{method:'POST',headers:J,body:JSON.stringify({current:d.current,password:d.password})});toast('Password changed');e.target.reset()}catch(x){toast(x.message,1)}b.disabled=false}},
async Vendors(){try{const d=await api('/api/admin-vendors'),f=window._vf||'pending',L=d.vendors.filter(v=>f==='all'||(f==='other'?['rejected','suspended'].includes(v.status):v.status===f)),lab={pending:'Pending',approved:'Approved',awaiting_terms:'Awaiting future terms',rejected:'Rejected',suspended:'Suspended'},chip=(k,t)=>`<a href="#" data-vf="${k}" class="${f===k?'on':''}">${t}</a>`;
  const feeTag=v=>{if(!v.founding)return'';const fi=v.fee||{};if(fi.state==='paid')return' <span class="tag" style="position:static;display:inline-block;background:#1d5a30">₦5,000 Fee Paid</span>';if(fi.state==='overdue')return' <span class="tag" style="position:static;display:inline-block;background:#9b2c2c">₦5,000 Fee OVERDUE</span>';if(fi.state==='due')return` <span class="tag" style="position:static;display:inline-block;background:#8a6200">₦5,000 Fee Due (${fi.days_left}d left)</span>`;return''};
  const emailTag=v=>{if(v.status!=='approved')return'';if(v.approval_email_status==='sent')return` <span class="tag" style="position:static;display:inline-block;background:#1d5a30">Approval Email Sent${v.approval_email_sent_at?' · '+esc(fmtD(v.approval_email_sent_at)):''}</span>`;if(v.approval_email_status==='failed')return' <span class="tag" style="position:static;display:inline-block;background:#9b2c2c">Approval Email Failed</span>';return' <span class="tag" style="position:static;display:inline-block;background:#8a6200">Approval Email Not Sent</span>'};
  const failedEmails=d.vendors.filter(v=>v.status==='approved'&&v.approval_email_status==='failed').length;
  view.innerHTML=`<div class="stats"><div><b>${d.founding.used}/${d.founding.limit}</b>Founding spaces used</div><div><b>${d.vendors.filter(v=>v.status==='pending').length}</b>Pending applications</div><div><b>${d.vendors.filter(v=>v.fee?.state==='due'||v.fee?.state==='overdue').length}</b>₦5,000 Fee Due / Overdue</div><div><b>${failedEmails}</b>Failed approval emails</div></div><div class="chips" style="margin-top:14px">${chip('pending','Pending')}${chip('approved','Approved')}${chip('awaiting_terms','Awaiting terms')}${chip('other','Rejected / suspended')}${chip('all','All')}</div>`
  +(L.map(v=>`<div class="row" style="display:block"><b>${esc(v.business_name)}</b> <span class="tag" style="position:static;display:inline-block;margin-left:6px">${lab[v.status]}</span>${v.founding?` <span class="tag" style="position:static;display:inline-block;background:var(--royal)">Founding #${v.founding_no}</span>`:''}${feeTag(v)}${emailTag(v)}<br>
  <span class="muted">${esc(v.full_name)} · ${esc(v.category)} · ${esc(v.location)} · <b>Admin-Verified Orders: ${v.successful_orders||0}/6</b>${v.pending_verif_orders?` (${v.pending_verif_orders} awaiting verification)`:''}</span><br>${esc(v.description)}<br>
  <span class="muted">${esc(v.email)} · WhatsApp ${esc(v.whatsapp)} · Phone ${esc(v.phone)}<br>Payment: ${esc(v.bank_name)} · ${esc(v.account_number)} · ${esc(v.account_name)}</span>
  ${v.approval_email_status==='failed'&&v.approval_email_error?`<div style="margin-top:6px;background:#fde8e8;border:1px solid #f5c2c2;color:#7a1f1f;padding:7px 10px;border-radius:8px;font-size:.84rem"><b>Email Delivery Failed:</b> ${esc(v.approval_email_error)}</div>`:''}
  ${v.flags?`<br><b style="color:#9b2c2c">Warning: mentions reserved words: ${esc(JSON.parse(v.flags).join(', '))}</b>`:''}${v.reject_reason?`<br><span class="muted">Reason: ${esc(v.reject_reason)}</span>`:''}
  <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${['pending','rejected'].includes(v.status)?`<button class="btn sm" data-va="approve" data-id="${v.id}">Approve</button>`:''}${['pending','awaiting_terms'].includes(v.status)?`<button class="ghost sm" data-va="reject" data-id="${v.id}">Reject</button>`:''}${v.status==='approved'&&v.approval_email_status!=='sent'?`<button class="btn sm" data-va="retry_approval_email" data-id="${v.id}">${v.approval_email_status==='failed'?'Retry Approval Email':'Send Approval Email'}</button>`:''}${v.status==='approved'&&v.approval_email_status==='sent'?`<button class="ghost sm" data-va="resend_approval_email" data-id="${v.id}">Resend Approval Email</button>`:''}${v.status==='approved'?`<button class="ghost sm" data-va="suspend" data-id="${v.id}">Suspend</button>`:''}${v.status==='suspended'?`<button class="btn sm" data-va="reactivate" data-id="${v.id}">Reactivate</button>`:''}${v.founding&&!v.fee_paid_at&&(v.successful_orders>=6||v.fee?.state==='due'||v.fee?.state==='overdue')?`<button class="btn sm" data-va="mark_fee_paid" data-id="${v.id}">Confirm ₦5,000 Fee Paid</button>`:''}<button class="ghost sm" data-vp="${v.id}">Preview Email</button><a class="ghost sm" target="_blank" rel="noopener" href="https://wa.me/${esc(v.whatsapp)}">WhatsApp</a><button class="ghost sm" style="border-color:#e0b4b4;color:#9b2c2c" data-va="delete" data-id="${v.id}" data-bn="${esc(v.business_name)}" data-em="${esc(v.email)}">Delete Seller</button></div></div>`).join('')||'<p class="muted">Nothing here.</p>')
  +'<div id="emailModal"></div>';
  view.onclick=async e=>{
    const closeBtn=e.target.closest('#closeEmModal');if(closeBtn){e.preventDefault();$('#emailModal').innerHTML='';return}
    const pvBtn=e.target.closest('[data-vp]');
    if(pvBtn){
      e.preventDefault();
      try{
        const p=await api('/api/admin-vendors?preview_email='+pvBtn.dataset.vp);
        $('#emailModal').innerHTML=`<div style="position:fixed;inset:0;background:rgba(11,37,89,.58);z-index:99;display:flex;align-items:center;justify-content:center;padding:18px"><div style="background:#fff;border-radius:16px;max-width:680px;width:100%;max-height:90vh;overflow:auto;padding:20px;border:1px solid var(--mist)"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px"><b>Approval Email Preview · ${esc(p.vendor.email)}</b><button class="ghost sm" id="closeEmModal">Close</button></div><div class="muted" style="font-size:.86rem;margin-bottom:10px"><b>Subject:</b> ${esc(p.email.subject)}<br><b>Status:</b> ${esc(p.vendor.approval_email_status||'none')}${p.vendor.approval_email_sent_at?' ('+esc(fmtD(p.vendor.approval_email_sent_at))+')':''}</div><iframe style="width:100%;height:480px;border:1px solid var(--mist);border-radius:12px" srcdoc="${esc(p.email.html)}"></iframe></div></div>`;
      }catch(x){toast(x.message,1)}
      return;
    }
    const t=e.target.closest('[data-vf],[data-va]');if(!t)return;e.preventDefault();const q=t.dataset;try{if(q.vf){window._vf=q.vf;return nav('Vendors')}
    let reason='';if(['reject','suspend'].includes(q.va)){reason=prompt('Reason (the vendor will see this):');if(!reason)return}
    if(q.va==='approve'&&!confirm('Approve this vendor and automatically send their FUSTECHHub approval email?'))return;
    if(q.va==='retry_approval_email'&&!confirm('Send the FUSTECHHub Seller Approval Email to this vendor now?'))return;
    if(q.va==='resend_approval_email'&&!confirm('This seller already received an approval email. Are you sure you want to resend a fresh copy to their inbox?'))return;
    if(q.va==='mark_fee_paid'&&!confirm('Confirm that this vendor has paid the one-time ₦5,000 Founding Vendor registration fee?'))return;
    if(q.va==='delete'){
      if(!confirm(`Permanently delete seller "${q.bn}" (${q.em})?\n\nThis will permanently remove their seller account, sessions, products, product photos, and seller orders, and free up their Founding Vendor slot.`))return;
      const typed=prompt(`Type DELETE to confirm permanent removal of "${q.bn}":`);
      if(String(typed||'').trim()!=='DELETE')return toast('Deletion cancelled');
    }
    t.disabled=true;
    const r=await api('/api/admin-vendors',{method:'PUT',headers:J,body:JSON.stringify({id:q.id,action:q.va,reason})});
    if(q.va==='approve'){
      if(r.email?.ok)toast('Vendor approved & approval email sent!');
      else toast('Vendor approved! Email failed ('+(r.email?.error||'check email settings')+') — you can click Retry.',1);
      window._vf='approved';
    }else if(q.va==='retry_approval_email'||q.va==='resend_approval_email'){
      if(r.email?.ok)toast('Approval email sent successfully!');
      else toast('Email delivery failed: '+(r.email?.error||'check email settings'),1);
    }else if(q.va==='delete'){
      toast('Seller account permanently deleted');
      await load();
    }else toast('Done');
    nav('Vendors')}catch(x){toast(x.message,1);nav('Vendors')}}}catch(x){toast(x.message,1)}},
async 'Order Verification'(){
  try{
    const f=window._ovf||'pending',d=await api('/api/admin-order-verification?filter='+f);
    VP=d.counts.pending||0;
    const chip=(k,lbl)=>`<a href="#" data-ovf="${k}" class="${f===k?'on':''}">${lbl}</a>`;
    const stLbl=o=>{
      if(o.verification_status==='verified'&&o.status==='done')return'<span class="tag" style="position:static;display:inline-block;background:#1d5a30">Done · Verified</span>';
      if(o.verification_status==='rejected')return'<span class="tag" style="position:static;display:inline-block;background:#9b2c2c">Verification Rejected</span>';
      if(o.status==='delivered'&&o.verification_status==='pending_verification')return'<span class="tag" style="position:static;display:inline-block;background:#8a6200">Delivered · Awaiting Admin Verification</span>';
      return`<span class="tag" style="position:static;display:inline-block">${esc(o.status)}</span>`;
    };
    view.innerHTML=`<div class="stats">
      <div><b>${d.counts.pending}</b>Awaiting Verification</div>
      <div><b>${d.counts.verified}</b>Verified Completed Orders</div>
      <div><b>${d.counts.rejected}</b>Rejected Verifications</div>
    </div>
    <p class="muted" style="margin:14px 0 10px">Review seller orders marked as <b>Delivered</b>. Clicking <b>Mark as Done</b> officially completes the order, records your admin verification timestamp, and increments that seller’s successful order count by <b>+1</b>.</p>
    <div class="chips">
      ${chip('pending',`Pending Verification (${d.counts.pending})`)}
      ${chip('verified',`Verified History (${d.counts.verified})`)}
      ${chip('rejected',`Rejected (${d.counts.rejected})`)}
      ${chip('all_vendor','All Seller Orders')}
    </div>`
    +(d.orders.map(o=>{
      const items=JSON.parse(o.items||'[]'),oid='FUSTECHHub-V'+String(o.id).padStart(4,'0');
      return`<div class="row" style="display:block;padding:16px;border-radius:12px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
          <div>
            <b style="font-size:1.05rem">${oid}</b> · Seller: <b>${esc(o.vendor_name)}</b>${o.founding?` <span class="muted">(Founding #${o.founding_no} · Verified orders: ${o.vendor_verified_orders}/6)</span>`:''}
            <div style="margin-top:4px">${stLbl(o)}</div>
          </div>
          <b class="price" style="font-size:1.15rem">${naira(o.total)}</b>
        </div>
        <div style="margin:10px 0;padding:10px 12px;background:#F8FAFE;border:1px solid var(--mist);border-radius:8px;font-size:.9rem">
          <div><b>Customer:</b> ${esc(o.customer_name)} · Phone: <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · Address: ${esc(o.address)}${o.zone?` (${esc(o.zone)})`:''}</div>
          <div style="margin-top:4px"><b>Items &amp; Quantity:</b> ${items.map(i=>`${esc(i.name)} × ${i.qty} (${naira(i.price*i.qty)})`).join(' · ')}</div>
          <div class="muted" style="margin-top:6px;font-size:.84rem">
            <b>Order Placed:</b> ${fmtD(o.created_at)} &nbsp;|&nbsp;
            <b>Seller Marked Delivered:</b> ${fmtD(o.delivered_at)}
            ${o.verified_at?` &nbsp;|&nbsp; <b>${o.verification_status==='verified'?'Verified':'Reviewed'} By:</b> ${esc(o.verified_by_email||'Admin #'+o.verified_by)} on ${fmtD(o.verified_at)}`:''}
          </div>
        </div>
        ${o.verification_reject_reason?`<div style="color:#9b2c2c;font-size:.88rem;margin-bottom:8px"><b>Rejection reason:</b> ${esc(o.verification_reject_reason)}</div>`:''}
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${o.status==='delivered'&&o.verification_status==='pending_verification'?`
            <button class="btn sm" data-ova="verify_done" data-id="${o.id}">Mark as Done</button>
            <button class="ghost sm" data-ova="reject_verification" data-id="${o.id}">Reject Verification</button>
          `:''}
          <a class="ghost sm" target="_blank" rel="noopener" href="https://wa.me/${esc(intl(o.phone))}">WhatsApp Customer</a>
          <a class="ghost sm" target="_blank" rel="noopener" href="https://wa.me/${esc(intl(o.vendor_whatsapp))}">WhatsApp Seller</a>
          <a class="ghost sm" target="_blank" rel="noopener" href="/receipt.html?vid=${o.id}&t=${encodeURIComponent(o.token)}">View Receipt</a>
        </div>
      </div>`;
    }).join('')||'<p class="muted">No orders in this list right now.</p>');

    view.onclick=async e=>{
      const ft=e.target.closest('[data-ovf]');
      if(ft){e.preventDefault();window._ovf=ft.dataset.ovf;return nav('Order Verification')}
      const bt=e.target.closest('[data-ova]');
      if(!bt)return;
      e.preventDefault();
      const act=bt.dataset.ova,id=bt.dataset.id;
      let reason='';
      if(act==='reject_verification'){
        reason=prompt('Give the reason why this order cannot be verified as completed (the seller will see this reason):');
        if(!reason)return;
      }else if(!confirm('Confirm this order was genuinely delivered and mark it as Done? This will increment the seller’s verified successful order count by +1.')){
        return;
      }
      bt.disabled=true;
      try{
        const r=await api('/api/admin-order-verification',{method:'PUT',headers:J,body:JSON.stringify({id,action:act,reason})});
        await load();
        toast(act==='verify_done'?`Verified & Done! Seller now has ${r.vendor_successful_orders} verified order(s).`:'Verification rejected — seller order count unchanged.');
        nav('Order Verification');
      }catch(x){toast(x.message,1);bt.disabled=false}
    };
  }catch(x){toast(x.message,1)}
},
async Reserved(){try{const d=await api('/api/admin-market');
  view.innerHTML=`<p class="muted">All permitted categories are open to approved sellers. Product moderation remains active. Exclusivity and reserved-word controls are disabled.</p><h3>Marketplace categories</h3>${d.categories.map(c=>`<div class="row"><div class="g"><b>${esc(c.name)}</b></div><label class="ck" style="margin:0"><input type="checkbox" disabled data-rc="${c.id}" ${c.reserved?'checked':''}> Exclusivity disabled</label></div>`).join('')}
  <form id="mc" class="row"><input name="name" placeholder="New category name" required maxlength="40"><button class="btn sm">Add</button></form>
  <h3>Legacy reserved words (disabled)</h3><div class="chips">${d.terms.map(t=>`<a href="#" data-dt="${t.id}">${esc(t.term)} ✕</a>`).join('')}</div>
  <form id="tf" class="row" hidden><input name="term" placeholder="Add a reserved word, e.g. plantain chips" required maxlength="40"><button class="btn sm">Add</button></form>`;
  view.onchange=async e=>{if(e.target.dataset.rc){try{await api('/api/admin-market',{method:'PUT',headers:J,body:JSON.stringify({id:e.target.dataset.rc,reserved:e.target.checked?1:0})});toast('Saved')}catch(x){toast(x.message,1)}}};
  view.onclick=async e=>{const t=e.target.closest('[data-dt]');if(!t)return;e.preventDefault();if(!confirm('Remove this reserved word?'))return;try{await api('/api/admin-market?term_id='+t.dataset.dt,{method:'DELETE',headers:J});nav('Reserved')}catch(x){toast(x.message,1)}};
  const post=(id,key,body)=>{$(id).onsubmit=async e=>{e.preventDefault();try{await api('/api/admin-market',{method:'POST',headers:J,body:JSON.stringify({type:key,...Object.fromEntries(new FormData(e.target))})});nav('Reserved')}catch(x){toast(x.message,1)}}};post('#mc','category');post('#tf','term')}catch(x){toast(x.message,1)}},
async Emails(){
  try{
    const f=window._emf||'all',d=await api('/api/admin-emails?filter='+f);
    EF=d.counts.failed||0;
    const chip=(k,lbl)=>`<a href="#" data-emf="${k}" class="${f===k?'on':''}">${lbl}</a>`;
    const typeLabel={
      seller_registration_received:'Seller Registration Received',
      seller_approval:'Seller Registration Approved',
      seller_rejected:'Seller Registration Rejected',
      new_vendor_order:'New Order Notification',
      order_verification_verified:'Order Verified (Done)',
      order_verification_rejected:'Order Verification Rejected',
      listing_approved:'Product Listing Approved',
      listing_rejected:'Product Listing Rejected',
      listing_removed:'Product Listing Removed',
      password_reset:'Seller Password Reset'
    };
    view.innerHTML=`<div class="stats">
      <div><b>${d.counts.total}</b>Total Emails Logged</div>
      <div><b>${d.counts.sent}</b>Delivered / Sent</div>
      <div><b>${d.counts.failed}</b>Failed (Actionable)</div>
    </div>
    <p class="muted" style="margin:14px 0 10px">Audit trail of all FUSTECHHub seller notifications. Failed emails never cancel an order or seller approval. Click <b>Resend Email</b> to dispatch a fresh copy (protected by a 30-second duplicate cooldown).</p>
    <div class="chips">
      ${chip('all',`All (${d.counts.total})`)}
      ${chip('failed',`Failed (${d.counts.failed})`)}
      ${chip('sent',`Sent (${d.counts.sent})`)}
      ${chip('orders','Order Emails')}
      ${chip('sellers','Seller Account Emails')}
    </div>`
    +(d.logs.map(l=>`<div class="row" style="display:block;padding:14px;border-radius:12px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
        <div>
          <b>${esc(typeLabel[l.email_type]||l.email_type)}</b>
          <span class="tag" style="position:static;display:inline-block;margin-left:6px;background:${l.status==='sent'?'#1d5a30':'#9b2c2c'}">${l.status==='sent'?'Sent':'Failed'}</span>
          ${l.order_ref?`<span class="tag" style="position:static;display:inline-block;margin-left:4px;background:var(--royal)">${esc(l.order_ref)}</span>`:''}
          <div class="muted" style="font-size:.86rem;margin-top:3px">
            <b>Recipient:</b> ${esc(l.recipient)}${l.vendor_name?` · <b>Seller:</b> ${esc(l.vendor_name)}`:''} · <b>Time:</b> ${esc(fmtD(l.created_at))} · <b>Provider:</b> ${esc(l.provider)}
          </div>
          <div style="font-size:.9rem;margin-top:4px"><b>Subject:</b> ${esc(l.subject)}</div>
        </div>
        ${l.can_resend?`<button class="${l.status==='failed'?'btn':'ghost'} sm" data-emr="${l.id}" data-rec="${esc(l.recipient)}">${l.status==='failed'?'Retry / Resend Email':'Resend Email'}</button>`:'<span class="muted" style="font-size:.8rem">Single-use security link</span>'}
      </div>
      ${l.error?`<div style="margin-top:8px;background:#fde8e8;border:1px solid #f5c2c2;color:#7a1f1f;padding:7px 10px;border-radius:8px;font-size:.84rem"><b>Failure reason:</b> ${esc(l.error)}</div>`:''}
    </div>`).join('')||'<p class="muted">No email logs match this filter yet.</p>');

    view.onclick=async e=>{
      const fc=e.target.closest('[data-emf]');
      if(fc){e.preventDefault();window._emf=fc.dataset.emf;return nav('Emails')}
      const rb=e.target.closest('[data-emr]');
      if(!rb)return;
      e.preventDefault();
      if(!confirm(`Resend this notification email to ${rb.dataset.rec} now?`))return;
      rb.disabled=true;
      try{
        const r=await api('/api/admin-emails',{method:'POST',headers:J,body:JSON.stringify({log_id:Number(rb.dataset.emr)})});
        await load();
        if(r.email?.ok)toast('Email resent successfully to '+rb.dataset.rec+'!');
        else toast('Email resend failed: '+(r.email?.error||'check email provider settings'),1);
        nav('Emails');
      }catch(x){toast(x.message,1);rb.disabled=false}
    };
  }catch(x){toast(x.message,1)}
},
async Listings(){try{const f=window._lf||'pending',[L,m]=await Promise.all([api('/api/admin-listings?status='+f),api('/api/admin-market')]),open=m.categories,lab={pending:'Awaiting review',approved:'Approved',rejected:'Rejected',removed:'Removed'},chip=(k,t)=>`<a href="#" data-lf="${k}" class="${f===k?'on':''}">${t}</a>`;
  view.innerHTML=`<div class="chips">${chip('pending','Awaiting review')}${chip('approved','Approved')}${chip('rejected','Rejected')}${chip('removed','Removed')}${chip('all','All')}</div><p class="muted">Approved vendor listings appear automatically on the FUSTECHHub marketplace (unless a vendor is suspended, switched off, out of stock, or overdue on their ₦5,000 Founding Vendor fee). Check that each photo and description matches the listing’s selected product category.</p>`
  +(L.map(l=>`<div class="row" style="align-items:flex-start"><img src="/api/images/${esc(l.image_key)}" alt="" style="width:96px;height:96px;object-fit:cover;border-radius:10px"><div class="g"><b>${esc(l.name)}</b> · ₦${Number(l.price).toLocaleString('en-NG')} <span class="tag" style="position:static;display:inline-block;margin-left:6px">${lab[l.status]}</span><br><span class="muted">${esc(l.vendor)} · ${esc(l.category)}${l.quantity<0?' · unlimited':' · '+l.quantity+' in stock'}${!l.available?' · out of stock':''}${!l.active?' · switched off':''}</span><br>${esc(l.description)}
  ${l.hits.length?`<br><b style="color:#9b2c2c">Warning: reserved words found: ${esc(l.hits.join(', '))}</b>`:''}${l.reject_reason?`<br><span class="muted">Reason: ${esc(l.reject_reason)}</span>`:''}
  <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">${l.status!=='approved'?`<button class="btn sm" data-la="approve" data-id="${l.id}">Approve</button>`:''}${l.status!=='rejected'?`<button class="ghost sm" data-la="reject" data-id="${l.id}">Reject</button>`:''}${l.status!=='removed'?`<button class="ghost sm" data-la="remove" data-id="${l.id}">Remove</button>`:''}
  <select data-s="${l.id}" style="width:auto;padding:6px">${open.map(c=>`<option value="${c.id}" ${c.name===l.category?'selected':''}>${esc(c.name)}</option>`).join('')}</select><button class="ghost sm" data-la="reclassify" data-id="${l.id}">Move category</button></div></div></div>`).join('')||'<p class="muted">Nothing here.</p>');
  view.onclick=async e=>{const t=e.target.closest('[data-lf],[data-la]');if(!t)return;e.preventDefault();const q=t.dataset;try{if(q.lf){window._lf=q.lf;return nav('Listings')}
    const body={id:q.id,action:q.la};if(['reject','remove'].includes(q.la)){body.reason=prompt('Reason (the vendor will see this):');if(!body.reason)return}
    if(q.la==='reclassify')body.category_id=view.querySelector('select[data-s="'+q.id+'"]').value;
    await api('/api/admin-listings',{method:'PUT',headers:J,body:JSON.stringify(body)});toast('Done');nav('Listings')}catch(x){toast(x.message,1)}}}catch(x){toast(x.message,1)}},
async Delivery(){try{const Z=await api('/api/zones');view.innerHTML=`<p class="muted">Add the areas you deliver to and what you charge. Customers pick their area at checkout and the fee is added to their total. Leave the fee empty to confirm it on WhatsApp.</p><form id="zf" class="row" style="flex-wrap:wrap"><input name="name" placeholder="Area (e.g. Lagos Island)" required maxlength="60" style="flex:2;min-width:150px"><input name="fee" type="number" min="0" step="50" inputmode="numeric" placeholder="Fee ₦ (empty = confirm later)" style="flex:2;min-width:150px"><button class="btn sm">Add</button></form>${Z.map(z=>`<div class="row"><div class="g"><b>${esc(z.name)}</b> · ${z.fee==null?'confirm on WhatsApp':naira(z.fee)}</div><button class="ghost sm" data-ez="${z.id}">Edit fee</button><button class="ghost sm" data-dz="${z.id}">Delete</button></div>`).join('')}`;
  $('#zf').onsubmit=async e=>{e.preventDefault();try{await api('/api/zones',{method:'POST',headers:J,body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});toast('Added');nav('Delivery')}catch(x){toast(x.message,1)}};
  view.onclick=async e=>{const d=e.target.dataset,z=Z.find(q=>q.id==(d.ez||d.dz));try{if(d.ez){const f=prompt('New fee in ₦ (leave empty = confirm on WhatsApp)',z.fee??'');if(f!==null){await api('/api/zones',{method:'PUT',headers:J,body:JSON.stringify({id:z.id,name:z.name,fee:f})});nav('Delivery')}}if(d.dz&&confirm('Delete this area?')){await api('/api/zones?id='+z.id,{method:'DELETE',headers:J});nav('Delivery')}}catch(x){toast(x.message,1)}}}catch(x){toast(x.message,1)}},
async Orders(){try{const o=await api('/api/orders'),st=window._ov||'active',act=o.filter(x=>x.status!=='done'),dn=o.filter(x=>x.status==='done'),L=st==='done'?dn:act,lab={new:'Pending',paid:'Paid',done:'Done'};
  view.innerHTML=`<div class="chips"><a href="#" data-ov="active" class="${st==='active'?'on':''}">Active (${act.length})</a><a href="#" data-ov="done" class="${st==='done'?'on':''}">Done (${dn.length})</a></div><p class="muted">Marking an order as paid reduces the stock of products that have a stock number. Unlimited products are not affected.</p>${st==='done'&&dn.length?'<p><button class="ghost sm" data-clr="1">Delete all done orders</button></p>':''}`
  +(L.map(x=>`<div class="row" style="display:block"><b>FUSTECHHub-${String(x.id).padStart(4,'0')} · ${esc(x.customer_name)}</b> · ${naira(x.total)} <span class="tag" style="position:static;display:inline-block;margin-left:6px">${lab[x.status]||'Pending'}</span><br><span class="muted">${new Date(x.created_at).toLocaleString()}${x.phone?' · '+esc(x.phone):''} · ${esc(x.location)}</span><br>${JSON.parse(x.items).map(i=>`${esc(i.name)} ×${i.qty}`).join(', ')}${x.subtotal!=null?`<br><span class="muted">Items ${naira(x.subtotal)} + delivery ${x.delivery_fee==null?'to be confirmed':naira(x.delivery_fee)}</span>`:''}
  <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${(x.status||'new')==='new'?`<button class="btn sm" data-st="paid" data-id="${x.id}">Mark paid</button>`:''}${x.status==='done'?`<button class="ghost sm" data-st="paid" data-id="${x.id}">Reopen</button>`:`<button class="btn sm" data-st="done" data-id="${x.id}">Mark done</button>`}${(x.status==='paid'||x.status==='done')&&x.phone?`<a class="ghost sm" target="_blank" rel="noopener" href="${wa(x,paidMsg(x))}">WhatsApp: payment received</a><a class="ghost sm" target="_blank" rel="noopener" href="${wa(x,shipMsg(x))}">WhatsApp: on the way</a>`:''}${x.token?`<a class="ghost sm" target="_blank" rel="noopener" href="/receipt.html?id=${x.id}&t=${x.token}&o=1">Receipt image</a>`:''}<button class="ghost sm" data-del="${x.id}">Delete</button></div></div>`).join('')||'<p class="muted">Nothing here. Orders appear when a customer taps “Order via WhatsApp”.</p>');
  view.onclick=async e=>{const t=e.target.closest('[data-ov],[data-st],[data-del],[data-clr]');if(!t)return;e.preventDefault();const d=t.dataset;
    try{if(d.ov){window._ov=d.ov;return nav('Orders')}
      if(d.st){const r=await api('/api/orders',{method:'PUT',headers:J,body:JSON.stringify({id:d.id,status:d.st})});if(r.short&&r.short.length){await load();nav('Orders');return toast('Marked, but stock ran out for: '+r.short.join(', ')+'. Check with the customer.',1)}}
      else if(d.del){if(!confirm('Delete this order permanently?'))return;await api('/api/orders?id='+d.del,{method:'DELETE',headers:J})}
      else if(d.clr){if(!confirm('Delete ALL done orders permanently?'))return;await api('/api/orders?done=1',{method:'DELETE',headers:J})}
      await load();toast('Done');nav('Orders')}catch(x){toast(x.message,1)}}}catch(x){toast(x.message,1)}},
Settings(){const f=[['store_state','FUSTECHHub store state (exact Nigerian state name, or FCT)'],['store_city','FUSTECHHub store city / town'],['hero_title','Homepage headline (big text on the top banner)'],['hero_subtitle','Homepage short welcome text'],['delivery_time','Delivery time shown in your customer messages (e.g. within 2 to 4 working days)'],['vendor_product_limit','Most products one vendor may list (default 30)'],['whatsapp_number','WhatsApp Business number (digits with country code, e.g. 234XXXXXXXXXX)'],['promo_text','Homepage promotional banner text'],['contact_phone','Contact phone'],['contact_email','Contact email'],['instagram_url','Instagram link (https://…)'],['tiktok_url','TikTok link'],['facebook_url','Facebook link']];
  view.innerHTML=`<form id="sf">${f.map(([k,l])=>`<label>${l}${k==='store_state'?`<select name="store_state"><option value="">Location not yet provided</option>${FUSTECHHub_STATES.map(x=>`<option ${x===S.store_state?'selected':''}>${esc(x)}</option>`).join('')}</select>`:`<input name="${k}" maxlength="${k==='store_city'?60:300}" value="${esc(S[k])}">`}</label>`).join('')}<label>Homepage banner photo (optional, wide landscape photo works best)<input type="file" id="hf" accept="image/*"></label>${S.hero_image?'<img class="pv" src="/api/images/'+S.hero_image+'" alt=""><label class="ck"><input type="checkbox" id="hrm"> Remove current banner photo</label>':''}<button class="btn">Save settings</button></form>`;
  $('#sf').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const d=Object.fromEntries(new FormData(e.target)),fl=$('#hf').files[0];
    if(fl){const fd=new FormData();fd.append('file',await shrink(fl,1600),'hero.jpg');d.hero_image=(await api('/api/upload',{method:'POST',body:fd})).key}else if($('#hrm')&&$('#hrm').checked)d.hero_image='';
    await api('/api/settings',{method:'PUT',headers:J,body:JSON.stringify(d)});toast('Saved');await load();nav('Settings')}catch(x){toast(x.message,1);b.disabled=false}}}};
function pform(p={}){const o=(v,l,s)=>`<option value="${v}" ${s?'selected':''}>${l}</option>`;
  view.onclick=null;view.innerHTML=`<div class="product-editor"><h2>${p.id?'Edit':'Add'} product</h2><p class="muted">Add clear product details so customers can shop with confidence.</p><form id="f" class="product-form"><label>Photo (take one or choose from gallery)<input type="file" id="file" accept="image/*"></label><img id="pv" class="pv" alt="" ${p.image_key?`src="/api/images/${p.image_key}"`:'hidden'}>
  <label>Name<input name="name" required minlength="2" maxlength="120" value="${esc(p.name)}"></label><label>Price (₦)<input name="price" type="number" min="1" step="1" required inputmode="numeric" value="${p.price??''}"></label>
  <label class="ck"><input type="checkbox" name="unlimited" id="ul" ${!p.id||p.quantity<0?'checked':''}> Unlimited: customers can order any amount</label><label id="ql">How many in stock<input name="quantity" id="qn" type="number" min="0" step="1" inputmode="numeric" value="${p.quantity>=0?p.quantity:1}"></label>
  <label>Category<select name="category_id" required>${C.map(c=>o(c.id,esc(c.name)+' ('+esc(c.collection)+')',c.id==p.category_id)).join('')}</select></label>
  <label>Description<textarea name="description" rows="4" maxlength="2000">${esc(p.description)}</textarea></label>
  <label>Status<select name="status">${o('available','Available',p.status!=='sold_out')}${o('sold_out','Sold out',p.status==='sold_out')}</select></label>
  <label class="ck"><input type="checkbox" name="featured" ${p.featured?'checked':''}> Featured on homepage</label><label class="ck"><input type="checkbox" name="is_new" ${p.is_new?'checked':''}> New arrival</label><label class="ck"><input type="checkbox" name="best_seller" ${p.best_seller?'checked':''}> Best seller</label>
  <div class="product-actions"><button class="btn">Save product</button> <button type="button" class="ghost" id="cx">Cancel</button></div></form></div>`;
  const ul=()=>{$('#ql').style.display=$('#ul').checked?'none':'block';$('#qn').required=!$('#ul').checked};$('#ul').onchange=ul;ul();
  $('#cx').onclick=()=>nav('Products');$('#file').onchange=e=>{const f=e.target.files[0];if(f){$('#pv').src=URL.createObjectURL(f);$('#pv').hidden=false}};
  $('#f').onsubmit=async e=>{e.preventDefault();const f=e.target,b=e.submitter;b.disabled=true;b.textContent='Saving…';
    try{const d=Object.fromEntries(new FormData(f));['featured','is_new','best_seller','unlimited'].forEach(k=>d[k]=f[k].checked);d.image_key=p.image_key||null;
      const file=$('#file').files[0];if(file){const fd=new FormData();fd.append('file',await shrink(file),'photo.jpg');d.image_key=(await api('/api/upload',{method:'POST',body:fd})).key}
      await api(p.id?'/api/products/'+p.id:'/api/products',{method:p.id?'PUT':'POST',headers:J,body:JSON.stringify(d)});toast('Saved — live on the website');await load();nav('Products')}
    catch(x){toast(x.message,1);b.disabled=false;b.textContent='Save product'}}}
(async()=>{try{await api('/api/auth/me');await load();nav('Overview')}catch{login()}})();
