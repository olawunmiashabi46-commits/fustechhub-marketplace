// Cloudflare Pages pretty-path asset reads. No credentials, user URLs or external crawling.
const PATHS=['/vendor-terms.html','/buyer-terms.html','/support-help.html'];
export async function readSupportAsset(c,path){
 if(!PATHS.includes(path))throw Error('unsupported_source');
 const origin=new URL(c.request.url).origin;
 const assets=c.env.ASSETS&&typeof c.env.ASSETS.fetch==='function';
 let url=new URL(assets?path.replace(/\.html$/,''):path,origin);
 const permitted=new Set([path,path.replace(/\.html$/,''),path.replace(/\.html$/,'/')]);
 for(let hop=0;hop<3;hop++){
  const request=new Request(url,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(4000),headers:{accept:'text/html'}});
  const response=assets?await c.env.ASSETS.fetch(request):await fetch(request);
  if([301,302,303,307,308].includes(response.status)){
   const location=response.headers.get('location');if(!location)throw Error('source_redirect');
   const next=new URL(location,url);if(next.origin!==origin||next.search||!permitted.has(next.pathname))throw Error('source_redirect_blocked');
   url=next;continue;
  }
  return response;
 }
 throw Error('source_redirect_loop');
}
