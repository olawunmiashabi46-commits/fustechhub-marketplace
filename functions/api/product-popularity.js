import{json}from'../_lib.js';
export const onRequestGet=async({env})=>json((await env.DB.prepare('SELECT product_key,COUNT(*) count FROM viewed_products WHERE viewed_at>? GROUP BY product_key ORDER BY count DESC LIMIT 100').bind(Date.now()-30*86400000).all()).results);
