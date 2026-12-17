// Fresh document loads only; no storage, cookies or SPA navigation hooks.
(()=>{const s=document.getElementById('splash');if(!s)return;
 const hide=()=>{s.classList.add('hide');setTimeout(()=>s.remove(),600)};
 s.addEventListener('click',hide,{once:true});setTimeout(hide,1000);
 // Restore safely from browser back/forward cache without replaying or sticking.
 addEventListener('pageshow',e=>{if(e.persisted)s.remove()});
})();
