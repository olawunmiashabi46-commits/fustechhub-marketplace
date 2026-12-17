# FUSTECHHub Marketplace

A separate student marketplace built from the existing WUMI codebase, with WhatsApp ordering, FUSTECHHub branding and Campusly AI marketplace assistance. **Do not upload this project over WUMI or connect it to WUMI's database.**

**Latest hero correction:** see [full-body image and validation](docs/RELEASE-V6.md).

**Previous release:** see [release 5 corrections and verification](docs/RELEASE-V5.md), plus [safe interactive preview setup](docs/RELEASE-V4.md). Apply migration 0017 when upgrading. Production starts empty; optional preview fixtures are never production migrations.

## Start here — for the owner

This ZIP is a **whole project**, not a website patch. Create a **new repository and a new Cloudflare Pages project**. Upload the project files to that new repository. Keep WUMI and the main FUSTECHHub platform separate.

- Website: `/`
- Extended student marketplace: `/marketplace.html`
- Seller portal: `/vendor/`
- Admin dashboard: `/admin/`
- Preserved orders, platform-product tools, delivery, email, settings and detailed support management: `/admin/commerce.html`

The new database starts with **no products, sellers, accounts, orders or pickup locations**. Dashboard zeroes come from the database. Add your own real listings; no demonstration catalogue is seeded.

## Technology

Vanilla HTML/CSS/JavaScript, Cloudflare Pages Functions and D1 (SQLite). Images are held in the existing D1 image table; no R2 bucket is required by this version. Existing commerce/authentication code was extended, not replaced with another framework. `migrations/0016_fustech_marketplace.sql` adds marketplace data structures; `0017_buyer_notification_reads.sql` adds private buyer notification read state. See `docs/FEATURE-STATUS.md` for scope, design choices and honest test limits.

## Set up your NEW database

Use Node 22 or a compatible current Node version and install dependencies:

```sh
npm ci
npx wrangler login
npx wrangler d1 create fustechhub-marketplace-db
```

Wrangler prints a database binding. Add it to `wrangler.toml`, using the **actual ID from your newly created database**:

```toml
[[d1_databases]]
binding = "DB"
database_name = "fustechhub-marketplace-db"
# Paste the actual database_id printed by Wrangler here.
migrations_dir = "migrations"
```

The commented template intentionally has no invented database ID. Add the actual `database_id` line before continuing.

```sh
npx wrangler d1 migrations apply fustechhub-marketplace-db --remote
```

Run all migrations in order ONCE on the new database. Do not apply them to the existing WUMI database. For local D1 work use `--local` instead of `--remote`.

## Publish using Cloudflare Pages

1. Create a new Pages project connected to the NEW repository.
2. Framework: None. Output directory: `public`. The API stays in the root `functions` folder.
3. Add D1 binding **DB** pointing to **fustechhub-marketplace-db**. Use the same binding in Production and Preview if you intend both to use it; preferably create a separate test database for Preview.
4. Add a long random **SETUP_TOKEN** as a secret in Pages project settings. Never commit it into the source. Set a different long random **RESET_TOKEN** if using owner-admin recovery.
5. Redeploy after adding bindings and secrets.
6. Open your new site's `/admin/`. Expand **First-time platform setup**, enter the private setup token, your email and a strong password. Create the first admin, then sign in. Setup is rejected after an admin exists.
7. Open **Admin Settings → Open settings and account security**. Configure YOUR WhatsApp number (country code), public contacts, delivery details and any other actual business settings.
8. Add confirmed pickup locations and categories. Approve sellers and listings only after reviewing them.
9. Test the full buying/selling journey with your own controlled test accounts before inviting the public.

Do not publish `.env`, `.dev.vars` or secret keys. `.env.example` lists names only and is safe as a template. There are no live keys or default production credentials in this project.

## Email and Campusly AI

Marketplace moderation messages are stored for the seller in the database. Existing email integration additionally requires your own provider and verified sender. The inherited sender supports Brevo, Resend or Cloudflare Email configuration; no message is claimed delivered when it is not.

For Brevo set secrets/settings in Pages: `BREVO_API_KEY`, `EMAIL_FROM` and optionally `EMAIL_FROM_NAME=FUSTECHHub Marketplace`; use a sender address verified by the provider. Set `EMAIL_PROVIDER=brevo`. For alternatives inspect `functions/_email.js` for the provider's documented variable names.

For AI inference set your own `GROQ_API_KEY`. `SUPPORT_AI_ENABLED=0` disables AI inference if desired. Without a configured AI provider, unsupported questions follow the preserved fallback/handoff behaviour rather than pretending to have an AI answer. Set the actual owner WhatsApp number so consent-based support handoff can work. Campusly AI here does not connect to the main student platform or access academic/accommodation records.

## Important policy review before public launch

This build preserves WUMI's existing founding-seller offer: first 20 founding places and a ₦5,000 fee after 6 admin-verified successful orders. **Review and approve or change these terms before inviting sellers.** They are inherited marketplace business rules, not a claim that the university charges these fees. If changing them, update backend enforcement, seller screens, email templates and published terms consistently. No real banking or fee-collection details are configured.

Confirm campus naming, privacy language, support contact, delivery/refund policy and any university endorsement separately. No official pickup locations are invented. A manual verified-seller label means an administrator marked the seller verified; it is not external certification.

## Tests and preview

```sh
npm test
npx wrangler pages functions build functions --outdir .wrangler/function-build
```

`npm test` uses real SQLite in memory and temporary test fixtures, not a remote database. Test credentials in `tests/` are for ephemeral tests only. To reproduce browser checks:

```sh
npx playwright install --with-deps chromium
node tests/dev-server.mjs
# In another terminal:
node tests/browser.mjs
```

The lightweight local test server starts on port 8091 with a disposable in-memory database. Its fallback setup token is **local-test-token-not-production**, only for this test server. Never use that token for a deployed site. Restarting the test server removes its local accounts and data. The browser script expects a freshly started server.

Production uses Cloudflare Pages Functions, not `tests/dev-server.mjs`. Deploy only with your real production secrets. Cloudflare bindings, provider emails, Groq, actual WhatsApp sending, payment settlement and physical-device/iPhone acceptance have not been live-tested here.

## Structure

- `public/`: storefront, student explorer, seller portal, new admin and preserved commerce tools.
- `functions/`: backend session checks, commerce/support APIs and added marketplace APIs.
- `migrations/`: database setup, 0001 through 0017.
- `tests/`: SQLite/security/API checks, browser test, local test server and result files.
- `review/`: captured phone/desktop screenshots of the empty real-data screens.
- `docs/FEATURE-STATUS.md`: implemented features, integration choices and outstanding release limits.

Some internal asset aliases and seller-type identifiers retain `wumi` names for compatibility, but the visible logo aliases now embed the uploaded FUSTECHHub logo, not WUMI's symbol. No WUMI account, customer database, signing key or APK is included.

**Status: source release candidate prepared and locally tested. Not pushed or deployed.** A full production acceptance/security review is still required. This package does not claim every feature has been tested on real phones or with external services.

## Local production-stack development and build

Configure the real D1 binding in `wrangler.toml`, copy `.dev.vars.example` to `.dev.vars`, and fill only the local secrets you need. Wrangler reads `.dev.vars`; a generic `.env` alone is not sufficient.

```sh
npm ci
npx wrangler d1 migrations apply fustechhub-marketplace-db --local
npm run dev -- --ip 0.0.0.0
```

Use the URL Wrangler prints. Frontend assets need no transpilation. Check the Functions bundle with:

```sh
npx wrangler pages functions build functions --outdir .wrangler/function-build
```

Deploy **frontend and backend together** from this project root using Pages Git integration or `npm run deploy`. Static-only hosts cannot run these Cloudflare Functions/D1 APIs. The browser always calls same-origin `/api/...` routes. Do not upload only `public/` to an unrelated static host and expect authentication or data persistence. Use separate Cloudflare preview and production D1 databases. See `docs/RELEASE-V4.md` for the optional isolated in-memory demo, which is not the production deployment server.
Deployment configuration: Cloudflare Pages with the FUSTECHHub D1 database.
