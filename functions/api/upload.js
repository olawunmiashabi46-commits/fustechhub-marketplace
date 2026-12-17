import{json,guard}from'../_lib.js';
const T={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
// Photos are stored in the D1 database (free, no card needed). The admin page shrinks photos before upload.
export const onRequestPost=guard(async({request,env})=>{
  const f=(await request.formData()).get('file');
  if(!f||!T[f.type])throw Error('Only JPG, PNG or WebP photos are allowed');
  if(f.size>1024*1024)throw Error('Photo is too large (max 1 MB after shrinking). Try a different photo.');
  const buf=new Uint8Array(await f.arrayBuffer()),h=[...buf.slice(0,4)].map(x=>x.toString(16).padStart(2,'0')).join('');
  if(!(h.startsWith('ffd8ff')||h==='89504e47'||h==='52494646'))throw Error('File is not a valid image');
  let s='';for(let i=0;i<buf.length;i+=8192)s+=String.fromCharCode(...buf.subarray(i,i+8192));
  const key=crypto.randomUUID()+'.'+T[f.type];
  await env.DB.prepare('INSERT INTO images(key,type,data,created_at) VALUES(?,?,?,?)').bind(key,f.type,btoa(s),Date.now()).run();
  return json({key},201);
});
