// Server-enforced idle sessions. Only trusted interaction triggers renewal.
// No background heartbeat renewal; GET polling never extends authentication.
(()=>{
 const role=location.pathname.startsWith('/admin')?'admin':'seller';
 const root=role==='admin'?'/admin/':'/vendor/';
 const endpoint='/api/session?role='+role;
 const nativeFetch=window.fetch.bind(window);
 let active=false,checking=false,lastTouch=0,deadline=0,redirecting=false,expiryTimer;
 function message(){if(new URLSearchParams(location.search).get('reason')!=='inactivity')return;
   if(document.getElementById('idleMessage'))return;
   const el=document.createElement('div');el.id='idleMessage';el.setAttribute('role','status');el.className='note';el.style.cssText='margin:16px 0;padding:14px;border:1px solid #ccd8ef;border-radius:10px;background:#f1f5fc;color:#0f3378';el.textContent='You were logged out due to inactivity. Please log in again to continue.';
   const view=document.getElementById('view');if(view)view.before(el);
 }
 function exit(){if(redirecting)return;redirecting=true;active=false;
   const view=document.getElementById('view');if(view)view.replaceChildren();
   location.replace(root+'?reason=inactivity');
 }
 async function sync(touch=false){
   if(checking||redirecting)return;checking=true;
   try{const r=await nativeFetch(endpoint,{method:touch?'POST':'GET',credentials:'same-origin',cache:'no-store'});
     if(r.status===401){if(active)exit();return}
     if(!r.ok)return;const d=await r.json();active=true;deadline=Date.now()+d.remaining_ms;
     clearTimeout(expiryTimer);expiryTimer=setTimeout(()=>sync(false),Math.max(100,d.remaining_ms+50));
   }catch{if(active&&Date.now()>=deadline)exit()}
   finally{checking=false}
 }
 function interaction(e){if(!e.isTrusted||!active||document.visibilityState!=='visible')return;
   if(Date.now()>=deadline){sync(false);return}
   if(Date.now()-lastTouch<30000)return;lastTouch=Date.now();sync(true);
 }
 for(const type of ['pointerdown','keydown','scroll','touchstart'])addEventListener(type,interaction,{passive:true,capture:true});
 window.fetch=async(input,init)=>{
   const r=await nativeFetch(input,init);
   const url=new URL(typeof input==='string'?input:input.url,location.href);
   if(url.origin===location.origin){
     const prefix=role==='admin'?'/api/auth/':'/api/vendor/';
     if(r.ok&&[prefix+'login',prefix+'reset-password',prefix+'accept-terms'].includes(url.pathname)){
       active=true;lastTouch=Date.now();sync(false);document.getElementById('idleMessage')?.remove();
     }else if(r.status===401&&active&&url.pathname.startsWith('/api/')&&url.pathname!=='/api/support'&&url.pathname!==prefix+'login')exit();
   }
   return r;
 };
 setInterval(()=>{if(active)sync(false)},15000);
 addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&active)sync(false)});
 addEventListener('pageshow',e=>{if(e.persisted){const view=document.getElementById('view');if(active&&Date.now()>=deadline&&view)view.replaceChildren();sync(false)}});
 message();sync(false);
})();
