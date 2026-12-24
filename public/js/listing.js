// Connects the supplied Add/Edit Listing design to the marketplace.
(async()=>{
const all=(s,r=document)=>[...r.querySelectorAll(s)],kinds=['physical','digital','course'],forms=Object.fromEntries(kinds.map(k=>[k,document.getElementById('form-'+k)]));
const tabs=Object.fromEntries(kinds.map(k=>[k,all('button').find(b=>[...b.attributes].some(a=>a.name!=='type'&&a.value===k))]));
const on=tabs.physical?.className,off=tabs.digital?.className;
all('a').forEach(a=>a.href=/dashboard/i.test(a.textContent)?'/vendor/':'https://fustechhub.com.ng');
document.getElementById('submit-success')?.remove();
const fields=f=>all('input,select,textarea',f);
kinds.forEach(k=>{const f=forms[k];all('img',f).forEach(i=>i.remove());fields(f).forEach(e=>{if(e.tagName!=='SELECT'&&e.type!=='file')e.value=''});
  all('button',f).forEach(b=>{if(b.type!=='submit')b.remove()});
  const file=f.querySelector('input[type=file]');file.multiple=true;file.accept='image/jpeg,image/png,image/webp';file.removeAttribute('class');file.parentElement.classList.remove('hidden');
  const hint=document.createElement('p');hint.className='text-sm';hint.textContent='Choose up to 5 photos, 1 MB each. The first is the main photo.';file.after(hint)});
const show=k=>kinds.forEach(x=>{forms[x].hidden=x!==k;forms[x].style.display=x===k?'block':'none';const badge=document.getElementById('active-type-badge');if(badge&&x===k)badge.textContent={physical:'Physical Product',digital:'Digital Product',course:'Online Course'}[k];if(tabs[x])tabs[x].className=x===k?on:off});
kinds.forEach(k=>tabs[k]?.addEventListener('click',()=>show(k)));
async function api(url,method='GET',body){const file=body instanceof FormData;const r=await fetch(url,{method,headers:body&&!file?{'Content-Type':'application/json'}:{},body:file?body:body&&JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Something went wrong. Try again.');return d}
let me,item,cats;
try{me=await api('/api/vendor/me')}catch{location.href='/vendor/';return}
try{cats=await api('/api/market-categories');const id=new URLSearchParams(location.search).get('id');
  if(id)item=(await api('/api/vendor-products')).products.find(p=>String(p.id)===id)}catch(e){alert(e.message);return}
kinds.forEach(k=>{const sel=forms[k].querySelector('select');sel.replaceChildren(...cats.map(c=>new Option(c.name,c.id)));sel.value=item?.category_id||me.category_id});
if(me.vendor_type==='business'){tabs.digital?.remove();tabs.course?.remove()}
const heads={digital:['What the buyer receives','File format'],course:['Instructor','What students will learn','Course outline','Intended audience']};
const read=h=>(item?.details||'').split('\n\n## ').map(x=>x.replace(/^## /,'')).find(x=>x.startsWith(h+'\n'))?.slice(h.length+1)||'';
const start=item?.kind||'physical';show(start);
if(item){const e=fields(forms[start]),put=(i,v)=>{if(v)e[i].value=v};
  if(start==='physical'){put(0,item.name);put(3,item.price);put(4,item.description);put(5,[...e[5].options].find(o=>o.text.toLowerCase().includes(item.item_condition))?.value);put(6,item.quantity);put(8,item.pickup_location);put(9,item.details)}
  if(start==='digital'){put(0,item.name);put(3,item.price);put(4,item.description);put(5,read(heads.digital[0]));put(6,read(heads.digital[1]));put(7,item.access_link)}
  if(start==='course'){put(1,item.name);put(3,item.price);put(4,read('Instructor'));put(5,item.access_link);put(6,item.description);put(7,read(heads.course[1]));put(8,read(heads.course[2]));put(9,read(heads.course[3]))}
  kinds.filter(k=>k!==start).forEach(k=>tabs[k]?.remove())}
const join=(h,v)=>h.map((t,i)=>'## '+t+'\n'+v[i].trim()).join('\n\n');
kinds.forEach(kind=>forms[kind].addEventListener('submit',async ev=>{ev.preventDefault();ev.stopImmediatePropagation();
  const e=fields(forms[kind]),v=e.map(x=>x.value),btn=forms[kind].querySelector('[type=submit]');btn.disabled=true;
  try{const files=[...forms[kind].querySelector('input[type=file]').files];if(files.length>5)throw Error('Choose up to 5 photos');if(!files.length&&!item)throw Error('Add a photo');
    let data;
    if(kind==='physical'){const way=e[7].options[e[7].selectedIndex]?.text||'';data={name:v[0],category_id:v[2],price:v[3],description:v[4],item_condition:/used/i.test(e[5].options[e[5].selectedIndex].text)?'used':'new',quantity:v[6],delivery:/deliver/i.test(way)?1:0,pickup:/pickup/i.test(way)?1:0,pickup_location:v[8],details:v[9]}}
    if(kind==='digital')data={name:v[0],category_id:v[2],price:v[3],description:v[4],details:join(heads.digital,[v[5],e[6].options[e[6].selectedIndex].text]),access_link:v[7]};
    if(kind==='course')data={name:v[1],category_id:v[2],price:v[3],access_link:v[5],description:v[6],details:join(heads.course,[v[4],v[7],v[8],v[9]])};
    const keys=[];for(const file of files){const fd=new FormData();fd.append('file',file);keys.push((await api('/api/vendor-upload','POST',fd)).key)}
    await api('/api/vendor-products',item?'PUT':'POST',{...data,kind,id:item?.id,image_key:keys[0]||item.image_key,...(keys.length?{gallery:keys.slice(1)}:{})});
    alert('Sent for review.');location.href='/vendor/';
  }catch(x){alert(x.message);btn.disabled=false}}));
})();
