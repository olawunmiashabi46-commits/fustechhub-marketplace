// Live data for the supplied seller dashboard and Manage Listings designs.
setTimeout(()=>document.body.style.visibility='visible',4000); // never leave a blank page
(async()=>{
const all=(s,r=document)=>[...r.querySelectorAll(s)],leaves=r=>all('*',r).filter(e=>!e.children.length),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
async function api(url,method='GET',body){const r=await fetch(url,{method,headers:body?{'Content-Type':'application/json'}:{},body:body&&JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Something went wrong. Try again.');return d}
let me,list=[],filter='all',query='';
try{me=await api('/api/vendor/me');if(me.status!=='approved')throw 0}catch{location.replace('/vendor/?view=account');return}
all('a,button').forEach(a=>{const t=a.textContent.trim().toLowerCase();let to=/add (product|listing|new)|new listing/.test(t)?'/vendor/listing':/manage|view all/.test(t)?'/vendor/manage':/profile|settings|account/.test(t)?'/vendor/?view=account':/dashboard|overview/.test(t)?'/vendor/':/wishlist/.test(t)?'/app.html#/wishlist':/store/.test(t)?'/app.html#/stores':/shop/.test(t)?'/app.html#/shop':/^home$/.test(t)?'/':/fustechhub$/.test(t)?'https://fustechhub.com.ng':'';
  if(to){if(a.tagName==='A')a.href=to;else a.addEventListener('click',()=>location.href=to)}else if(a.tagName==='A')a.href='/vendor/'});
all('[id*=menu-open]').forEach(e=>e.remove());
leaves(document.body).forEach(e=>{if(/TechPoint|Emmanuel/.test(e.textContent))e.textContent=e.closest('h1,h2')?'Welcome back, '+me.business_name:me.business_name;else if(/^\s*(TP|EM|E)\s*$/.test(e.textContent))e.textContent=me.business_name.slice(0,2).toUpperCase()});
const main=document.querySelector('main'),sections=all('section',main),table=main.querySelector('table'),body=table.querySelector('tbody'),manage=location.pathname.includes('manage');
if(!manage){const top=sections[0];all('p',top).forEach((p,i)=>p.textContent=i?'':'Account status: '+me.status);all('img',top).forEach(i=>i.remove());
  leaves(top).forEach(e=>{if(/verified/i.test(e.textContent)&&me.verification_status!=='verified')(e.closest('span')||e).remove()})}
// sample-only panels have no real data behind them
all('aside',main).forEach(e=>e.remove());sections.forEach(s=>{if(/enquir|performance|activity/i.test(s.querySelector('h2,h3')?.textContent||''))s.remove()});
const th=table.querySelector('th')?.className||'';table.querySelector('thead').innerHTML=`<tr>${['Listing','Price','Status','Actions'].map(t=>`<th class="${th}">${t}</th>`).join('')}</tr>`;table.parentElement.style.overflowX='auto';
const state=p=>p.status==='approved'?'active':p.status,act=(id,a,t)=>`<button type="button" class="font-label text-label-sm text-electric-blue" data-id="${id}" data-act="${a}">${t}</button>`;
function stats(){const n=f=>list.filter(f).length;all('p,span,h3',main).forEach(l=>{const t=l.textContent.trim().toLowerCase(),v={'total listings':()=>list.length,'active listings':()=>n(p=>p.status==='approved'),'pending listings':()=>n(p=>p.status==='pending'),'pending approval':()=>n(p=>p.status==='pending'),'rejected listings':()=>n(p=>p.status==='rejected'),'out of stock':()=>n(p=>p.quantity===0||!p.available)}[t];
  const card=l.parentElement,num=leaves(card).find(e=>e!==l&&/^\s*[\d,.]+k?\s*$/i.test(e.textContent));if(!num)return;if(v)num.textContent=v();else if(/views|sales|enquir|rating/.test(t))card.remove()})}
function draw(){const rows=list.filter(p=>(filter==='all'||state(p)===filter)&&p.name.toLowerCase().includes(query));
  body.innerHTML=rows.map(p=>`<tr class="border-t border-light-outline-variant"><td class="p-3"><div class="flex items-center gap-3">${p.image_key?`<img class="w-11 h-11 rounded-lg object-cover" alt="" src="/api/images/${encodeURIComponent(p.image_key)}">`:''}<span>${esc(p.name)}</span></div></td><td class="p-3">₦${Number(p.price).toLocaleString('en-NG')}</td><td class="p-3 capitalize">${esc(state(p))}${p.reject_reason?': '+esc(p.reject_reason):''}${p.available?'':' · Unavailable'}</td><td class="p-3"><div class="flex gap-3">${act(p.id,'edit','Edit')}${act(p.id,'stock',p.available?'Mark unavailable':'Mark available')}${act(p.id,'del','Delete')}</div></td></tr>`).join('')||'<tr><td class="p-3" colspan="4">No listings here yet.</td></tr>';
  if(manage)sections.forEach(s=>{if(/no listings found/i.test(s.textContent)&&!s.contains(table))s.style.display='none'})}
async function load(){list=(await api('/api/vendor-products')).products;stats();draw()}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,word=b.textContent.trim().toLowerCase().split(/[\s(]/)[0];
  try{if(d.act){const p=list.find(x=>String(x.id)===d.id);if(d.act==='edit')location.href='/vendor/listing?id='+d.id;else if(d.act==='stock'){await api('/api/vendor-products','PUT',{id:p.id,action:'available',value:!p.available});await load()}else if(confirm('Delete this listing?')){await api('/api/vendor-products?id='+p.id,'DELETE');await load()}}
  else if(manage&&['all','active','pending','rejected','draft'].includes(word)){filter=word;draw()}}catch(x){alert(x.message)}});
main.addEventListener('input',e=>{if(e.target.matches('input')){query=e.target.value.toLowerCase();draw()}});
try{await load()}catch(e){alert(e.message)}
document.body.style.visibility='visible';
})();
