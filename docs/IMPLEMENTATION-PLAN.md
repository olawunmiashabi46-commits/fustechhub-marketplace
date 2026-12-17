# FUSTECHHub Marketplace — source inspection and agreed scope

## Confirmed decisions
Separate project; original WUMI files unchanged. Preserve WhatsApp ordering. Campusly AI provides marketplace assistance. Exclude student directory/management, accommodation, agents and HOD features: they belong to the main FUSTECHHub platform. Use uploaded official symbol without modification, royal blue #2855F5, navy #0D192B and specified dark surfaces. No existing FUSTECHHub database or source is required for this standalone build.

## Existing source inspected
WUMI uses vanilla JavaScript, HTML and CSS, Cloudflare Pages Functions, D1 SQL migrations and an image-storage layer. No React/framework replacement is necessary. Admin and seller authentication already use backend-validated sessions; admin writes check same-origin. Password hashing uses salted PBKDF2. Existing migrations cover products, categories, sellers, seller listings, orders, verification, email logs, support conversations and manual shopping location.

Existing administration includes listing approval/rejection/removal, seller decisions and commerce tools. Existing moderation email integration must remain optional and use new-project secrets only. Product and vendor-product tables are separate: extensions must account for both rather than silently duplicating or losing listings.

## Work sequence
1. Isolate copied source and audit all inherited WUMI branding, seeded settings, category restrictions, policy text, support identity, emails and external contacts. Do not publish inherited business contacts or production data.
2. Introduce marketplace extensions via new numbered migrations: persistent buyer accounts/sessions, saved and viewed products, verification fields where missing, reports, confirmed pickup locations, activity/audit records and notifications. Reuse existing tables where suitable. Do not invent locations or activity counts.
3. Implement guarded backend operations and ownership checks; reject suspended sellers at every relevant write path. Retain auditable history for moderation. Clear activity affects only dismissible activity presentation, not important audit evidence.
4. Build responsive FUSTECHHub dark admin shell and real-data overview, products, sellers, verification, categories, featured listings, reports, analytics, pickup locations, updates, Campusly AI and settings. Omit excluded main-platform modules.
5. Brand storefront and seller views; preserve WhatsApp checkout. Add buyer authentication, saved products, recently viewed, combined search/filter/sort and notification UI. Campusly AI must identify as marketplace support and avoid claiming access to other campus services.
6. Test fresh migration application, authenticated role/ownership restrictions, moderation, seller suspension, persistence, combined filters, notifications and responsive layouts. Report any untested external integrations or deployment prerequisites honestly.

## Current status
Source inspection completed and isolated foundation copied. New marketplace features are NOT implemented yet. No deployment, production database changes or remote pushes performed. WUMI signing keys and APK files are not part of this project.
