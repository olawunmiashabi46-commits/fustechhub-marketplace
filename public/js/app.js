const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const naira=n=>'₦'+Number(n).toLocaleString('en-NG');
let P=[],C=[],M=[],S={},Z=[],cart=[],Q='',SORT='featured',storeCache=new Map(),trackState=null;
try{cart=JSON.parse(localStorage.getItem('fustech_cart')||'[]')}catch{}
const api=async(u,o)=>{const r=await fetch(u,o),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Something went wrong');return d};
const toast=(m,bad)=>{const t=$('#toast');t.textContent=m;t.className='toast show'+(bad?' bad':'');clearTimeout(t._t);t._t=setTimeout(()=>t.className='toast',2800)};
const fmtD=ts=>ts?new Date(ts).toLocaleString('en-NG',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const LBL={jewels:'Jewelry',bites:'Snacks','food-snacks':'Food and Snacks','cereals-groceries':'Food and Cereals','fashion-accessories':'Fashion and Accessories','beauty-personal-care':'Beauty and Personal Care','home-lifestyle':'Home and Lifestyle','home-living':'Home and Living'},lbl=k=>LBL[k]||k.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const cols=()=>{const s=new Set(['jewels','bites',...C.map(c=>c.collection).filter(Boolean)]);return[...s]};
let buyerLocation={state:'',city:''};try{const saved=JSON.parse(localStorage.getItem('fustech_buyer_location')||'{}');if(FUSTECHHub_STATES.includes(saved.state))buyerLocation={state:saved.state,city:String(saved.city||'').slice(0,60)}}catch{}
const locationNorm=x=>String(x||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const locality=p=>!buyerLocation.state?0:!p.seller_state?3:locationNorm(p.seller_state)!==locationNorm(buyerLocation.state)?2:buyerLocation.city&&locationNorm(p.seller_city)===locationNorm(buyerLocation.city)?0:1;
const locationBadge=p=>!p.seller_state?'Location not yet provided':buyerLocation.state?(locality(p)===0?'In your city':locality(p)===1?'In your state':'Other location'):'';
const locationToolbar=()=>`<form id="buyerLocation" style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin:12px 0"><label>Shopping in: state<select name="state" aria-label="Shopping state"><option value="">All locations</option>${FUSTECHHub_STATES.map(x=>`<option ${x===buyerLocation.state?'selected':''}>${x}</option>`).join('')}</select></label><label>City / town<input name="city" aria-label="Shopping city" maxlength="60" value="${esc(buyerLocation.city)}" placeholder="e.g. Ikeja"></label><button class="ghost" type="submit">Apply location</button><button class="ghost" type="button" id="clearLocation">Clear</button><small>City/state matching—not measured distance. Confirm delivery arrangements with the seller.</small></form>`;
const sortA=a=>[...a].sort((x,y)=>avail(y)-avail(x));
// Interleave products across categories so no single category dominates multi-category listings
const mixA=a=>{const av=a.filter(avail),so=a.filter(x=>!avail(x));
  const interleave=list=>{const buckets=new Map();for(const p of list){const k=p.category_id||p.collection||'x';if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(p)}
    const qs=[...buckets.values()],out=[];let more=true;while(more){more=false;for(const q of qs)if(q.length){out.push(q.shift());more=true}}return out};
  return interleave(av).concat(interleave(so))};
const filterAndSort=(base,useMix=false)=>{
  let list=[...base];
  const q=Q.trim().toLowerCase();
  if(q){
    list=list.filter(p=>[p.name,p.description,p.category,p.seller_name,p.seller_location].some(f=>String(f||'').toLowerCase().includes(q)));
  }
  const baseOrder=useMix?mixA(list):sortA(list);
  return baseOrder.sort((a,b)=>(avail(b)-avail(a))||(locality(a)-locality(b))||(SORT==='price_asc'?a.price-b.price:SORT==='price_desc'?b.price-a.price:SORT==='newest'?(b.created_at||0)-(a.created_at||0):0));
};
const searchToolbar=(placeholder='Search products, categories, or sellers…')=>`${locationToolbar()}<div class="search-bar">
  <div class="s-inp"><input id="qInput" type="search" value="${esc(Q)}" placeholder="${esc(placeholder)}" aria-label="Search products">${Q?'<button type="button" class="s-clr" id="qClear" aria-label="Clear search">✕</button>':''}</div>
  <select id="qSort" aria-label="Sort products">
    <option value="featured" ${SORT==='featured'?'selected':''}>Local first · Featured Mix</option>
    <option value="newest" ${SORT==='newest'?'selected':''}>Sort: Newest Arrivals</option>
    <option value="price_asc" ${SORT==='price_asc'?'selected':''}>Price: Low to High</option>
    <option value="price_desc" ${SORT==='price_desc'?'selected':''}>Price: High to Low</option>
  </select>
</div>`;
const shopTabs=(k,cnt)=>`<div class="cat-bar">${shopChips(k)}<span class="cnt" id="resCnt">${cnt!=null?`${cnt} item${cnt===1?'':'s'}`:''}</span></div>`;
const shopChips=k=>`<div class="chips" style="margin:0"><a class="${k==='all'?'on':''}" href="#/shop">Shop All</a><a class="${k==='categories'?'on':''}" href="#/categories">Shop by Categories</a></div>`;
const mktGroups=()=>{const seenSlugs=new Set(cols()),seenNames=new Set(cols().map(c=>lbl(c).toLowerCase()));seenNames.add('jewelry');seenNames.add('jewellery');seenNames.add('food and snacks');
  return M.filter(m=>!m.reserved&&m.slug!=='other'&&!seenSlugs.has(m.slug)&&!seenNames.has(m.name.toLowerCase())).map(m=>({slug:m.slug,name:m.slug==='cereals-groceries'?'Food and Cereals':m.name}))};
const avail=p=>p.status==='available'&&p.quantity!==0;
const save=()=>{try{localStorage.setItem('fustech_cart',JSON.stringify(cart))}catch{}const n=cart.reduce((a,i)=>a+i.qty,0);$('#cc').textContent=n;if($('#mcc'))$('#mcc').textContent=n};
const pid=v=>String(v??'').startsWith('vp-')?String(v):Number(v);
const img=p=>p.image_key?`<img loading="lazy" src="/api/images/${p.image_key}" alt="${esc(p.name)}">`:'<div class="ph"><img class="ph-mark" src="/assets/fustechhub-logo.png" alt="FUSTECHHub"></div>';
const card=p=>{const tg=!avail(p)?(p.temporarily_unavailable?'Unavailable':'Sold out'):p.is_new?'New':p.best_seller?'Best seller':'';
  const catLine=p.seller_type==='vendor'&&p.seller_slug
    ?`${esc(p.category||'Marketplace')} · <a href="#/store/${esc(p.seller_slug)}" style="text-decoration:underline;font-weight:600">${esc(p.seller_name)}</a>`
    :esc(p.category||'FUSTECHHub');
  return`<div class="card"><a class="media" href="#/product/${esc(p.id)}"><span class="tag">${tg}</span>${img(p)}</a>
<div class="in"><span class="cat-lbl">${catLine}</span><a class="ttl" href="#/product/${esc(p.id)}"><h4>${esc(p.name)}</h4></a><small style="display:block;margin:7px 0;color:#52658f">${esc(p.seller_location||'Location not yet provided')}${buyerLocation.state&&p.seller_state?' · '+esc(locationBadge(p)):''}</small><span class="price">${naira(p.price)}</span>
<button class="btn" data-add="${esc(p.id)}" ${avail(p)?'':'disabled'}>${avail(p)?'Add to cart':(p.temporarily_unavailable?'Unavailable':'Sold out')}</button></div></div>`};
const grid=a=>a.length?`${buyerLocation.state&&!a.some(p=>avail(p)&&locality(p)===0)&&buyerLocation.city?'<p class="muted">No matching available products found in your city. Here are options from other locations, including any sold-out listings.</p>':''}<div class="grid">${a.map(card).join('')}</div>`:`<p class="c muted">${Q?`No products matched "${esc(Q)}". <a href="#" id="resetQ"><b>Show all items</b></a>`:'Nothing here yet — please check back soon.'}</p>`;
const section=(t,a)=>a.length?`<section class="sec"><div class="wrap"><h2 class="c">${t}</h2>${grid(mixA(a).slice(0,8))}</div></section>`:'';
const add=raw=>{const id=pid(raw),p=P.find(x=>String(x.id)===String(id));if(!p||!avail(p))return;const i=cart.find(x=>String(x.id)===String(id));
  if(i){if(p.quantity>0&&i.qty>=p.quantity)return toast('Only '+p.quantity+' in stock',1);if(i.qty>=999)return;i.qty++}else cart.push({id,qty:1});save();toast('Added to cart')};

let activeFilterSpec=null; // enables instant keystroke updates without losing input focus!
function updateLiveGrid(){
  if(!activeFilterSpec)return;
  const list=filterAndSort(activeFilterSpec.items(),activeFilterSpec.mix);
  const gWrap=$('#liveGrid');if(gWrap)gWrap.innerHTML=grid(list);
  const cEl=$('#resCnt');if(cEl)cEl.textContent=`${list.length} item${list.length===1?'':'s'}`;
}

// Round-robin by business, then category: avoid one large catalogue crowding out sellers.
const marketplaceSelection=(items,limit=8)=>{
  const buckets=new Map();
  for(const p of [...items].filter(avail).sort((a,b)=>(b.created_at||0)-(a.created_at||0))){
    const key=p.seller_type==='vendor'?'vendor-'+p.vendor_id:'wumi';
    if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(p);
  }
  const keys=[...buckets.keys()].sort((a,b)=>a==='wumi'?-1:b==='wumi'?1:0);
  const queues=keys.map(k=>mixA(buckets.get(k))),out=[];
  while(out.length<limit&&queues.some(q=>q.length))for(const q of queues){if(q.length&&out.length<limit)out.push(q.shift())}
  return out;
};
const pages={
home(){activeFilterSpec=null;const f=P.filter(p=>p.featured),n=P.filter(p=>p.is_new),b=P.filter(p=>p.best_seller);
  const heroImg='/assets/campus-shopping-full-body.png?v=bagprint8';
  const legacyT=/feel beautiful/i.test(S.hero_title||'');
  const hTitle=(!S.hero_title||legacyT||/Your campus\. Your (?:finds|marketplace)\./i.test(S.hero_title))?'Your Campus Marketplace. Everything You Need, All in One Place.':S.hero_title;
  return`<section class="hero2"><div class="wrap hero-split"><div class="hero-copy"><p class="kick">FUSTECHHub · Your Campus. Your Sellers. One Student Marketplace.</p><h1>${esc(hTitle)}</h1>
  <p class="hero-description">Discover products, explore student-owned stores and connect with sellers within your campus community.</p><div class="hero-btns"><a class="btn" href="/marketplace.html">Explore Marketplace</a><a class="btn ghost" href="#/categories">Browse Categories</a></div></div>
  <div class="hero-art"><img src="${heroImg}" alt="Full-length student in a white blouse, blue jeans and white sneakers holding blue and white shopping bags" width="815" height="1159"></div></div></section>
  <section class="intro wrap"><h2>Your student marketplace</h2>
  <p>Explore exciting finds, discover something new, and enjoy a convenient shopping experience with a variety of products to suit different needs and interests.</p>
  <div class="pts"><div><b>Something for everyone</b><span>Exciting finds for every need &amp; interest</span></div><div><b>Shop with ease</b><span>Simple, direct ordering on WhatsApp</span></div><div><b>Delivered to you</b><span>Tell us where, we’ll arrange the rest</span></div></div></section>
  <div class="wrap"><div class="tiles two"><a class="tile" href="#/shop"><h3>Shop All</h3>Browse &amp; search all available products on FUSTECHHub</a><a class="tile" href="#/categories"><h3>Shop by Categories</h3>Explore different product categories</a></div></div>
  ${section('Discover the Marketplace',marketplaceSelection(P))}${section('Featured',f)}${section('New Arrivals',n)}
  ${S.promo_text?`<div class="promo"><h2>${esc(S.promo_text)}</h2><p><a class="btn" href="#/shop">Shop All</a></p></div>`:''}
  ${section('Best Sellers',b)}${P.length?'':'<p class="c sec">Our collection is arriving soon.</p>'}
  <div class="c sec"><a class="btn" href="#/shop">Shop All</a> <a class="ghost" href="#/categories" style="margin-left:6px">Shop by Categories</a></div>`},
all(){activeFilterSpec={items:()=>P,mix:true};const list=filterAndSort(P,true);
  return`<div class="wrap sec"><p class="crumb"><a href="#/">Home</a> / <span>Shop All</span></p><h1>Shop All</h1>${searchToolbar()}${shopTabs('all',list.length)}<div id="liveGrid">${grid(list)}</div></div>`},
categories(){activeFilterSpec=null;const cCards=cols().map(k=>{const sub=C.filter(c=>c.collection===k),cnt=P.filter(p=>p.collection===k).length;
    return`<a class="tile" href="#/${k}"><h3>${esc(lbl(k))}</h3>${sub.length?esc(sub.map(x=>x.name).slice(0,4).join(' · ')):'Explore '+esc(lbl(k)).toLowerCase()}<small style="display:block;margin-top:6px;opacity:.7">${cnt} item(s)</small></a>`});
  const mCards=mktGroups().map(m=>{const cnt=P.filter(p=>p.collection===m.slug||p.category_slug===m.slug).length;
    return`<a class="tile" href="#/category/${esc(m.slug)}"><h3>${esc(m.name)}</h3>Explore ${esc(m.name.toLowerCase())}<small style="display:block;margin-top:6px;opacity:.7">${cnt?cnt+' item(s)':'Coming soon'}</small></a>`});
  return`<div class="wrap sec"><p class="crumb"><a href="#/">Home</a> / <span>Categories</span></p><h1>Shop by Categories</h1>${shopTabs('categories')}<p class="muted" style="margin:0 0 22px">Explore product categories across FUSTECHHub.</p><div class="tiles">${cCards.concat(mCards).join('')}</div>${C.length?`<h2 class="sub2" style="margin-top:38px">Subcategories</h2><div class="ctiles">${C.map(c=>`<a class="tile sm" href="#/shop/${c.slug}">${esc(c.name)}<small>${P.filter(p=>p.category_id===c.id).length} item(s)</small></a>`).join('')}</div>`:''}</div>`},
coll(k){const base=()=>P.filter(p=>p.collection===k);activeFilterSpec={items:base,mix:true};const cats=C.filter(c=>c.collection===k),items=filterAndSort(base(),true);
  return`<div class="wrap sec"><p class="crumb"><a href="#/">Home</a> / <a href="#/categories">Categories</a> / <span>${esc(lbl(k))}</span></p><h1>${esc(lbl(k))}</h1>${cats.length?`<h2 class="sub2">Choose a subcategory</h2><div class="ctiles">${cats.map(c=>`<a class="tile sm" href="#/shop/${c.slug}">${esc(c.name)}<small>${P.filter(p=>p.category_id===c.id).length} item(s)</small></a>`).join('')}</div>`:''}
  ${searchToolbar('Search inside '+lbl(k)+'…')}<div class="cat-bar"><h2 class="sub2" style="margin:0">All ${esc(lbl(k).toLowerCase())}</h2><span class="cnt" id="resCnt">${items.length} item${items.length===1?'':'s'}</span></div><div id="liveGrid">${grid(items)}</div></div>`},
mcat(slug){if(cols().includes(slug))return pages.coll(slug);
  const m=mktGroups().find(x=>x.slug===slug)||M.find(x=>x.slug===slug);if(!m)return pages.categories();
  const title=m.slug==='cereals-groceries'?'Food and Cereals':m.name;
  const base=()=>P.filter(p=>p.collection===slug||p.category_slug===slug);activeFilterSpec={items:base,mix:false};const items=filterAndSort(base(),false);
  return`<div class="wrap sec"><p class="crumb"><a href="#/">Home</a> / <a href="#/categories">Categories</a> / <span>${esc(title)}</span></p><h1>${esc(title)}</h1>${base().length?`${searchToolbar('Search inside '+title+'…')}<div id="liveGrid">${grid(items)}</div>`:'<p class="c muted sec">New products from businesses in this category are arriving soon — check back shortly or browse <a href="#/shop">Shop All</a>.</p>'}</div>`},
cat(slug){if(!slug)return pages.all();const c=C.find(x=>x.slug===slug);if(!c)return pages.all();
  const base=()=>P.filter(p=>p.category_slug===slug);activeFilterSpec={items:base,mix:false};const items=filterAndSort(base(),false);
  return`<div class="wrap sec"><p class="crumb"><a href="#/">Home</a> / <a href="#/categories">Categories</a> / <a href="#/${c.collection}">${esc(lbl(c.collection))}</a> / <span>${esc(c.name)}</span></p><h1>${esc(c.name)}</h1>${searchToolbar('Search '+c.name+'…')}<div class="cat-bar"><span></span><span class="cnt" id="resCnt">${items.length} item${items.length===1?'':'s'}</span></div><div id="liveGrid">${grid(items)}</div></div>`},
store(slug){
  const s=String(slug||'').trim().toLowerCase();
  const base=()=>P.filter(p=>p.seller_type==='vendor'&&(p.seller_slug===s||String(p.vendor_id)===s));
  const sample=base()[0];
  const meta=sample?{business_name:sample.seller_name,description:sample.seller_bio,location:sample.seller_location,delivery_note:sample.seller_delivery_note,category:sample.category,founding:sample.seller_founding}:storeCache.get(s);
  if(!meta){
    activeFilterSpec=null;
    api('/api/store?slug='+encodeURIComponent(s)).then(d=>{storeCache.set(s,d);render()}).catch(()=>{app.innerHTML='<div class="wrap sec c"><h2>Seller shop not found</h2><p class="muted">Explore all businesses and products across FUSTECHHub.</p><a class="btn" href="#/shop">Explore All FUSTECHHub Products</a></div>'});
    return'<div class="load">Loading seller shop…</div>';
  }
  activeFilterSpec={items:base,mix:false};
  const items=filterAndSort(base(),false);
  const others=mixA(P.filter(p=>p.seller_slug!==s)).slice(0,4);
  return`<div class="wrap sec">
    <p class="crumb"><a href="#/">Home</a> / <a href="#/shop">FUSTECHHub Marketplace</a> / <span>${esc(meta.business_name)}</span></p>
    <div class="store-banner">
      <div>
        <span class="store-pill">✓ Verified Seller on FUSTECHHub${meta.founding?` · Founding Vendor #${meta.founding}`:''}</span>
        <h1>${esc(meta.business_name)}</h1>
        <p>${esc(meta.category)}${meta.location?` · ${esc(meta.location)}`:''}${meta.description?` — ${esc(meta.description)}`:''}</p>
        ${meta.delivery_note?`<p style="margin-top:6px;font-size:.86rem;opacity:.9"><b>Delivery info:</b> ${esc(meta.delivery_note)}</p>`:''}
      </div>
      <div><a class="btn" href="#/shop">Explore All FUSTECHHub Products &rarr;</a></div>
    </div>
    <div class="store-note">
      <span><b>One Shared FUSTECHHub Cart:</b> Add items from <b>${esc(meta.business_name)}</b> and keep shopping across FUSTECHHub — everything checks out together!</span>
      <a href="#/categories" style="font-weight:700;color:#b8d4ff">Browse Other Categories &rarr;</a>
    </div>
    ${base().length?`${searchToolbar('Search inside '+meta.business_name+'…')}<div class="cat-bar"><h2 class="sub2" style="margin:0">Products by ${esc(meta.business_name)}</h2><span class="cnt" id="resCnt">${items.length} item${items.length===1?'':'s'}</span></div><div id="liveGrid">${grid(items)}</div>`:'<p class="c muted sec">This verified seller is preparing their first product listings — check back soon!</p>'}
    ${others.length?`<div style="margin-top:48px;padding-top:32px;border-top:1px solid var(--mist)"><div class="cat-bar"><h2 class="sub2" style="margin:0">Explore More Across FUSTECHHub Marketplace</h2><a href="#/shop" style="font-weight:600;color:#b8d4ff">View All &rarr;</a></div>${grid(others)}</div>`:''}
  </div>`;
},
product(id){activeFilterSpec=null;const p=P.find(x=>String(x.id)===String(id));if(!p)return'<div class="wrap sec c"><h2>Product not found</h2><a class="btn" href="#/shop">Back to shop</a></div>';
  const sellerHtml=p.seller_type==='vendor'
    ?`${esc(p.category)} · <b>Sold by <a href="#/store/${esc(p.seller_slug)}" style="color:#b8d4ff;text-decoration:underline">${esc(p.seller_name)}</a></b>${p.seller_location?' ('+esc(p.seller_location)+')':''}`
    :`${esc(p.category)} · <b>Sold by FUSTECHHub</b> · ${esc(p.seller_location||'Location not yet provided')}`;
  return`<div class="wrap sec pd"><div>${img(p)}</div><div><p class="muted">${sellerHtml}</p><h1>${esc(p.name)}</h1><p class="price" style="font-size:1.5rem">${naira(p.price)}</p>
  <p style="white-space:pre-line">${esc(p.description)}</p>${p.seller_delivery_note?`<p class="muted" style="font-size:.9rem"><b>Seller delivery note:</b> ${esc(p.seller_delivery_note)}</p>`:''}<p>${avail(p)?(p.quantity<0?'Available to order':'In stock'):`<b>${p.temporarily_unavailable?'Temporarily unavailable':'Sold out'}</b>`}</p><div style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn" data-add="${esc(p.id)}" ${avail(p)?'':'disabled'}>Add to cart</button> <a class="ghost" href="#/cart">View cart</a>${p.seller_type==='vendor'?`<a class="ghost" href="#/store/${esc(p.seller_slug)}">Visit Seller Shop</a>`:''}</div></div></div>`},
track(){activeFilterSpec=null;
  const o=trackState;
  const steps=['Order Placed','Accepted / Confirmed','Payment Confirmed','Delivered & Verified'];
  const activeIdx=o?(o.step>=5?4:o.step>=4?3:o.step>=3?2:o.step>=2?1:0):-1;
  return`<div class="wrap sec" style="max-width:680px">
    <p class="crumb"><a href="#/">Home</a> / <span>Track Order</span></p>
    <h1>Track Your Order</h1>
    <p class="muted" style="margin-top:-6px">Enter your FUSTECHHub Order ID (for example <code>FUSTECHHub-0001</code> or <code>FUSTECHHub-V0001</code>) and the phone number used at checkout.</p>
    <form id="tf" style="background:#F7FAFF;border:1px solid var(--mist);border-radius:16px;padding:18px;margin:18px 0">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">
        <label style="margin:0">Order ID<input name="order_no" required placeholder="e.g. FUSTECHHub-V0002" value="${esc(o?.order_no||'')}"></label>
        <label style="margin:0">Phone Number<input name="phone" type="tel" required placeholder="e.g. 08031234567"></label>
      </div>
      <button class="btn" style="margin-top:14px;width:100%">Check Order Status</button>
    </form>
    ${o?`<div class="row" style="display:block;padding:20px;border-radius:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div><b style="font-size:1.1rem">${esc(o.order_no)}</b> · <span class="muted">Fulfilled by <b>${esc(o.seller_name)}</b></span></div>
        <b class="price">${naira(o.total)}</b>
      </div>
      ${o.status==='rejected'?`<div style="background:#fde8e8;border:1px solid #f5c2c2;color:#7a1f1f;padding:10px 12px;border-radius:10px;margin:12px 0"><b>Order Declined:</b> ${esc(o.reject_reason||'Please contact the seller or FUSTECHHub on WhatsApp.')}</div>`:`<div class="track-steps">${steps.map((lblTxt,idx)=>`<div class="t-step ${idx<activeIdx?'done':idx===activeIdx?'cur':''}">${idx<activeIdx?'✓ ':''}${lblTxt}</div>`).join('')}</div>`}
      <div class="muted" style="font-size:.88rem;margin:8px 0">
        <b>Customer:</b> ${esc(o.customer_name)} · <b>Area:</b> ${esc(o.zone)}<br>
        <b>Items:</b> ${o.items.map(i=>`${esc(i.name)} × ${i.qty}`).join(', ')}<br>
        <b>Placed:</b> ${fmtD(o.created_at)}${o.delivered_at?` · <b>Delivered:</b> ${fmtD(o.delivered_at)}`:''}${o.verified_at?` · <b>Verified by FUSTECHHub:</b> ${fmtD(o.verified_at)}`:''}
      </div>
      ${o.bank&&o.step<3&&o.status!=='rejected'?`<div style="background:#EEF3FB;border:1px solid var(--mist);border-radius:10px;padding:10px 12px;font-size:.88rem;margin:10px 0"><b>Verified Seller Bank Account:</b> ${esc(o.bank.bank_name)} · <b>${esc(o.bank.account_number)}</b> (${esc(o.bank.account_name)})</div>`:''}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        ${o.receipt_url?`<a class="btn" target="_blank" rel="noopener" href="${esc(o.receipt_url)}">Open Official Receipt</a>`:''}
        ${o.seller_whatsapp?`<a class="ghost" target="_blank" rel="noopener" href="https://wa.me/${esc(o.seller_whatsapp)}?text=${encodeURIComponent('Hello '+o.seller_name+', checking on my FUSTECHHub order '+o.order_no)}">Chat on WhatsApp</a>`:''}
      </div>
    </div>`:''}
  </div>`},
cart(){activeFilterSpec=null;const L=cart.map(i=>({i,p:P.find(x=>String(x.id)===String(i.id))})).filter(x=>x.p&&avail(x.p));
  if(!L.length)return'<div class="wrap sec c"><h2>Your cart is empty</h2><a class="btn" href="#/shop">Continue shopping</a></div>';
  const t=L.reduce((a,{i,p})=>a+p.price*i.qty,0),hasWumi=L.some(({p})=>p.seller_type!=='vendor'),hasVendor=L.some(({p})=>p.seller_type==='vendor');
  return`<div class="wrap sec" style="max-width:720px"><h1>Your Cart</h1>${hasVendor?'<p class="muted" style="margin-top:-6px">Orders with marketplace seller items are routed directly to each verified seller on WhatsApp with an official FUSTECHHub receipt.</p>':''}${L.map(({i,p})=>`<div class="row">${img(p)}<div class="g"><b>${esc(p.name)}</b>${p.seller_type==='vendor'?`<br><small class="muted">Seller: <a href="#/store/${esc(p.seller_slug)}">${esc(p.seller_name)}</a></small>`:''}<br>${naira(p.price)}</div>
  <span class="q"><button data-dec="${esc(p.id)}" aria-label="Less">−</button>${i.qty}<button data-inc="${esc(p.id)}" aria-label="More">+</button></span><button class="ghost" data-rm="${esc(p.id)}" aria-label="Remove">✕</button></div>`).join('')}
  <div class="sum" id="sum" data-sub="${t}" data-wumi="${hasWumi?1:0}"></div><form id="co"><label>Your name<input name="name" required minlength="2" maxlength="80" autocomplete="name"></label>
  <label>Phone number<input name="phone" type="tel" required minlength="7" maxlength="20" autocomplete="tel" inputmode="tel"></label>
  <label>Street address<input name="address" required minlength="3" maxlength="200" autocomplete="street-address"></label>
  ${Z.length?`<label>Delivery area<select name="zone_id" id="zone" required><option value="">Choose your area…</option>${Z.map(z=>`<option value="${z.id}">${esc(z.name)} — ${!hasWumi||z.fee==null?'fee confirmed on WhatsApp':naira(z.fee)}</option>`).join('')}</select></label>`:''}
  <button class="btn" style="width:100%">Order via WhatsApp</button></form></div>`},
about:()=>{activeFilterSpec=null;return`<div class="wrap sec c" style="max-width:700px"><h1>About FUSTECHHub</h1><p>FUSTECHHub brings you a world of products from different businesses, all in one place. Explore exciting finds, discover something new, and enjoy a convenient shopping experience with a wide variety of products to suit different needs and interests.</p><p>Your campus. Your sellers. One marketplace — with personal service on WhatsApp from order to delivery.</p><p style="margin-top:22px"><a class="btn" href="#/shop">Explore Marketplace</a> <a class="ghost" href="/vendor/" style="margin-left:8px">Become a Seller</a></p></div>`},
contact:()=>{activeFilterSpec=null;return`<div class="wrap sec c" style="max-width:600px"><h1>Contact Us</h1>${S.contact_phone?`<p>Phone: <a href="tel:${esc(S.contact_phone)}">${esc(S.contact_phone)}</a></p>`:''}${S.contact_email?`<p>Email: <a href="mailto:${esc(S.contact_email)}">${esc(S.contact_email)}</a></p>`:''}
  ${S.whatsapp_number?`<p><a class="btn" href="https://wa.me/${esc(S.whatsapp_number)}">Chat on WhatsApp</a></p>`:'<p class="muted">Contact details coming soon.</p>'}</div>`}};
const sumUpdate=()=>{const s=$('#sum');if(!s)return;const sub=+s.dataset.sub,hasW=+s.dataset.wumi,z=Z.find(x=>x.id==($('#zone')||{}).value);let fee='Choose your delivery area',tot=naira(sub);
  if(!hasW){fee='Confirmed directly with seller on WhatsApp';tot=naira(sub)+' + delivery'}
  else if(!Z.length||(z&&z.fee==null)){fee='To be confirmed on WhatsApp';tot=naira(sub)+' + delivery'}else if(z){fee=naira(z.fee);tot=naira(sub+z.fee)}
  s.innerHTML=`<p><span>Subtotal</span><b>${naira(sub)}</b></p><p><span>Delivery fee</span><b>${fee}</b></p><h2>Total: ${tot}</h2>`};
const fm=$('#fullmenu'),menuBtn=$('#menu');
const closeMenu=()=>{if(!fm||fm.hidden)return;fm.classList.remove('open');document.body.classList.remove('menu-open');menuBtn.setAttribute('aria-expanded','false');fm.setAttribute('aria-hidden','true');setTimeout(()=>{if(!fm.classList.contains('open'))fm.hidden=true},240)};
const openMenu=()=>{if(!fm)return;fm.hidden=false;fm.setAttribute('aria-hidden','false');menuBtn.setAttribute('aria-expanded','true');document.body.classList.add('menu-open');requestAnimationFrame(()=>fm.classList.add('open'));const cb=$('#menu-close');if(cb)cb.focus({preventScroll:true})};
function render(){const[r='',a='']=location.hash.slice(2).split('/');
  const h={'':()=>pages.home(),shop:()=>pages.cat(a),categories:()=>pages.categories(),category:()=>pages.mcat(a),store:()=>pages.store(a),track:()=>pages.track(),jewels:()=>pages.coll('jewels'),bites:()=>pages.coll('bites'),product:()=>pages.product(a),cart:()=>pages.cart(),about:()=>pages.about(),contact:()=>pages.contact()}[r]||(cols().includes(r)?()=>pages.coll(r):()=>pages.home());
  app.innerHTML=h();sumUpdate();scrollTo(0,0);closeMenu();
  document.querySelectorAll('#fullmenu [data-r]').forEach(el=>el.classList.toggle('active',el.dataset.r===r));
  document.title='FUSTECHHub – Your Campus. Your Sellers. One Student Marketplace.'}
document.addEventListener('input',e=>{if(e.target.id==='qInput'){Q=e.target.value;updateLiveGrid()}});
document.addEventListener('change',e=>{if(e.target.id==='zone')sumUpdate();if(e.target.id==='qSort'){SORT=e.target.value;updateLiveGrid()}});
document.addEventListener('click',e=>{
  if(e.target.id==='clearLocation'){buyerLocation={state:'',city:''};try{localStorage.removeItem('fustech_buyer_location')}catch{}render();return}
  if(fm&&!fm.hidden&&e.target.closest('#fullmenu a,[data-mclose]')){closeMenu()}
  if(e.target.id==='qClear'||e.target.closest('#resetQ')){e.preventDefault();Q='';const inp=$('#qInput');if(inp){inp.value='';inp.focus()}updateLiveGrid();return}
  const t=e.target.closest('[data-add],[data-inc],[data-dec],[data-rm]');if(!t)return;
  if(t.dataset.add)return add(t.dataset.add);const id=pid(t.dataset.inc||t.dataset.dec||t.dataset.rm),i=cart.find(x=>String(x.id)===String(id)),p=P.find(x=>String(x.id)===String(id));
  if(t.dataset.inc){if(p&&p.quantity>0&&i.qty>=p.quantity)return toast('Only '+p.quantity+' in stock',1);if(i.qty>=999)return;i.qty++}if(t.dataset.dec&&--i.qty<1)cart=cart.filter(x=>x!==i);if(t.dataset.rm)cart=cart.filter(x=>x!==i);save();render()});
document.addEventListener('submit',async e=>{
  if(e.target.id==='buyerLocation'){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(d.city.trim()&&!d.state)return toast('Choose a state for your city',1);buyerLocation={state:d.state,city:d.city.trim().replace(/\s+/g,' ')};try{localStorage.setItem('fustech_buyer_location',JSON.stringify(buyerLocation))}catch{}render();return}

  if(e.target.id==='tf'){
    e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;b.textContent='Checking…';
    try{const d=Object.fromEntries(new FormData(e.target));trackState=await api('/api/track-order',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)});render()}
    catch(x){toast(x.message,1);b.disabled=false;b.textContent='Check Order Status'}
    return;
  }
  if(e.target.id!=='co')return;e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;b.textContent='Please wait…';
  try{const d=Object.fromEntries(new FormData(e.target));const r=await api('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...d,items:cart})});
    cart=[];save();
    if(r.split&&r.orders?.length>1){
      app.innerHTML=`<div class="wrap sec" style="max-width:680px"><h1>Orders Created</h1><p>Your cart contained items from ${r.orders.length} sellers on FUSTECHHub, so we created a separate verified order and receipt for each seller:</p>
      ${r.orders.map(o=>`<div class="row" style="display:block;padding:16px;border-radius:14px"><b>${esc(o.no)} · ${esc(o.seller_name)}</b> — ${naira(o.total)}<br>${o.bank?`<span class="muted">Bank: ${esc(o.bank.bank_name)} · ${esc(o.bank.account_number)} (${esc(o.bank.account_name)})</span><br>`:''}<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn" target="_blank" rel="noopener" href="${esc(o.url)}">Send on WhatsApp</a><a class="ghost" target="_blank" rel="noopener" href="${esc(o.receipt_url)}">View Receipt</a></div></div>`).join('')}</div>`;
      return;
    }
    location.href=r.url}
  catch(x){toast(x.message,1)}b.disabled=false;b.textContent='Order via WhatsApp'});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fm&&!fm.hidden){closeMenu();menuBtn.focus({preventScroll:true})}});
menuBtn.onclick=()=>fm&&!fm.hidden?closeMenu():openMenu();
if($('#menu-close'))$('#menu-close').onclick=()=>{closeMenu();menuBtn.focus({preventScroll:true})};
$('#yr').textContent=new Date().getFullYear();
addEventListener('hashchange',render);
(async()=>{try{[P,C,S,Z,M]=await Promise.all([api('/api/products'),api('/api/categories'),api('/api/settings'),api('/api/zones').catch(()=>[]),api('/api/market-categories').catch(()=>[])])}catch(e){app.innerHTML='<div class="load">Could not load the shop. Please refresh.</div>';return}
  cart=cart.filter(i=>P.some(p=>String(p.id)===String(i.id))).map(i=>({...i,id:pid(i.id)}));save();
  const soc=[['instagram_url','Instagram'],['tiktok_url','TikTok'],['facebook_url','Facebook']].filter(([k])=>S[k]).map(([k,n])=>`<a href="${esc(S[k])}" rel="noopener" target="_blank">${n}</a>`).join('')+(S.contact_email?`<a href="mailto:${esc(S.contact_email)}">${esc(S.contact_email)}</a>`:'')+(S.whatsapp_number?`<a href="https://wa.me/${esc(S.whatsapp_number)}">WhatsApp</a>`:'');
  $('#fc').innerHTML=soc;if($('#m-social'))$('#m-social').innerHTML=soc;
  if($('#m-cats')){$('#m-cats').innerHTML=cols().map(k=>`<a href="#/${esc(k)}">${esc(lbl(k))}</a>`).concat(mktGroups().map(m=>`<a href="#/category/${esc(m.slug)}">${esc(m.name)}</a>`)).join('')}
  render()})();
