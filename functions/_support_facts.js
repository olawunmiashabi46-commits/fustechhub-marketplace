// Structured excerpts from existing public website UI, not model-generated answers.
// Source: public/js/app.js (About, Cart, Track), public/js/vendor.js (login/register).
// Product/contact/policy facts are loaded live separately; do not duplicate prices here.
export const WEBSITE_FACTS=[
 {id:'about',title:'About FUSTECHHub',source_url:'/#/about',answer:'FUSTECHHub brings together FUSTECHHub’s own products and approved independent sellers in one marketplace.'},
 {id:'ordering',title:'Website checkout',source_url:'/#/cart',answer:'Browse Shop All, add products to your cart, and complete the checkout form. Your recorded order provides a receipt and a WhatsApp link to continue with the relevant seller.'},
 {id:'reset',title:'Seller password reset',source_url:'/vendor/',answer:'Open the Seller Portal and select “Forgot password?” on the login form. Enter your registered email to request a reset link. Never share your password here.'},
 {id:'registration',title:'Seller application',source_url:'/vendor/',answer:'Apply through the Seller Portal: /vendor/.'},
 {id:'tracking',title:'Track Order',source_url:'/#/track',answer:'Use Track Order at /#/track with your Order ID and order phone number.'},
 {id:'discovery',title:'Product discovery',source_url:'/#/shop',answer:'Browse Shop All, search for products and sellers, sort products, or explore categories. Approved sellers have individual shop pages.'},
 {id:'account-security',title:'Account inactivity',source_url:'/vendor/',answer:'Seller and admin sessions expire after 15 minutes of inactivity. You must log in again after the session expires.'}
];
