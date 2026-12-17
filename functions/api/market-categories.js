import{json}from'../_lib.js';
export const onRequestGet=async({env})=>json((await env.DB.prepare('SELECT id,name,slug,reserved FROM market_categories WHERE active=1 ORDER BY id').all()).results);
