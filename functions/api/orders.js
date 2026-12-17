import{json,guard,str,num,rand,FEE_THRESHOLD}from'../_lib.js';
import{sendSellerNewOrderEmail,notifyAdmins}from'../_email.js';
// Public: customer submits cart -> server re-prices from DB, splits cart by seller (FUSTECHHub vs approved Vendors),
// saves separate orders so each seller sees only their own order, and returns direct WhatsApp + receipt links.
export const onRequestPost=async({request,env})=>{
  try{
    const b=await request.json(),name=str(b.name,2,80,'Name'),phone=str(b.phone,7,20,'Phone number'),address=str(b.address,3,200,'Street address');
    if(!/^[0-9+\s()-]{7,20}$/.test(phone))throw Error('Enter a valid phone number');
    if(!Array.isArray(b.items)||!b.items.length||b.items.length>50)throw Error('Your cart is empty');
    const zs=(await env.DB.prepare('SELECT id,name,fee FROM zones').all()).results;
    let zone=null;if(zs.length){zone=zs.find(z=>z.id===Number(b.zone_id));if(!zone)throw Error('Please choose your delivery area')}
    const zn=zone?zone.name:'To be confirmed',now=Date.now(),origin=new URL(request.url).origin,n=x=>'₦'+x.toLocaleString('en-NG');

    const wumiLines=[],vendorBuckets=new Map();
    for(const i of b.items){
      const rawId=String(i.id??''),q=num(i.qty,1,999,'Quantity');
      if(rawId.startsWith('vp-')){
        const vpId=num(Number(rawId.slice(3)),1,1e9,'Product');
      const vp=await env.DB.prepare(`SELECT vp.id,vp.vendor_id,vp.name,vp.price,vp.quantity,vp.available,vp.active,vp.status,
          v.full_name,v.business_name,v.email vemail,v.whatsapp,v.bank_name,v.account_number,v.account_name,v.status vstatus,v.founding,v.fee_due_at,v.fee_paid_at,
          (SELECT COUNT(*) FROM vendor_orders vo WHERE vo.vendor_id=v.id AND vo.status='done' AND vo.verification_status='verified' AND vo.verified_by IS NOT NULL) verified_cnt
          FROM vendor_products vp JOIN vendors v ON v.id=vp.vendor_id JOIN market_categories mc ON mc.id=vp.category_id WHERE mc.active=1 AND vp.id=?`).bind(vpId).first();
        const p=vp;
        if(!p||p.status!=='approved'||!p.active||!p.available||p.quantity===0||p.vstatus!=='approved'){
          throw Error((p?p.name:'An item')+' is no longer available');
        }
        if(p.founding&&!p.fee_paid_at&&Number(p.verified_cnt)>=FEE_THRESHOLD&&p.fee_due_at&&now>p.fee_due_at){
          throw Error(p.name+' is temporarily unavailable');
        }
        if(p.quantity>0&&q>p.quantity)throw Error('Only '+p.quantity+' of '+p.name+' left');
        if(!vendorBuckets.has(p.vendor_id))vendorBuckets.set(p.vendor_id,{vendor:p,lines:[],sub:0});
        const bk=vendorBuckets.get(p.vendor_id);
        bk.lines.push({id:'vp-'+p.id,name:p.name,price:p.price,qty:q});
        bk.sub+=p.price*q;
      }else{
        const p=await env.DB.prepare('SELECT id,name,price,quantity,status FROM products WHERE id=?').bind(num(Number(rawId),1,1e9)).first();
        if(!p||p.status!=='available'||p.quantity===0)throw Error((p?p.name:'An item')+' is no longer available');
        if(p.quantity>0&&q>p.quantity)throw Error('Only '+p.quantity+' of '+p.name+' left');
        wumiLines.push({id:p.id,name:p.name,price:p.price,qty:q});
      }
    }

    const created=[];
    if(wumiLines.length){
      const w=(await env.DB.prepare("SELECT value FROM settings WHERE key='whatsapp_number'").first())?.value;
      if(!w)throw Error('FUSTECHHub ordering is not available yet. Please contact us directly.');
      const sub=wumiLines.reduce((a,l)=>a+l.price*l.qty,0),token=rand(),fee=zone?zone.fee:null,total=sub+(fee||0);
      const r=await env.DB.prepare('INSERT INTO orders(customer_name,location,items,total,created_at,phone,address,zone,delivery_fee,subtotal,token) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
        .bind(name,address+', '+zn,JSON.stringify(wumiLines),total,now,phone,address,zn,fee,sub,token).run();
      const id=r.meta.last_row_id,no='FUSTECHHub-'+String(id).padStart(4,'0');
      const link=origin+'/receipt.html?id='+id+'&t='+token;
      const msg=`Hello FUSTECHHub! I would like to place this order.\nOrder No: ${no}\nName: ${name}\n\nITEMS\n`+wumiLines.map((l,idx)=>`${idx+1}. ${l.name} x${l.qty} = ${n(l.price*l.qty)}`).join('\n')
        +`\n\nSubtotal: ${n(sub)}\nDelivery fee: ${fee==null?'To be confirmed':n(fee)}\n${fee==null?'TOTAL (excluding delivery)':'TOTAL TO PAY'}: ${n(total)}\n\nVerified receipt: ${link}\n\nPlease send me your account details so I can pay.`;
      created.push({seller_type:'wumi',seller_name:'FUSTECHHub',id,token,no,total,receipt_url:link,url:`https://wa.me/${w}?text=${encodeURIComponent(msg)}`});
      await notifyAdmins(env,{
        subject:`New FUSTECHHub Order ${no} (${n(total)}) — ${name}`,
        badge:`New FUSTECHHub Order · ${no}`,
        lines:[`Customer: ${name} (${phone})`, `Delivery: ${address} (${zn})`, `Items: ${wumiLines.map(l=>`${l.name} x${l.qty}`).join(', ')}`, `Total: ${n(total)}`],
        ctaLabel:'View FUSTECHHub Orders',
        origin
      });
    }

    for(const[,bk]of vendorBuckets){
      const v=bk.vendor,sub=bk.sub,token=rand(),total=sub;
      const r=await env.DB.prepare('INSERT INTO vendor_orders(vendor_id,customer_name,phone,address,zone,items,subtotal,delivery_fee,total,status,token,created_at,verification_status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(v.vendor_id,name,phone,address,zn,JSON.stringify(bk.lines),sub,null,total,'new',token,now,'none').run();
      const id=r.meta.last_row_id,no='FUSTECHHub-V'+String(id).padStart(4,'0');
      const link=origin+'/receipt.html?vid='+id+'&t='+token;
      const msg=`Hello ${v.business_name}! I placed an order for your products on FUSTECHHub.\nOrder No: ${no}\nName: ${name}\nDelivery area: ${zn} (${address})\n\nITEMS\n`+bk.lines.map((l,idx)=>`${idx+1}. ${l.name} x${l.qty} = ${n(l.price*l.qty)}`).join('\n')
        +`\n\nItems subtotal: ${n(sub)}\nDelivery fee: To be confirmed with seller\n\nVerified FUSTECHHub receipt: ${link}\n\nPlease confirm availability and delivery fee so I can transfer payment.`;
      created.push({
        seller_type:'vendor',seller_name:v.business_name,id,token,no,total,receipt_url:link,
        bank:{bank_name:v.bank_name,account_number:v.account_number,account_name:v.account_name},
        url:`https://wa.me/${v.whatsapp}?text=${encodeURIComponent(msg)}`
      });
      await sendSellerNewOrderEmail(env,{
        vendor:{id:v.vendor_id,full_name:v.full_name,business_name:v.business_name,email:v.vemail},
        orderId:id,orderNo:no,customerName:name,phone,zone:zn,items:bk.lines,total,origin
      });
    }

    if(created.length===1)return json({...created[0],orders:created});
    return json({split:true,orders:created,url:created[0].url});
  }catch(e){return json({error:e.message},400)}
};
export const onRequestGet=guard(async({env})=>json((await env.DB.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 200').all()).results));
// FUSTECHHub-owned orders status: new (pending) -> paid -> done.
export const onRequestPut=guard(async({request,env})=>{
  const b=await request.json();if(!['new','paid','done'].includes(b.status))throw Error('Invalid status');
  const id=Number(b.id),o=await env.DB.prepare('SELECT status,items FROM orders WHERE id=?').bind(id).first();if(!o)throw Error('Order not found');
  const st=[env.DB.prepare('UPDATE orders SET status=? WHERE id=?').bind(b.status,id)],short=[];
  if((o.status||'new')==='new'&&b.status!=='new'){
    for(const i of JSON.parse(o.items)){
      const p=await env.DB.prepare('SELECT name,quantity FROM products WHERE id=?').bind(i.id).first();
      if(!p||p.quantity<0)continue;
      if(p.quantity===0||i.qty>p.quantity)short.push(p.name);
      if(p.quantity>0)st.push(env.DB.prepare('UPDATE products SET quantity=MAX(quantity-?,0) WHERE id=? AND quantity>0').bind(i.qty,i.id));
    }
  }
  await env.DB.batch(st);return json({ok:true,short});
});
export const onRequestDelete=guard(async({request,env})=>{const u=new URL(request.url);
  if(u.searchParams.get('done')==='1'){await env.DB.prepare("DELETE FROM orders WHERE status='done'").run();return json({ok:true})}
  await env.DB.prepare('DELETE FROM orders WHERE id=?').bind(Number(u.searchParams.get('id'))).run();return json({ok:true})});
