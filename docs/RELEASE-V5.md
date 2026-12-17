# Release 5 — consolidated corrections

This release modifies the existing vanilla/Cloudflare Pages project, preserving backend, admin, seller and commerce workflows. WUMI and the main FUSTECHHub platform remain separate.

## Verified changes
- All HTML, JS and manifest branding references use the actual alpha PNG `assets/fustechhub-logo.png`, including splash, support, admin, seller and login screens. Compatibility SVG assets also embed the same corrected PNG. Removed residual neutral-black JPEG fringe without changing retained RGB values or the white symbol. No CSS square is used behind the logo.
- Home uses the existing transparent person photo, never the logo. Both bags and the whole available cutout fit inside the hero at all six tested widths. Text and image bounds do not intersect. The source photo ends at the thighs: full legs/feet do not exist in this source and have NOT been invented. A full-length original would be needed to meet a literal full-body requirement.
- Explore has a distinct branded gradient banner, product/store search, category filters, Featured Products when present, Recently Added Products, data-backed Popular Products when view counts exist, and approved student-owned stores with published listings. Store directory entries are derived from published products, not a directory of all approved sellers (including empty stores). No fake popularity is shown.
- Bottom navigation retains Home/Explore/Cart/Track/More. Extra page-bottom space allows final content to scroll above the fixed bar; Campusly launcher no longer covers the navigation.
- Fixed low-contrast category/location text on populated home/shop cards. Explore search uses dark text on white with readable placeholders.
- Marketplace-only scope from the owner's earlier explicit decision remains in effect. Find/student directory and Accommodation are not implemented, are not available sections and have no placeholder links. Account/notifications/Campusly are connected. No public Admin navigation link; admin URLs require server authentication.

## Verification
- `npm test`: all 17 migrations and API/security tests passed.
- `node tests/release5.mjs`: 60 route/viewport combinations; bounds and no document overflow; Explore sections/search/category/store links; loaded images; no uncaught JS errors.
- `node tests/final-navigation.mjs`: account registration/edit, saved products, notifications/read state, Campusly, product/store/cart, filters, menus and Back; 48 route/viewport checks passed.
- `DEMO_ADMIN_PASSWORD=... node tests/final-admin.mjs`: 48 admin section/width combinations, actual login/category creation, notifications, drawer, Back, preserved commerce and logout passed.
- `node tests/contrast-release5.mjs`: 8 route scans with axe color-contrast rule, zero reported violations. This is not a full accessibility certification.
- Additional browser assertions checked the splash uses the PNG, Campusly clears the bottom nav, and the final footer can scroll fully above it.
- `npm run build`: Cloudflare Functions bundle compiles; static frontend requires no transpilation. Syntax checks passed.

Widths tested: 320, 390, 430, 768, 1024, 1440 pixels (admin: 320,390,768,1440). Automated Chromium tests are NOT physical Android/iPhone/Safari tests. Production D1, external Groq/mail, real orders and WhatsApp sending were not tested or deployed. Existing email verification/reset and pagination limits in RELEASE-V4 remain.

## Deployment and demo
Use README.md for deployment and RELEASE-V4.md for isolated demo setup. Latest migration is still 0017; no new migration for release 5. The ZIP includes frontend, Functions, migrations, assets, configs, package lock, env examples, tests and documentation. It excludes local secrets, node_modules, generated bundles and review screenshots. Production starts empty. Demo seeding only runs in the explicit in-memory preview; no demo password is embedded in the ZIP.
