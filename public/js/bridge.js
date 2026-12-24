// Connects the supplied design pages to live marketplace data.
(async()=>{
const shop='/app.html#/shop',all=(s,r=document)=>[...r.querySelectorAll(s)];
all('a').forEach(a=>{const k=((a.getAttribute('href')||'')+' '+a.textContent).toLowerCase(),h=a.getAttribute('href')||'';if(h.startsWith('#')&&h.length>1)return;
  a.href=/wishlist|saved/.test(k)?'/app.html#/wishlist':/store/.test(k)&&!/category/.test(k)?'/app.html#/stores':/sell|vendor dashboard|become/.test(k)?'/vendor/':/account|profile|sign in/.test(k)?'/app.html#/account':/category|shop|product|explore|food|see all/.test(k)?shop:/fustechhub-|pwa|fustechhub$/.test(k)?'https://fustechhub.com.ng':/home/.test(k)?'/':shop});
all('form').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();sessionStorage.q=f.querySelector('input')?.value||'';location.href=shop}));
// remove sample figures from the mock-up
all('body *').filter(e=>!e.children.length&&/^\s*\d+\+?\s*(items|student vendors|verified partners)\s*$/i.test(e.textContent)).forEach(e=>e.remove());
all('body *').filter(e=>!e.children.length&&/^\s*\d+\+\s*$/.test(e.textContent)).forEach(e=>e.parentElement.remove());
all('header a *, header button *').filter(e=>!e.children.length&&/^\s*\d+\s*$/.test(e.textContent)).forEach(e=>e.remove());
// Design examples stay where there is nothing real yet, labelled and not orderable
const sampleOnly=sec=>{const h=sec.querySelector('h2'),tag=document.createElement('p');tag.className='text-sm font-bold';tag.textContent='Sample listings for preview only. Not for sale.';
  (h?.parentElement===sec?h:h?.parentElement?.parentElement||h)?.after(tag);
  sec.addEventListener('click',e=>{if(e.target.closest('a,button')){e.preventDefault();e.stopPropagation();alert('This is a sample listing, so it cannot be opened or ordered.')}},true)};
let products=[],failed=false;try{const r=await fetch('/api/products');if(!r.ok)throw 0;products=await r.json()}catch{failed=true}
products.sort((a,b)=>b.created_at-a.created_at);
const sample=document.querySelector('article'),cls=(q,d)=>sample?.querySelector(q)?.className||d;
const el=(tag,className,text)=>{const e=document.createElement(tag);e.className=className;if(text)e.textContent=text;return e};
const card=p=>{const a=el('a',(sample?.className||'rounded-xl border p-3')+' block');a.href='/app.html#/product/'+encodeURIComponent(p.id);
  const box=el('div','rounded-md overflow-hidden aspect-square bg-light-surface-container-low');
  if(p.image_key){const i=el('img','w-full h-full object-cover');i.src='/api/images/'+encodeURIComponent(p.image_key);i.alt=p.name;box.append(i)}
  a.append(box,el('h3',cls('h3','font-headline font-bold'),p.name),el('p','font-bold text-electric-blue','₦'+Number(p.price).toLocaleString('en-NG')),el('p','text-sm',p.seller_name+(p.status==='available'?'':' · Sold out')));return a};
all('section').forEach(sec=>{const h=sec.querySelector('h2'),t=h?.textContent.toLowerCase()||'';
  if(/built by|partners|business vendors/.test(t))return sampleOnly(sec);
  let list;if(/featured/.test(t))list=products.filter(p=>p.featured).concat(products.filter(p=>!p.featured));
  else if(/food/.test(t))list=products.filter(p=>/food|snack/.test(p.category_slug));
  else if(/digital/.test(t))list=products.filter(p=>['digital','course'].includes(p.kind));
  else if(/recent|recommended/.test(t))list=products;else return;
  if(!list.length)return sampleOnly(sec);
  [...sec.children].filter(c=>!c.contains(h)).forEach(c=>c.remove());
  const grid=el('div','grid grid-cols-2 lg:grid-cols-4 gap-3');grid.append(...list.slice(0,4).map(card));
  sec.append(list.length?grid:el('p','text-sm',failed?'Could not load listings. Refresh to try again.':'No listings here yet.'))});
})();
