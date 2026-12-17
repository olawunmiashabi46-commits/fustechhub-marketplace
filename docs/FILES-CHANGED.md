# Files and integration changes

## New
- `functions/_market.js`: buyer identity/ownership guard, product visibility and audit helper.
- `functions/api/market-admin.js`: guarded real-data dashboard, moderation, verification, reports, categories, features, analytics, notifications, updates and pickups.
- `functions/api/buyer.js`: buyer registration/login/logout, private persistent saved/viewed lists.
- `functions/api/marketplace.js`: public published pickup/update data and authenticated reports.
- `functions/api/product-popularity.js`: aggregate signed-in viewing counts; no identity disclosure.
- `migrations/0016_fustech_marketplace.sql`: schema extensions, indexes, event triggers and marketplace help entries.
- `public/marketplace.html`, `public/js/student-market.js`: dedicated student explorer and private lists.
- `public/admin/index.html`, `public/css/market-admin.css`, `public/js/market-admin.js`: new dashboard, responsive navigation, working admin forms/actions.
- `public/css/fustech.css`, `public/js/market-shortcuts.js`, `public/js/campus-navigation.js`: branding, saved buttons, product-history integration and mobile navigation.
- Uploaded official logo at `public/assets/fustechhub-logo.png`.
- Setup config/template, documentation and test scripts.

## Preserved and extended
- Existing admin retained at `public/admin/commerce.html` so platform-product, order, email, delivery, settings and support tools remain available.
- Existing storefront, vendor portal, receipt/policy/help pages, support widget and emails rebranded. Original logo symbol is not redrawn; compatibility aliases embed the supplied file.
- `functions/api/products.js`: seller features, priorities, verification display and active-category filtering.
- `functions/_lib.js`, `functions/api/vendor/[action].js`: separate auth namespaces, active-category checks, verification requests and owned seller messages.
- `functions/api/orders.js`: retains server-side repricing and WhatsApp order creation; inactive marketplace categories blocked at checkout.
- `public/js/vendor.js`: seller decision notifications and verification request action.
- `functions/_support_ai.js`: explicit marketplace-only scope response for main-platform subjects.
- Manifest, policy/help links, UI branding and local storage/session namespaces updated.

No original WUMI files or live database were modified. No APK/signing files copied. No real provider keys included. All cloud resources must be newly configured by the owner.
