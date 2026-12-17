# Database changes

Migrations 0001–0015 preserve the WUMI commerce schema as the new project's foundation. Use a fresh database, not WUMI's live database. No production records were copied.

0016 adds:
- `vendors.verification_status`.
- `vendor_products.featured` and `featured_priority`.
- `market_categories.active` and `image_key`.
- `buyers` and hashed-token `buyer_sessions`.
- Account-owned `saved_products` and `viewed_products` with compound primary keys preventing duplicates.
- `marketplace_reports`, `pickup_locations` and `marketplace_updates`.
- `marketplace_audit` (retained), per-admin `admin_activity_hidden`, `marketplace_notifications`, per-admin `notification_reads`, and owner-scoped `seller_notifications`.
- Indexes for report, audit and private viewing queries.
- New seller/listing/report event triggers for notifications and audit entries.
- New Campusly AI knowledge entries grounded in the implemented marketplace pages.

No pickup locations, product catalogue, sellers or production logins are seeded. The migration clears inherited public contact/banking setting values and disables reserved-category restrictions. Create confirmed settings and locations through the admin interfaces.

Seller and product removal through new moderation controls is soft status removal so existing records remain. Clearing recent activity creates per-admin hide records; it does not erase important audit data. Legacy commerce tools retain their existing record-management behaviour; limit access to trusted platform administrators.

Settings/commerce and detailed AI tools are re-used via `/admin/commerce.html` rather than duplicated. Admin/seller session and local-storage namespaces were separated from WUMI.
