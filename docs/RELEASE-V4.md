# Complete marketplace source — v4

## Scope
This is the standalone FUSTECHHub Marketplace, not the main university platform. No student directory, accommodation, HOD or agent features have been added. WUMI is untouched. No public Admin navigation link is added; server-side admin authorization remains required.

## Changes
- Original shopping photograph converted to `public/assets/campus-shopping-person.png`: RGBA with genuinely transparent exterior, same face, hands and bags. No regenerated identity. Existing gradient retained. Mobile uses two columns with constrained, wrapping buttons and no intentional image/text overlap.
- Marketplace account/profile editing, current-password-verified password changes and signout.
- Private notifications assembled from published updates and the signed-in buyer's report decisions. Per-buyer read states in migration 0017.
- Shared mobile/desktop marketplace navigation, account/notification links, functional Campusly entry page, same-document tab changes and browser Back support.
- Existing seller, orders/WhatsApp, admin commerce and support flows retained.

## Database upgrade
Apply all pending migrations, including `0017_buyer_notification_reads.sql`, to the NEW FUSTECHHub database. Do not use WUMI's database. Deploy the matching frontend and Functions together.

## Interactive previews (disposable test data)
The test preview is deliberately separate from Wrangler/production. `tests/dev-server.mjs` uses in-memory SQLite and all migrations; `tests/demo-fixtures.mjs` runs ONLY when `PREVIEW_DEMO=1`. There are no production default credentials or fixture migrations.

After `npm ci`, choose your own disposable password and run in separate terminals:

```sh
PREVIEW_DEMO=1 DEMO_ADMIN_PASSWORD='choose-your-own-temporary-password' PORT=8094 BIND=127.0.0.1 node tests/dev-server.mjs
PREVIEW_VIEW=student PORT=8092 node tests/preview-proxy.mjs
PREVIEW_VIEW=admin PORT=8093 node tests/preview-proxy.mjs
```

Open port 8092 for the student site and port 8093 for admin. Admin email is `demo-admin@example.test`; use the password you supplied. Student accounts can be registered with a made-up `example.test` email. No email is sent by the unconfigured preview. All preview data disappears when the backend stops. Test products are visibly labelled DEMO. Orders, admin setup/reset/password changes, backups and external support WhatsApp handoffs are blocked by the test server. Production code is not bypassed or replaced. The demo database contains only fictional records; dashboard counts reflect those records. Never expose this test server against a real database. Do not use real personal data, secrets or payment details in previews.

## Validation performed
- `npm test`: all 17 fresh migrations; real SQLite API/auth/moderation/ownership/CSRF checks, profile changes, wrong-password rejection and private report notification/read state.
- `node tests/final-navigation.mjs`: actual browser catalogue search/combined filters/reset, product/store/cart navigation, account registration/editing, saved list, notifications/read state, Campusly name flow, mobile menu, browser Back; 48 route/width combinations at 320/390/430/768/1024/1440; no document overflow, broken loaded images, JS errors or local 404s in that run.
- `DEMO_ADMIN_PASSWORD=... node tests/final-admin.mjs`: real login, 48 admin section/width combinations, category creation, mobile drawer, Back, notification section, commerce tools and logout.
- JavaScript syntax checks and Cloudflare Pages Functions compilation passed.
- Screenshots inspected internally for layout only; delivered previews are interactive, not screenshots.

Reports in `tests/final-*-results.json` describe the latest successful browser runs. Test scripts assume the local preview ports above and require Playwright Chromium (`npx playwright install chromium`).

## Honest integration limits
Not deployed to your Cloudflare account. Production D1, domain, mail provider and Groq credentials are not configured or tested here. Campusly local knowledge responses work without Groq; external AI needs your key/configuration. No WhatsApp message or real order/payment was sent. No physical-device, iOS Safari, penetration or load test was performed. Buyer email verification and self-service email password reset are not implemented. Large management lists do not yet have server-side pagination. Review inherited commission/policy wording before launch. Automated checks do not prove every possible user journey or device.
