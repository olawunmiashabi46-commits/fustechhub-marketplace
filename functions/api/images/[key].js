export async function onRequestGet({env,params}){
  if(!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(params.key))return new Response('Not found',{status:404});
  const o=await env.DB.prepare('SELECT type,data FROM images WHERE key=?').bind(params.key).first();
  if(!o)return new Response('Not found',{status:404});
  const bin=atob(o.data),b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);
  return new Response(b,{headers:{'content-type':o.type,'cache-control':'public,max-age=31536000,immutable'}});
}
