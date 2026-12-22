# Deploy (do these in order)
1. In this folder: `npm ci`, then `npx wrangler login`.
2. `npx wrangler d1 migrations list fustechhub-marketplace-db --remote`
   Only files 0018 to 0022 should be waiting. If older files are listed, STOP.
3. `npx wrangler d1 migrations apply fustechhub-marketplace-db --remote`
4. In GitHub Desktop: commit on a `redesign` branch and publish it. Open the Cloudflare preview.
5. Test: home, shop, product, WhatsApp order, seller sign-in, add product, admin approval.
6. If all work, merge `redesign` into `main`.

## Not included in this version
Save Draft, main-photo picker, separate course fields, secure file uploads, some business vendor
fields and settings, enquiry lists, some design screens.
