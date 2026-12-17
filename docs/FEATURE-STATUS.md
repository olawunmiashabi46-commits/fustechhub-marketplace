# Feature status and release limits

This is an installable/deployable SOURCE PROJECT release candidate, not a certification of production readiness. There is no production deployment or customer data in this package.

## Implemented
- Separate FUSTECHHub-branded storefront and dark marketplace explorer; official uploaded logo symbol retained; no student/accommodation/agent/HOD modules.
- Preserved WhatsApp checkout, seller stores, seller product editing/uploads, cart, tracking, receipts, backend sessions, moderation and commerce administration from WUMI.
- Dark responsive admin sidebar/drawer, two-column mobile statistics, persistent desktop sidebar, real SQLite/D1 statistics, recent activity time filters and per-admin Clear with permanent audit retention.
- Seller-product moderation with search/category/seller/status filters, optional rejection reason, soft removal, editing, featured priority, owner-scoped seller decision messages.
- Seller approval, verification/rejection, suspension/reactivation and soft removal. Suspended seller product writes rejected server-side; suspended stores excluded from public listings.
- Marketplace category add/edit/activation/deletion safeguards and image upload. Deletion blocked while referenced by products or sellers.
- Product/seller reporting by signed-in buyers, administrator decisions and permanent moderation records.
- Administrator-managed confirmed pickup locations; no invented campus locations seeded.
- Analytics based on stored submissions, registrations, category counts, decisions, seller listing counts, reports and signed-in product viewing records. New seller/submission/report series use date range. Category and most-active-seller charts explicitly show current totals.
- Buyer sign-up/sign-in/sign-out, account-owned saved products and recent product history, database uniqueness, combined name/category/seller search, price/category/seller/availability filtering, newest/price/popularity sorting.
- Admin notifications, per-admin read state, navigation to record sections; seller verification requests and seller decision notifications.
- Campusly AI renamed and scoped to marketplace help; preserved grounded support engine, optional Groq, FAQs, consent-based WhatsApp handoff. Approved help entries added for new marketplace features.

## Integration choices (not concealed missing modules)
- Admin Settings, primary/platform-owned products, base storefront categories, orders, delivery, email diagnostics and detailed Campusly AI knowledge/conversations use the preserved `/admin/commerce.html` tools, linked from the new dashboard. The new Product Management table primarily manages SELLER listings; platform products are managed in Commerce Tools. Overview counts both product types.
- The new student explorer is `/marketplace.html`. Original storefront/product/cart routes remain available so checkout and tracking are not rebuilt unnecessarily. Saved buttons also appear on original storefront product cards.
- 'Most popular' means number of signed-in buyers with a recent viewing record, not total clicks or anonymous traffic. It is not an invented sales ranking.
- Recent activity Clear hides the viewer's feed entries, not the audit table. Important evidence cannot be deleted through that control.
- Seller remove is a retained-record status, not destructive deletion. Existing order data remains.
- Notification clicks open the relevant record LIST; they do not yet focus/highlight a single record. Admin can search the list.
- Table result limits are 1,000 seller products / 500 reports / 300 notifications. Large-scale server pagination has not been implemented.

## Tests actually run
- All 16 SQL migrations applied in order to a fresh in-memory SQLite database with foreign keys enabled.
- API integration tests for admin setup/login, database statistics, buyer ownership, duplicate saved/viewed prevention, moderation approval/rejection/soft removal, test order creation and WhatsApp-link generation (no message sent), seller notices, reports, featured placement, safe category deletion, pickup creation, verification, suspension, activity audit retention, notification read-all, cross-origin rejection and buyer logout.
- Browser tests for admin setup/login, mobile drawer, statistic rendering, pickup create/delete, admin navigation, desktop/mobile explorer, buyer registration and private-list navigation; no JavaScript page exceptions observed.
- Additional responsive checks passed across 40 admin/explorer route-width combinations at 320, 390, 768 and 1440 pixels.
- All JavaScript files syntax checked. Cloudflare Pages Functions compiled successfully with Wrangler.
- Test accounts/records are ONLY in tests or the temporary local preview database. They are not migration seeds or production credentials.

## Still requires owner configuration / deployment acceptance
- New Cloudflare Pages project and NEW D1 binding; do not bind to WUMI's database.
- Owner-admin setup, actual WhatsApp/contact/bank information and confirmed pickup locations.
- Review inherited founding-seller offer and fees BEFORE launch: first 20 founding places, ₦5,000 after 6 admin-verified successful orders. These existing WUMI rules were preserved, not newly authorised campus fees. Change policy AND backend together if you want different terms. No real fee collection has been enabled here.
- Configure a verified email sender and email-provider secret for real reset/notification emails. Configure Groq secret if AI inference is wanted. No provider credential is bundled.
- Live WhatsApp sends, emails, Groq requests, actual cloud deployment, payment settlement, iPhone/Safari, real Android devices and a full authenticated seller upload-to-order acceptance test were NOT performed here.
- New buyer accounts currently lack email verification and self-service password-reset UI. They use password authentication and server-owned sessions; this is a release limitation to address before a large public launch.
- No claim of official university endorsement, verified campus pickup locations or completed security audit.
- No Android APK is included or changed. WUMI's Play Protect installation issue remains deferred and unresolved.
