// Phone layout: tables become stacked cards, plus the five-item bottom navigation.
addEventListener('DOMContentLoaded',()=>{
const css=document.createElement('style');css.textContent=`#tabbar{display:none}
@media(max-width:767px){main table,main tbody,main tr,main td{display:block;width:100%;text-align:left}main thead{display:none}
main tr{border:1px solid #c4c6cf;border-radius:12px;margin:0 0 12px;background:#fff;overflow:hidden}main tr[hidden]{display:none}
main td{padding:8px 12px!important}main td button{min-height:40px;padding:0 6px}main{padding-bottom:90px!important}
#tabbar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:40;justify-content:space-around;background:#fff;border-top:1px solid #ddd;padding:16px 4px calc(16px + env(safe-area-inset-bottom));font-size:13px}}`;
document.head.append(css);
const shown=[...document.querySelectorAll('nav')].some(n=>getComputedStyle(n).position==='fixed'&&n.offsetHeight&&n.getBoundingClientRect().bottom>=innerHeight-2);
if(shown)return;
const nav=document.createElement('nav');nav.id='tabbar';
for(const[t,h]of[['Home','/'],['Shop','/app.html#/shop'],['Wishlist','/app.html#/wishlist'],['Stores','/app.html#/stores'],['FUSTECHHub','https://fustechhub.com.ng']]){const a=document.createElement('a');a.textContent=t;a.href=h;nav.append(a)}
document.body.append(nav)});
