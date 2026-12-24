// Any picture that fails to load gets a named placeholder instead of a broken icon.
addEventListener('error',e=>{const i=e.target;if(i.tagName!=='IMG'||i.dataset.fallback)return;i.dataset.fallback=1;
const name=(i.alt||'FUSTECHHub').slice(0,28).replace(/[<>&"]/g,' ');
i.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#E7F2FF"/><path d="M140 160h120l12 110H128zM170 160v-15a30 30 0 0 1 60 0v15" fill="none" stroke="#295BFF" stroke-width="10"/><text x="200" y="320" font-family="sans-serif" font-size="20" text-anchor="middle" fill="#0E1726">${name}</text></svg>`)},true);
