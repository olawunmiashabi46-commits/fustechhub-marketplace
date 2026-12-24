// Live data for the supplied Listings & Moderation design.
(()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const body=$('tbody');let rows=[],type='all',status='all',query='',selected=null;
const note=t=>body.innerHTML=`<tr><td class="p-4" colspan="5">${esc(t)}</td></tr>`;
async function api(url,method='GET',data){const r=await fetch(url,{method,headers:data?{'Content-Type':'application/json'}:{},body:data&&JSON.stringify(data)});const d=await r.json().catch(()=>({}));if(r.status===401){location.href='/admin/';}if(!r.ok)throw Error(d.error||'Something went wrong. Try again.');return d}
// header and drawer links
all('a').forEach(a=>{const t=a.textContent.trim().toLowerCase();a.href=/overview|dashboard|vendor/.test(t)?'/admin/':/wishlist/.test(t)?'/app.html#/wishlist':/store/.test(t)?'/app.html#/stores':/shop/.test(t)?'/app.html#/shop':/^fustechhub$/.test(t)?'https://fustechhub.com.ng':/home/.test(t)?'/':'/admin/'});
const action=(id,a,label,color)=>`<button type="button" data-id="${id}" data-act="${a}" class="font-label text-label-sm ${color} hover:underline">${label}</button>`;
const buttons=p=>(p.status!=='approved'?action(p.id,'approve',p.status==='removed'?'Restore':'Approve','text-success'):action(p.id,'remove','Remove','text-error'))+(p.status==='pending'?action(p.id,'reject','Reject','text-error'):'');
function draw(){const list=rows.filter(p=>(type==='all'||p.kind===type)&&(status==='all'||p.state===status)&&(p.name+' '+p.vendor).toLowerCase().includes(query));
if(!list.length)note('No listings match.');else body.innerHTML=list.map(p=>`<tr class="${p.state==='pending'?'bg-warning/5':''}"><td class="py-3.5 px-4"><div class="flex items-center gap-3">${p.image_key?`<img src="/api/images/${encodeURIComponent(p.image_key)}" alt="" class="w-11 h-11 rounded-lg object-cover shrink-0">`:''}<div><p class="font-title text-title-md text-light-primary">${esc(p.name)}</p><p class="font-body text-body-sm">${esc(p.label)} • ${new Date(p.created_at).toLocaleDateString('en-GB')}</p></div></div></td><td class="py-3.5 px-3"><p class="font-body text-body-sm">${esc(p.vendor)}</p><span class="rounded-full bg-light-primary/10 px-2 py-0.5 font-label text-label-sm">${p.who}</span></td><td class="py-3.5 px-3 font-label text-label-md">₦${Number(p.price).toLocaleString('en-NG')}</td><td class="py-3.5 px-3"><span class="rounded-full border border-light-outline-variant px-2.5 py-0.5 font-label text-label-sm capitalize">${esc(p.state)}</span></td><td class="py-3.5 px-4 text-right"><div class="inline-flex items-center gap-2">${action(p.id,'review','Review','text-electric-blue')}${buttons(p)}</div></td></tr>`).join('');
panel(list.find(p=>p.id===selected?.id)||list[0])}
function panel(p){selected=p;const set=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t};
set('panel-title',p?p.name:'No listing selected');set('panel-vendor',p?`${p.vendor} (${p.who})`:'');set('panel-kind',p?p.label:'');set('panel-price',p?'₦'+Number(p.price).toLocaleString('en-NG'):'');
set('panel-desc',p?[p.description,p.details,p.access_link&&'Access link: '+p.access_link,p.reject_reason&&'Reason: '+p.reject_reason].filter(Boolean).join('\n\n'):'');
const d=document.getElementById('panel-desc');if(d)d.style.whiteSpace='pre-line';
for(const[id,ok]of[['panel-approve-btn',p&&p.status!=='approved'],['panel-reject-btn',p&&p.status==='pending']]){const b=document.getElementById(id);if(b)b.disabled=!ok,b.style.opacity=ok?1:.4}}
async function load(){const[l,b]=await Promise.all([api('/api/admin-listings?status=all'),api('/api/admin-business')]);const biz=new Set(b.map(x=>x.vendor_id));
rows=l.map(p=>({...p,state:p.status==='approved'?'active':p.status,who:biz.has(p.vendor_id)?'Business':'Student',label:{digital:'Digital Product',course:'Online Course'}[p.kind]||'Physical Product'}));draw()}
async function act(id,a){let reason;if(a==='reject'||a==='remove'){reason=prompt('Reason (the vendor will see it)');if(!reason)return}
try{await api('/api/admin-listings','PUT',{id,action:a,reason});await load()}catch(e){alert(e.message)}}
const pill=(cls,b,on,off)=>all(cls).forEach(x=>x.className=cls.slice(1)+' '+(x===b?on:off));
document.addEventListener('click',e=>{const b=e.target.closest('button');const drawer=$('#side-drawer-backdrop');
if(e.target===drawer)drawer.hidden=true;if(!b)return;const d=b.dataset;
if(b.id==='menu-open-btn')drawer.hidden=false;else if(b.id==='menu-close-btn')drawer.hidden=true;
else if(d.typeFilter){type=d.typeFilter;pill('.type-pill',b,'rounded-full bg-electric-blue text-light-on-primary px-3.5 py-1.5 font-label text-label-sm','rounded-full border border-light-outline-variant px-3.5 py-1.5 font-label text-label-sm');draw()}
else if(d.statusFilter){status=d.statusFilter;pill('.status-pill',b,'rounded-md bg-light-primary/10 border border-light-primary/20 px-3 py-1 font-label text-label-sm','rounded-md border border-light-outline-variant px-3 py-1 font-label text-label-sm');draw()}
else if(d.act){const id=Number(d.id);if(d.act==='review')panel(rows.find(p=>p.id===id));else act(id,d.act)}
else if(b.id==='panel-approve-btn'&&selected)act(selected.id,'approve');else if(b.id==='panel-reject-btn'&&selected)act(selected.id,'reject')});
$('#search-input').addEventListener('input',e=>{query=e.target.value.trim().toLowerCase();draw()});
const table=$('table');if(table)table.parentElement.style.overflowX='auto';
load().catch(e=>note(e.message));
})();
