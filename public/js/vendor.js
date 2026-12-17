const locationFields=(v={})=>`<div class="form-grid"><label>Business state<select name="store_state" required><option value="">Choose state / FCT…</option>${FUSTECHHub_STATES.map(x=>`<option ${x===v.store_state?'selected':''}>${x}</option>`).join('')}</select></label><label>Business city / town<input name="store_city" required minlength="2" maxlength="60" value="${esc(v.store_city||'')}" placeholder="e.g. Ikeja"></label></div><p class="muted">Use the city or town customers recognise. State and city are public; do not enter a private home address here.</p>`;
const $=s=>document.querySelector(s),view=$('#view'),J={'content-type':'application/json'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const naira=n=>'₦'+Number(n||0).toLocaleString('en-NG');
const intl=p=>{const d=String(p||'').replace(/\D/g,'');return d.startsWith('0')?'234'+d.slice(1):d};
const fmtDate=ts=>ts?new Date(ts).toLocaleString('en-NG',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
const toast=(m,bad)=>{const t=$('#toast');t.textContent=m;t.className='toast show'+(bad?' bad':'');clearTimeout(t._t);t._t=setTimeout(()=>t.className='toast',4500)};
const api=async(u,o)=>{const r=await fetch(u,o),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Something went wrong');return d};

const ST={
  pending:['note','Application under review','We are reviewing your application and will contact you on WhatsApp once a decision is made.'],
  approved:['note good','Approved','Your seller account is approved.'],
  awaiting_terms:['note warn','Awaiting future registration terms','All 20 founding vendor spaces are currently taken. Your application is saved, and we will contact you when general registration opens.'],
  rejected:['note bad','Application not approved','Unfortunately your application was not approved.'],
  suspended:['note bad','Account suspended','Your selling privileges are currently suspended. Please complete any accepted orders and contact FUSTECHHub.']
};

const authBanner=mode=>`<div class="v-hero"><h1>Sell on FUSTECHHub Marketplace</h1><p>Showcase your business alongside FUSTECHHub and reach customers across Nigeria — zero sales commission and direct customer bank payments.</p>
<div class="v-steps"><div><b>1. Register Free</b>First 20 Founding Vendors</div><div><b>2. Upload Products</b>Reviewed for quality</div><div><b>3. Fulfil Orders</b>Direct WhatsApp + bank pay</div><div><b>4. ₦5,000 After 6</b>Only after 6 verified orders</div></div></div>
<div class="auth-tabs" role="tablist"><button type="button" class="${mode==='login'?'on':''}" id="tab-login">Seller Log In</button><button type="button" class="${mode==='register'?'on':''}" id="tab-reg">Apply as a Seller</button></div>`;

function login(msg){
  view.innerHTML=`${authBanner('login')}<div class="box" style="max-width:480px">${msg?`<div class="note good">${esc(msg)}</div>`:''}<h2 style="margin-top:0">Seller login</h2>
  <form id="lf"><label>Email address<input name="email" type="email" required autocomplete="username"></label><label>Password<input name="password" type="password" required autocomplete="current-password"></label><p style="text-align:right;margin:-4px 0 12px;font-size:.86rem"><a href="/vendor/" id="fg">Forgot password?</a></p><button class="btn" style="width:100%">Log in to dashboard</button></form>
  <p class="c muted" style="margin:14px 0 0;font-size:.9rem">New to FUSTECHHub? <a href="/vendor/" id="go"><b>Apply to become a Founding Vendor</b></a></p></div>`;
  $('#tab-reg').onclick=()=>register();
  $('#go').onclick=e=>{e.preventDefault();register()};
  $('#fg').onclick=e=>{e.preventDefault();forgotPassword()};
  $('#lf').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await api('/api/vendor/login',{method:'POST',headers:J,body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});boot()}catch(x){toast(x.message,1);b.disabled=false}};
}

function forgotPassword(){
  view.innerHTML=`${authBanner('login')}<div class="box" style="max-width:480px"><h2 style="margin-top:0">Reset your seller password</h2><p class="muted" style="font-size:.9rem">Enter the email address you registered with. We will send you a secure 15-minute link to choose a new password.</p>
  <form id="ff"><label>Registered email address<input name="email" type="email" required autocomplete="email"></label><button class="btn" style="width:100%">Send Reset Link</button></form>
  <p class="c" style="margin:14px 0 0;font-size:.9rem"><a href="/vendor/" id="bkLogin">&larr; Back to seller login</a></p></div>`;
  $('#tab-reg').onclick=()=>register();
  $('#tab-login').onclick=()=>login();
  $('#bkLogin').onclick=e=>{e.preventDefault();login()};
  $('#ff').onsubmit=async e=>{
    e.preventDefault();const b=e.submitter;b.disabled=true;
    try{const r=await api('/api/vendor/forgot',{method:'POST',headers:J,body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});login(r.message)}
    catch(x){toast(x.message,1);b.disabled=false}
  };
}

function resetPasswordScreen(token){
  view.innerHTML=`<div class="box" style="max-width:480px;margin:24px auto"><h2 style="margin-top:0">Choose a new password</h2><p class="muted" style="font-size:.9rem">Enter a strong new password (at least 10 characters) for your FUSTECHHub Seller account.</p>
  <form id="rpf"><label>New password<input name="password" type="password" required minlength="10" autocomplete="new-password"></label><label>Repeat new password<input name="again" type="password" required minlength="10" autocomplete="new-password"></label><button class="btn" style="width:100%">Save New Password &amp; Log In</button></form></div>`;
  $('#rpf').onsubmit=async e=>{
    e.preventDefault();const b=e.submitter,d=Object.fromEntries(new FormData(e.target));
    if(d.password!==d.again)return toast('Passwords do not match',1);
    b.disabled=true;
    try{await api('/api/vendor/reset-password',{method:'POST',headers:J,body:JSON.stringify({token,password:d.password})});history.replaceState(null,'','/vendor/');toast('Password updated! Welcome back.');boot()}
    catch(x){toast(x.message,1);b.disabled=false}
  };
}

async function register(){
  let cats=[];try{cats=await api('/api/market-categories')}catch{}
  view.innerHTML=`${authBanner('register')}<div class="box"><h2 style="margin-top:0">Apply to sell on FUSTECHHub</h2><p class="muted">Tell us about your business. FUSTECHHub reviews every application before sellers can publish products.</p>
  <form id="rf"><div class="form-grid"><label>Full name<input name="full_name" required maxlength="80" autocomplete="name"></label><label>Business name<input name="business_name" required maxlength="80"></label>
  <label>Email address<input name="email" type="email" required autocomplete="email"></label><label>Phone number<input name="phone" type="tel" required inputmode="tel" autocomplete="tel"></label>
  <label>WhatsApp number (customers contact you here)<input name="whatsapp" type="tel" required inputmode="tel"></label><label>Business location<input name="location" required maxlength="100" placeholder="e.g. Ikeja, Lagos"></label></div>
  ${locationFields()}<label>Main product category<select name="category" required><option value="">Choose…</option>${cats.map(c=>`<option value="${esc(c.slug)}" >${esc(c.name)}</option>`).join('')}</select></label>
  <div class="note">Approved sellers may list permitted products in any category. Every listing remains subject to FUSTECHHub review.</div>
  <label>What does your business sell?<textarea name="description" rows="4" required minlength="20" maxlength="600" placeholder="Describe the products you make or sell (at least 20 characters)…"></textarea></label>
  <h3 style="margin-top:16px">Where customers will pay you</h3><div class="note">Customers pay you directly. FUSTECHHub never holds your money. <b>Never enter a PIN, card number or banking password.</b> Account details only.</div>
  <div class="form-grid"><label>Bank name<input name="bank_name" required maxlength="60"></label><label>Account number (10 digits)<input name="account_number" required inputmode="numeric" pattern="\\d{10}" maxlength="10"></label></div>
  <label>Account name<input name="account_name" required maxlength="80"></label>
  <label>Create a password (at least 10 characters)<input name="password" type="password" required minlength="10" autocomplete="new-password"></label>
  <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  <label class="ck"><input type="checkbox" id="tc"> <span>I have read and agree to the <a href="/vendor-terms.html" target="_blank" rel="noopener">FUSTECHHub Vendor Terms</a>.</span></label>
  <button class="btn" style="width:100%">Submit seller application</button></form>
  <p class="c" style="margin:14px 0 0"><a href="/vendor/" id="bk">I already have a seller account</a></p></div>`;
  $('#tab-login').onclick=()=>login();
  $('#bk').onclick=e=>{e.preventDefault();login()};
  $('#rf').onsubmit=async e=>{e.preventDefault();const b=e.submitter,d=Object.fromEntries(new FormData(e.target));d.terms=$('#tc').checked;b.disabled=true;
    try{const r=await api('/api/vendor/register',{method:'POST',headers:J,body:JSON.stringify(d)});view.innerHTML=`<div class="box"><h2>Application received</h2><div class="note good">${esc(r.message)}</div><p class="c"><a class="btn" href="/vendor/" id="lg">Go to seller login</a></p></div>`;$('#lg').onclick=ev=>{ev.preventDefault();login()}}
    catch(x){toast(x.message,1);b.disabled=false}};
}

function statusPage(v){
  const s=ST[v.status]||ST.pending;
  view.innerHTML=`${!v.store_state||!v.store_city?'<div class="note warn">Please add your business state and city under Business &amp; Account to appear in local shopping results.</div>':''}<div class="v-top"><div><h2 style="margin:0">${esc(v.business_name)}</h2><span class="muted" style="font-size:.86rem">${esc(v.category)} · ${esc(v.location)}</span></div><button class="ghost sm" id="out">Log out</button></div>
  <div class="${s[0]}"><b>${s[1]}</b><br>${esc(s[2])}${v.reason?`<br><b>Reason from FUSTECHHub:</b> ${esc(v.reason)}`:''}</div>${profileSummary(v)}`;
  $('#out').onclick=logout;
}

const profileSummary=v=>`<div class="box"><b>Business &amp; Payout Summary</b><br>${esc(v.full_name)} · ${esc(v.category)} · ${esc(v.location)}<br>${esc(v.email)} · WhatsApp ${esc(v.whatsapp)}<br><span class="muted">Direct Customer Payout Bank: ${esc(v.bank_name)} · ${esc(v.account_number)} · ${esc(v.account_name)}</span></div>`;

const orderKpis=c=>`<div class="kpi-grid">
  <div class="kpi"><b>${c.total_orders||0}</b><span>Total orders received</span></div>
  <div class="kpi"><b>${c.awaiting_delivery||0}</b><span>Orders awaiting delivery</span></div>
  <div class="kpi"><b>${c.marked_delivered||0}</b><span>Orders marked as delivered</span></div>
  <div class="kpi"><b>${c.awaiting_verification||0}</b><span>Orders awaiting admin verification</span></div>
  <div class="kpi verified"><b>${c.verified_successful||0}</b><span>Admin-verified successful orders</span></div>
</div>`;

function feeBanner(v){
  const f=v.fee||{state:'not_due',verified_orders:0,threshold:6,fee_amount:5000};
  if(!v.founding)return'';
  const pct=Math.min(100,Math.round(((f.verified_orders||0)/f.threshold)*100));
  if(f.state==='paid'){
    return`<div class="note good"><b>Founding Vendor #${v.founding_no} · ₦5,000 Registration Fee Paid &amp; Verified</b><br>Thank you! Your one-time registration fee was verified on ${fmtDate(f.paid_at)}. Admin-verified successful orders: <b>${f.verified_orders}</b>.</div>`;
  }
  if(f.state==='overdue'){
    return`<div class="note bad"><b>Action Required: ₦5,000 Founding Vendor Fee Overdue</b><br>You have completed <b>${f.verified_orders}</b> admin-verified orders, and the 7-day payment window expired on ${fmtDate(f.due_at)}. While overdue, new orders are paused and your listings show as temporarily unavailable. Please complete any existing orders and contact FUSTECHHub to verify your ₦5,000 payment.</div>`;
  }
  if(f.state==='due'){
    return`<div class="note warn"><b>Congratulations on ${f.verified_orders} Admin-Verified Orders! · ₦5,000 Fee Now Due</b><br>Your one-time Founding Vendor registration fee of <b>₦5,000</b> is due by <b>${fmtDate(f.due_at)}</b> (${f.days_left} day${f.days_left===1?'':'s'} remaining). Contact FUSTECHHub on WhatsApp once paid so Admin can verify it.</div>`;
  }
  return`<div class="box" style="margin-top:0"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div><b>Founding Vendor #${v.founding_no} Milestone</b><br><span class="muted" style="font-size:.86rem">Only orders verified and marked <b>Done</b> by a FUSTECHHub administrator count toward the 6-order threshold before the one-time ₦5,000 fee applies.</span></div><span class="pill royal">${f.verified_orders} / ${f.threshold} Verified Orders</span></div><div class="prog-track"><div class="prog-bar" style="width:${pct}%"></div></div></div>`;
}

const logout=async()=>{await api('/api/vendor/logout',{method:'POST',headers:J,body:'{}'});login()};
async function shrink(f,m=1000){const b=await createImageBitmap(f),k=Math.min(1,m/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.82))}

function shell(v,tab){
  const c=v.order_counts||{};
  const pendBadge=c.new_orders?` (${c.new_orders})`:'';
  view.innerHTML=`${!v.store_state||!v.store_city?'<div class="note warn">Please add your business state and city under Business &amp; Account to appear in local shopping results.</div>':''}<div class="v-top"><div><h2 style="margin:0">${esc(v.business_name)}</h2><span class="muted" style="font-size:.86rem">${v.founding?`Founding Vendor #${v.founding_no} · `:''}${esc(v.category)} · ${esc(v.location)}</span></div><button class="ghost sm" id="out">Log out</button></div>
  <nav class="v-tabs" id="tb" aria-label="Seller navigation">
    <a href="/vendor/" data-t="overview" class="${tab==='overview'?'on':''}">Overview</a>
    <a href="/vendor/" data-t="orders" class="${tab==='orders'?'on':''}">Orders${pendBadge}</a>
    <a href="/vendor/" data-t="products" class="${tab==='products'?'on':''}">My Products</a>
    <a href="/vendor/" data-t="add" class="${tab==='add'||tab==='edit'?'on':''}">Add Product</a>
    <a href="/vendor/" data-t="profile" class="${tab==='profile'?'on':''}">Business &amp; Account</a>
  </nav><div id="pane"></div>`;
  $('#out').onclick=logout;
  $('#tb').onclick=e=>{const t=e.target.closest('[data-t]');if(t){e.preventDefault();open(v,t.dataset.t)}};
}

const SL={pending:'Awaiting FUSTECHHub review',approved:'Live on FUSTECHHub',rejected:'Rejected',removed:'Removed by FUSTECHHub'};
const OSL={new:'New · Awaiting acceptance',accepted:'Accepted · Awaiting payment',paid:'Paid · Preparing delivery',delivered:'Delivered',done:'Completed (Verified by FUSTECHHub)',rejected:'Declined by seller'};

function verifBadge(o){
  if(o.verification_status==='verified'&&o.status==='done')return'<span class="pill good">✓ Verified &amp; Completed by FUSTECHHub Admin (Counts as 1 Successful Order)</span>';
  if(o.status==='delivered'&&o.verification_status==='pending_verification')return'<span class="pill warn">⏳ Awaiting FUSTECHHub Admin Confirmation (Not yet counted)</span>';
  if(o.verification_status==='rejected')return'<span class="pill bad">✕ Verification Rejected by FUSTECHHub Admin (Does not count)</span>';
  return'';
}

const vno=id=>'FUSTECHHub-V'+String(id).padStart(4,'0');
const waCust=(o,v,type)=>{
  const link=`${location.origin}/receipt.html?vid=${o.id}&t=${o.token}`;
  if(type==='accept')return`https://wa.me/${intl(o.phone)}?text=`+encodeURIComponent(`Hello ${o.customer_name}, this is ${v.business_name} on FUSTECHHub. We have accepted your order ${vno(o.id)} (${naira(o.total)}). Please transfer payment to ${v.bank_name} · ${v.account_number} (${v.account_name}). Receipt: ${link}`);
  if(type==='paid')return`https://wa.me/${intl(o.phone)}?text=`+encodeURIComponent(`Hello ${o.customer_name}, ${v.business_name} has confirmed your payment of ${naira(o.total)} for FUSTECHHub order ${vno(o.id)}. We are preparing your delivery now!`);
  return`https://wa.me/${intl(o.phone)}?text=`+encodeURIComponent(`Hello ${o.customer_name}, regarding your FUSTECHHub order ${vno(o.id)} with ${v.business_name}: `);
};

async function refreshVendor(){try{return await api('/api/vendor/me')}catch{return null}}

async function open(v,tab,edit){
  shell(v,tab);
  const pane=$('#pane');

  if(tab==='overview'){
    pane.innerHTML='<div class="load">Loading overview…</div>';
    try{
      const [fresh,pd]=await Promise.all([refreshVendor(),api('/api/vendor-products')]);
      if(fresh)v=fresh;
      shell(v,'overview');
      const p=$('#pane'),liveCnt=pd.products.filter(x=>x.status==='approved'&&x.active&&x.available).length,pendProd=pd.products.filter(x=>x.status==='pending').length;
      const storeUrl=`${location.origin}/#/store/${v.store_slug||v.id}`;
      p.innerHTML=`${feeBanner(v)}
      <div class="box" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;background:#F6F9FE">
        <div style="min-width:0"><b>Your Shareable FUSTECHHub Shop Link</b><br><span class="muted" style="font-size:.86rem;word-break:break-all">${esc(storeUrl)}</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="cp-store">Copy Shop Link</button><a class="ghost sm" target="_blank" rel="noopener" href="${esc(storeUrl)}">Open My Shop &rarr;</a></div>
      </div>
      <h3 style="margin:6px 0 4px">Order &amp; Verification Summary</h3>
      <p class="muted" style="margin:0 0 8px;font-size:.88rem">When you deliver an order and mark it as <b>Delivered</b>, FUSTECHHub Admin reviews and confirms completion before your successful order count increases.</p>
      ${orderKpis(v.order_counts||{})}
      <div class="box" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">
        <div><b>Product Catalogue</b><br><span class="muted" style="font-size:.88rem">${liveCnt} live · ${pendProd} awaiting FUSTECHHub review · ${pd.products.length} of ${pd.limit} slots used</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="go-ord">Manage Orders</button><button class="ghost sm" id="go-add">+ Add Product</button></div>
      </div>`;
      $('#cp-store').onclick=async()=>{try{await navigator.clipboard.writeText(storeUrl);toast('Shop link copied! Share it on WhatsApp or Instagram.')}catch{prompt('Copy your FUSTECHHub shop link:',storeUrl)}};
      $('#go-ord').onclick=()=>open(v,'orders');
      $('#go-add').onclick=()=>open(v,'add');
    }catch(x){pane.innerHTML=`<div class="note bad">${esc(x.message)}</div>`}
    return;
  }

  if(tab==='orders'){
    pane.innerHTML='<div class="load">Loading orders…</div>';
    try{
      const d=await api('/api/vendor-orders');
      v.order_counts=d.counts;v.fee=d.fee;v.successful_orders=d.counts.verified_successful;
      shell(v,'orders');
      const p=$('#pane'),f=window._vof||'all';
      const filt=o=>{
        if(f==='awaiting_delivery')return['new','accepted','paid'].includes(o.status);
        if(f==='awaiting_verification')return o.status==='delivered'&&o.verification_status==='pending_verification';
        if(f==='verified')return o.status==='done'&&o.verification_status==='verified';
        if(f==='issues')return o.status==='rejected'||o.verification_status==='rejected';
        return true;
      };
      const list=d.orders.filter(filt);
      const focusRef=String(window._focusOrder||'').toUpperCase();
      const chip=(k,lbl)=>`<a href="/vendor/" data-of="${k}" class="${f===k?'on':''}">${lbl}</a>`;
      p.innerHTML=`${orderKpis(d.counts)}
      <div class="note"><b>Important Order &amp; Payment Rules:</b> Confirm payment only when the money has actually reached your bank account (never rely on screenshots alone). Once delivered, tap <b>Mark as Delivered</b> — your order is then sent to FUSTECHHub Admin for verification.</div>
      <div class="chips" style="margin:12px 0 16px">
        ${chip('all',`All (${d.orders.length})`)}
        ${chip('awaiting_delivery',`Awaiting Delivery (${d.counts.awaiting_delivery})`)}
        ${chip('awaiting_verification',`Awaiting Admin Verification (${d.counts.awaiting_verification})`)}
        ${chip('verified',`Verified Successful (${d.counts.verified_successful})`)}
        ${chip('issues','Declined / Rejected')}
      </div>`+(list.map(o=>{
        const items=JSON.parse(o.items||'[]'),ref=vno(o.id),isFocus=focusRef&&(focusRef===ref||focusRef===String(o.id));
        return`<div class="box" id="ord-${esc(ref)}" style="${isFocus?'border:2px solid var(--royal);box-shadow:0 0 0 4px rgba(15,51,120,.10)':''}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
            <div><b style="font-size:1.05rem">${vno(o.id)} · ${esc(o.customer_name)}</b><div class="ord-meta">Placed: ${fmtDate(o.created_at)}${o.delivered_at?` · Marked Delivered: ${fmtDate(o.delivered_at)}`:''}${o.verified_at&&o.verification_status==='verified'?` · Admin Verified: ${fmtDate(o.verified_at)}`:''}</div></div>
            <b class="price" style="font-size:1.1rem">${naira(o.total)}</b>
          </div>
          <div><span class="pill">${esc(OSL[o.status]||o.status)}</span> ${verifBadge(o)}</div>
          ${o.reject_reason?`<div class="note bad" style="margin-top:8px"><b>Declined reason:</b> ${esc(o.reject_reason)}</div>`:''}
          ${o.verification_status==='rejected'&&o.verification_reject_reason?`<div class="note bad" style="margin-top:8px"><b>FUSTECHHub Admin Verification Rejected:</b> ${esc(o.verification_reject_reason)}<br><small>This order does NOT count toward your successful orders. If the delivery issue has been resolved with the customer, you may re-submit for verification or contact FUSTECHHub.</small></div>`:''}
          ${o.status==='delivered'&&o.verification_status==='pending_verification'?`<div class="note warn" style="margin-top:8px"><b>Awaiting FUSTECHHub Admin Confirmation:</b> You marked this order as delivered on ${fmtDate(o.delivered_at)}. A FUSTECHHub administrator will verify completion before it counts toward your successful orders.</div>`:''}
          <div class="ord-items">
            <div><b>Customer:</b> ${esc(o.customer_name)} · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a></div>
            <div><b>Delivery Address:</b> ${esc(o.address)}${o.zone?` (${esc(o.zone)})`:''}</div>
            <div style="margin-top:6px;padding-top:6px;border-top:1px solid #E5ECF8"><b>Items:</b> ${items.map(i=>`${esc(i.name)} × ${i.qty} (${naira(i.price*i.qty)})`).join(' · ')}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
            ${o.status==='new'?`<button class="btn sm" data-oa="accept" data-id="${o.id}">Accept order</button>`:''}
            ${['new','accepted'].includes(o.status)?`<button class="btn sm" data-oa="paid" data-id="${o.id}">Confirm bank payment received</button>`:''}
            ${['accepted','paid'].includes(o.status)?`<button class="btn sm" data-oa="delivered" data-id="${o.id}">Mark as Delivered</button>`:''}
            ${o.status==='delivered'&&o.verification_status==='rejected'?`<button class="ghost sm" data-oa="delivered" data-id="${o.id}">Re-submit as Delivered</button>`:''}
            ${['new','accepted'].includes(o.status)?`<button class="ghost sm" data-oa="reject" data-id="${o.id}">Decline order</button>`:''}
            <a class="ghost sm" target="_blank" rel="noopener" href="${waCust(o,v,o.status==='new'?'accept':o.status==='paid'?'paid':'chat')}">WhatsApp Customer</a>
            <a class="ghost sm" target="_blank" rel="noopener" href="/receipt.html?vid=${o.id}&t=${encodeURIComponent(o.token)}&o=1">Receipt</a>
          </div>
        </div>`;
      }).join('')||'<div class="note">No orders in this view yet.</div>');

      if(focusRef){
        const el=document.getElementById('ord-'+focusRef);
        if(el){setTimeout(()=>el.scrollIntoView({behavior:'smooth',block:'center'}),80)}
        window._focusOrder='';
      }
      p.onclick=async e=>{
        const fbtn=e.target.closest('[data-of]');
        if(fbtn){e.preventDefault();window._vof=fbtn.dataset.of;return open(v,'orders')}
        const btn=e.target.closest('[data-oa]');
        if(!btn)return;
        const act=btn.dataset.oa,id=btn.dataset.id;
        let reason='';
        if(act==='reject'){reason=prompt('Please give the reason for declining this order (minimum 5 characters):');if(!reason)return}
        if(act==='delivered'&&!confirm('Confirm that this order has been delivered to the customer? It will be sent to FUSTECHHub Admin for completion verification.'))return;
        btn.disabled=true;
        try{
          const r=await api('/api/vendor-orders',{method:'PUT',headers:J,body:JSON.stringify({id,action:act,reason})});
          if(r.short?.length)toast('Payment recorded, but stock ran low for: '+r.short.join(', '),1);
          else toast(act==='delivered'?'Marked as Delivered — awaiting FUSTECHHub Admin confirmation':'Order updated');
          const fresh=await refreshVendor();
          open(fresh||v,'orders');
        }catch(x){toast(x.message,1);btn.disabled=false}
      };
    }catch(x){pane.innerHTML=`<div class="note bad">${esc(x.message)}</div>`}
    return;
  }

  if(tab==='profile'){
    pane.innerHTML=`${feeBanner(v)}${profileSummary(v)}
    <div class="box"><h3 style="margin-top:0">Update Contact &amp; Delivery Information</h3>
      <form id="upf">
        ${locationFields(v)}<div class="form-grid"><label>Business location<input name="location" required maxlength="100" value="${esc(v.location)}"></label><label>Phone number<input name="phone" type="tel" required value="${esc(v.phone)}"></label></div>
        <label>WhatsApp number (for customer orders)<input name="whatsapp" type="tel" required value="${esc(v.whatsapp)}"></label>
        <label>Customer delivery note (optional — shown on your product pages)<input name="delivery_note" maxlength="240" placeholder="e.g. Dispatches from Ikeja within 24–48 hrs · Lagos &amp; nationwide delivery" value="${esc(v.delivery_note||'')}"></label>
        <button class="btn sm">Save business details</button>
      </form>
      <p class="muted" style="font-size:.84rem;margin:12px 0 0">To change your registered payout bank account (${esc(v.bank_name)} · ${esc(v.account_number)}), contact FUSTECHHub Admin directly for security verification.</p>
    </div>
    <div class="box"><h3 style="margin-top:0">Change Password</h3>
      <form id="pwf" style="max-width:420px">
        <label>Current password<input name="current" type="password" required autocomplete="current-password"></label>
        <label>New password (at least 10 characters)<input name="password" type="password" required minlength="10" autocomplete="new-password"></label>
        <label>Repeat new password<input name="again" type="password" required minlength="10" autocomplete="new-password"></label>
        <button class="btn sm">Update password</button>
      </form>
    </div>`;
    $('#upf').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await api('/api/vendor/profile',{method:'POST',headers:J,body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});toast('Business details saved');const fresh=await refreshVendor();open(fresh||v,'profile')}catch(x){toast(x.message,1);b.disabled=false}};
    $('#pwf').onsubmit=async e=>{e.preventDefault();const b=e.submitter,d=Object.fromEntries(new FormData(e.target));if(d.password!==d.again)return toast('New passwords do not match',1);b.disabled=true;try{await api('/api/vendor/password',{method:'POST',headers:J,body:JSON.stringify({current:d.current,password:d.password})});toast('Password updated');e.target.reset()}catch(x){toast(x.message,1)}b.disabled=false};
    return;
  }

  if(tab==='add'||tab==='edit')return form(v,edit);

  pane.innerHTML='<div class="load">Loading products…</div>';
  try{
    const d=await api('/api/vendor-products');
    pane.innerHTML=`<p class="muted">${d.products.length} of ${d.limit} products used. New and edited product names, descriptions, or photos are checked by FUSTECHHub before going live.</p>`
      +(d.products.map(p=>`<div class="box"><div style="display:flex;gap:12px"><img src="/api/images/${esc(p.image_key)}" alt="" width="76" height="76" style="object-fit:cover;border-radius:10px;flex:none"><div style="flex:1;min-width:0"><b>${esc(p.name)}</b><br>${naira(p.price)} · ${p.quantity<0?'Unlimited stock':p.quantity+' in stock'}<br>
      <span class="pill ${p.status==='approved'?'good':p.status==='rejected'?'bad':''}">${SL[p.status]||p.status}</span>${!p.available?' <span class="pill bad">Out of stock</span>':''}${!p.active?' <span class="pill bad">Switched off</span>':''}${p.reject_reason?`<br><span class="muted">Reason: ${esc(p.reject_reason)}</span>`:''}</div></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">${p.status!=='removed'?`<button class="ghost sm" data-a="edit" data-id="${p.id}">Edit</button>`:''}<button class="ghost sm" data-a="available" data-id="${p.id}" data-v="${p.available?0:1}">${p.available?'Mark out of stock':'Back in stock'}</button><button class="ghost sm" data-a="active" data-id="${p.id}" data-v="${p.active?0:1}">${p.active?'Switch off':'Switch on'}</button><button class="ghost sm" data-a="del" data-id="${p.id}">Delete</button></div></div>`).join('')||'<div class="note">No products yet. Tap “Add Product” to upload your first listing.</div>');
    pane.onclick=async e=>{const t=e.target.closest('[data-a]');if(!t)return;const q=t.dataset;try{
      if(q.a==='edit')return open(v,'edit',d.products.find(x=>x.id==q.id));
      if(q.a==='del'){if(!confirm('Delete this product and its photo permanently?'))return;await api('/api/vendor-products?id='+q.id,{method:'DELETE',headers:J})}
      else await api('/api/vendor-products',{method:'PUT',headers:J,body:JSON.stringify({id:q.id,action:q.a,value:q.v==='1'})});
      open(v,'products')}catch(x){toast(x.message,1)}};
  }catch(x){pane.innerHTML='<div class="note bad">'+esc(x.message)+'</div>'}
}

async function form(v,p){
  let categories;try{categories=await api('/api/market-categories')}catch(e){toast(e.message,1);return}
  const pane=$('#pane'),n=!!p;p=p||{};
  pane.innerHTML=`<div class="product-editor"><h2>${n?'Edit product':'Add product'}</h2><p class="muted">Add clear product details so customers can shop with confidence.</p>${n?'<div class="note">Changing the name, description or photo sends this product for FUSTECHHub review again. Price and stock changes take effect immediately.</div>':''}
  <form id="pf" class="product-form"><label>Photo (take one or choose from gallery) ${n?'(leave empty to keep current photo)':''}<input type="file" id="pfile" accept="image/*" ${n?'':'required'}></label><img id="ppv" src="${n?`/api/images/${esc(p.image_key)}`:''}" alt="" style="max-width:160px;border-radius:10px;margin-bottom:10px;${n?'':'display:none'}">
  <label>Name<input name="name" required minlength="2" maxlength="120" value="${esc(p.name)}"></label><label>Price (₦)<input name="price" type="number" min="1" step="1" required inputmode="numeric" value="${p.price??''}"></label>
  <label class="ck"><input type="checkbox" name="unlimited" id="ul" ${!n||p.quantity<0?'checked':''}> Unlimited: customers can order any amount</label><label id="ql">How many in stock<input name="quantity" id="qn" type="number" min="0" step="1" inputmode="numeric" value="${p.quantity>=0?p.quantity:1}"></label>
  <label>Product category<select name="category_id" required>${categories.map(c=>`<option value="${esc(c.id)}" ${Number(p.category_id||v.category_id)===Number(c.id)?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label><div class="note">All permitted categories are open to approved sellers. Category changes require review.</div>
  <label>Description<textarea name="description" rows="4" maxlength="1500">${esc(p.description)}</textarea></label>
  <div class="note">${n?'Your listing keeps its current availability.':'New listings appear after FUSTECHHub approval.'} Homepage discovery is automatic for approved, active, available products.</div><div class="product-actions"><button class="btn">${n?'Save changes':'Submit for FUSTECHHub review'}</button><button type="button" class="ghost" id="cancelProduct">Cancel</button></div></form></div>`;
  const ul=()=>{$('#ql').style.display=$('#ul').checked?'none':'block';$('#qn').required=!$('#ul').checked};$('#ul').onchange=ul;ul();
  $('#cancelProduct').onclick=()=>open(v,'products');
  $('#pfile').onchange=e=>{const f=e.target.files[0];if(f){$('#ppv').src=URL.createObjectURL(f);$('#ppv').style.display='block'}};
  $('#pf').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;b.textContent='Saving…';
    try{const d=Object.fromEntries(new FormData(e.target));d.unlimited=$('#ul').checked;d.image_key=p.image_key||'';const f=$('#pfile').files[0];
      if(f){const fd=new FormData();fd.append('file',await shrink(f),'p.jpg');d.image_key=(await api('/api/vendor-upload',{method:'POST',body:fd})).key}
      if(n)d.id=p.id;await api('/api/vendor-products',{method:n?'PUT':'POST',headers:J,body:JSON.stringify(d)});
      toast(n?'Saved':'Submitted. FUSTECHHub will review it shortly.');open(v,'products')}
    catch(x){toast(x.message,1);b.disabled=false;b.textContent=n?'Save changes':'Submit for FUSTECHHub review'}};
}

function dash(v){
  if(v.status==='approved'){
    const sp=new URLSearchParams(location.search);
    const reqTab=sp.get('tab');
    const reqOrd=sp.get('order');
    if(reqOrd){window._focusOrder=reqOrd;window._vof='all'}
    const validTab=['overview','orders','products','add','profile'].includes(reqTab)?reqTab:(reqOrd?'orders':'overview');
    if(reqTab||reqOrd)history.replaceState(null,'','/vendor/');
    open(v,validTab);
  }else statusPage(v);
}
async function boot(){
  const rt=new URLSearchParams(location.search).get('reset');
  if(rt)return resetPasswordScreen(rt);
  try{dash(await api('/api/vendor/me'))}catch{login()}
}
boot();

// Persistent support entry and visible required-field labels across portal forms.
const vendorHelpButton=document.getElementById('vendor-help-open');
if(vendorHelpButton)vendorHelpButton.addEventListener('click',()=>{
 const launch=document.getElementById('wumi-support-host')?.shadowRoot?.querySelector('.launch');
 if(launch){document.getElementById('vendor-help-error').hidden=true;launch.click()}
 else document.getElementById('vendor-help-error').hidden=false;
});
function labelRequiredFields(){
 for(const label of view.querySelectorAll('label')){
  const input=label.querySelector('input,select,textarea');
  if(!input||input.type==='hidden'||input.closest('.hp'))continue;
  let tag=label.querySelector(':scope > .required-field-note');
  if(input.required&&!input.disabled){if(!tag){tag=document.createElement('span');tag.className='required-field-note';tag.textContent=' — Required';tag.style.cssText='font-size:.76rem;font-weight:600;color:#0f3378';label.append(tag)}}
  else if(tag)tag.remove();
 }
}
new MutationObserver(labelRequiredFields).observe(view,{subtree:true,childList:true,attributes:true,attributeFilter:['required','disabled']});
labelRequiredFields();

(async()=>{try{const r=await fetch('/api/vendor/notifications');if(!r.ok)return;const items=await r.json();if(!items.length)return;const block=document.createElement('section');block.className='box';const title=document.createElement('h2');title.textContent='Marketplace notifications';block.append(title);for(const item of items.slice(0,10)){const p=document.createElement('p');p.textContent=item.message+' · '+new Date(item.created_at).toLocaleString();block.append(p)}document.querySelector('#view').before(block)}catch{}})();

(async()=>{try{const r=await fetch('/api/vendor/me');if(!r.ok)return;const v=await r.json();if(v.status!=='approved')return;const b=document.createElement('button');b.className='btn';b.textContent='Request seller verification';b.style.margin='16px 0';b.onclick=async()=>{b.disabled=true;try{const r=await fetch('/api/vendor/request_verification',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});const d=await r.json();if(!r.ok)throw Error(d.error);b.textContent='Verification request received'}catch(x){alert(x.message);b.disabled=false}};document.querySelector('#view').before(b)}catch{}})();
