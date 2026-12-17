const $=s=>document.querySelector(s),q=new URLSearchParams(location.search);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const naira=n=>'₦'+Number(n).toLocaleString('en-NG');
const ST={new:'Awaiting confirmation',accepted:'Accepted · Awaiting payment',paid:'Paid',delivered:'Delivered',done:'Completed',rejected:'Declined'};
const toast=(m,bad)=>{const t=$('#toast');t.textContent=m;t.className='toast show'+(bad?' bad':'');setTimeout(()=>t.className='toast',2800)};
async function makeImage(r){
  const W=800,P=50,c=document.createElement('canvas');c.width=W;c.height=1500+r.items.length*50;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,W,c.height);
  const lg=await new Promise(f=>{const i=new Image();i.onload=()=>f(i);i.onerror=()=>f(null);i.src='/assets/fustechhub-logo.png'});
  let y=P;if(lg){const h=76,w=lg.width*h/lg.height;x.drawImage(lg,(W-w)/2,y,w,h);y+=h+24}
  x.fillStyle='#142F70';x.textAlign='center';x.font='bold 36px Georgia,serif';y+=36;x.fillText('ORDER RECEIPT',W/2,y);
  x.font='22px Arial,sans-serif';y+=36;x.fillText(r.no+'  ·  '+r.date,W/2,y);
  if(r.seller_type==='vendor'&&r.seller_name){x.font='20px Arial,sans-serif';y+=30;x.fillText('Sold by '+r.seller_name+' on FUSTECHHub',W/2,y)}
  x.font='bold 22px Arial,sans-serif';y+=34;x.fillText((ST[r.status]||'Pending').toUpperCase(),W/2,y);
  const fit=(t,m)=>{t=String(t||'');while(x.measureText(t).width>m&&t.length>3)t=t.slice(0,-2);return t};
  const row=(l,v,b,sz)=>{x.font=(b?'bold ':'')+(sz||22)+'px Arial,sans-serif';x.textAlign='left';const lw=x.measureText(l).width;x.fillText(l,P,y);x.textAlign='right';x.fillText(fit(v,W-2*P-lw-20),W-P,y)};
  const rule=()=>{x.beginPath();x.moveTo(P,y);x.lineTo(W-P,y);x.strokeStyle='#DCE6F5';x.lineWidth=2;x.stroke()};
  y+=30;rule();y+=38;
  [['Name',r.name],['Phone',r.phone],['Address',r.address],['Area',r.zone]].forEach(([l,v])=>{row(l,v);y+=38});
  rule();y+=38;
  r.items.forEach((i,n)=>{x.font='22px Arial,sans-serif';x.textAlign='left';const amt=naira(i.price*i.qty),aw=x.measureText(amt).width;x.fillText(fit((n+1)+'. '+i.name+'  x'+i.qty,W-2*P-aw-20),P,y);x.textAlign='right';x.fillText(amt,W-P,y);y+=40});
  y-=10;rule();y+=38;row('Subtotal',naira(r.subtotal));y+=38;row('Delivery fee',r.fee==null?'To be confirmed':naira(r.fee));y+=50;
  row(r.fee==null?'TOTAL (excl. delivery)':'TOTAL TO PAY',naira(r.total),true,28);y+=50;
  x.textAlign='center';x.font='18px Arial,sans-serif';x.fillStyle='#5a6b99';x.fillText('Please send payment to complete your order.',W/2,y);y+=28;x.fillText('Verify this receipt: '+location.host+'/receipt',W/2,y);
  const o=document.createElement('canvas');o.width=W;o.height=y+P;const ox=o.getContext('2d');ox.drawImage(c,0,0);ox.strokeStyle='#142F70';ox.lineWidth=3;ox.strokeRect(12,12,W-24,o.height-24);
  return new Promise(f=>o.toBlob(f,'image/png'));
}
const intl=p=>{const d=String(p||'').replace(/\D/g,'');return d.startsWith('0')?'234'+d.slice(1):d};
(async()=>{try{
  const owner=q.get('o')==='1';
  const param=q.get('vid')?'vid='+encodeURIComponent(q.get('vid')):'id='+encodeURIComponent(q.get('id'));
  const r=await fetch('/api/receipt?'+param+'&t='+encodeURIComponent(q.get('t'))).then(x=>x.ok?x.json():Promise.reject(Error('Receipt not found')));
  const isV=r.seller_type==='vendor';
  $('#r').innerHTML=`<div class="rc"><img class="rc-logo" src="/assets/fustechhub-logo.png" alt="FUSTECHHub" width="1224" height="280"><h1>Order Receipt</h1><p class="no">${esc(r.no)} · ${esc(r.date)}${isV?`<br><span style="font-weight:600;color:var(--royal)">Seller: ${esc(r.seller_name)}</span>`:''}</p><span class="st">${esc(ST[r.status]||'Pending')}</span>
  <div class="kv"><span>Name</span><span>${esc(r.name)}</span></div><div class="kv"><span>Phone</span><span>${esc(r.phone)}</span></div><div class="kv"><span>Address</span><span>${esc(r.address)}</span></div><div class="kv"><span>Area</span><span>${esc(r.zone)}</span></div><p></p>
  ${r.items.map(i=>`<div class="it"><span>${esc(i.name)} × ${i.qty}</span><span>${naira(i.price*i.qty)}</span></div>`).join('')}
  <div class="kv"><span>Subtotal</span><span>${naira(r.subtotal)}</span></div><div class="kv"><span>Delivery fee</span><span>${r.fee==null?'To be confirmed':naira(r.fee)}</span></div>
  <div class="kv tot"><span>${r.fee==null?'Total (excl. delivery)':'Total to pay'}</span><span>${naira(r.total)}</span></div>
  ${isV&&r.bank?`<div style="margin-top:14px;padding:12px 14px;background:#F4F7FC;border:1px solid var(--mist);border-radius:10px;font-size:.88rem"><b>Direct Seller Payment Details</b><br>${esc(r.bank.bank_name)} · <b>${esc(r.bank.account_number)}</b><br>${esc(r.bank.account_name)}</div>`:''}</div>
  ${owner?`<div class="acts"><button class="btn" id="sv" disabled>Preparing image…</button><button class="ghost" id="sh" hidden>Share receipt image</button><a class="ghost" target="_blank" rel="noopener" href="https://wa.me/${esc(intl(r.phone))}">Open customer’s WhatsApp chat</a></div><p class="c muted" style="font-size:.85rem">Seller / Owner view: save this image and send it to the customer after confirming payment.</p>`
  :`<p class="c muted" style="font-size:.85rem">${isV?`Customers pay ${esc(r.seller_name)} directly using ONLY the bank account shown above. Never share a PIN, card number, or password.`:'This receipt is issued by FUSTECHHub. Please pay the total above to the account details we send you on WhatsApp.'}</p>`}`;
  if(!owner)return;
  const blob=await makeImage(r);if(!blob)return;
  $('#sv').disabled=false;$('#sv').textContent='Save receipt as image';
  $('#sv').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=r.no+'.png';a.click()};
  const file=new File([blob],r.no+'.png',{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){$('#sh').hidden=false;$('#sh').onclick=()=>navigator.share({files:[file],text:'FUSTECHHub receipt '+r.no}).catch(()=>{})}
}catch(e){$('#r').innerHTML='<p class="c">'+esc(e.message)+'</p><p class="c"><a class="btn" href="/">Back to shop</a></p>'}})();
