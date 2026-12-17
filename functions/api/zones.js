import{json,guard,str}from'../_lib.js';
const fee=v=>{if(v===''||v==null)return null;const n=Number(v);if(!Number.isInteger(n)||n<0||n>10000000)throw Error('Fee must be a whole number of naira');return n};
export const onRequestGet=async({env})=>json((await env.DB.prepare('SELECT id,name,fee FROM zones ORDER BY name').all()).results);
export const onRequestPost=guard(async({request,env})=>{const b=await request.json();await env.DB.prepare('INSERT INTO zones(name,fee) VALUES(?,?)').bind(str(b.name,2,60,'Area name'),fee(b.fee)).run();return json({ok:true},201)});
export const onRequestPut=guard(async({request,env})=>{const b=await request.json();await env.DB.prepare('UPDATE zones SET name=?,fee=? WHERE id=?').bind(str(b.name,2,60,'Area name'),fee(b.fee),Number(b.id)).run();return json({ok:true})});
export const onRequestDelete=guard(async({request,env})=>{await env.DB.prepare('DELETE FROM zones WHERE id=?').bind(Number(new URL(request.url).searchParams.get('id'))).run();return json({ok:true})});
