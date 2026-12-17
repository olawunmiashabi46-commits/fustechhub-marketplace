# Full-body hero correction

The homepage now uses `public/assets/campus-shopping-full-body.png` (815 × 1159, RGBA). It is an AI-generated extension based on the existing photograph, preserving the shopping concept and likeness, not an uncropped original photograph. The original ended at the thighs. The generated source is retained in `branding/campus-shopping-full-body-source.png`.

Background removal uses true alpha, including around shoes and shopping bags. `scripts/cutout-full-body.py` documents the segmentation and manual restoration of white bags/handles; this optional asset-preparation script requires Python Pillow and rembg with the isnet-general-use model. These are not runtime website dependencies. Retained image RGB comes from the generated source, not CSS paint. No new image-generation API credentials are required to deploy the included finished PNG.

The existing royal-blue banner, headline, description and buttons remain. The image uses intrinsic portrait proportions with contain sizing, no cover crop. Desktop accommodates the full figure; mobile retains separate text/image columns and bottom-navigation page clearance.

Validation: `node tests/release5.mjs` rerun successfully after this change: 60 route/viewport checks, hero fully within banner and separate from text at 320/390/430/768/1024/1440, Explore search/categories/store navigation, no broken loaded images or uncaught JS errors. Mobile rendering visually inspected; the complete figure and both bags are visible. `npm run build` passed. No new migration; latest remains 0017. Physical iPhone/Android and production deployment were not tested here. Prior release documentation describes historical states; this file supersedes the release-5 thigh-crop limitation.

## Bag branding update
Official logo composited directly onto both white shopping bags using perspective mapping. Artwork is not redrawn. Blue bags and the rest of the image remain unchanged. `scripts/brand-shopping-bags.py` reproduces the composite from the unbranded PNG master (requires Pillow and numpy for optional asset preparation).

## Final print and splash correction
Enlarged and centred perspective-mapped logos on the two white bags, with subtle illumination sampled from the paper to simulate printing; no sticker border or black backing. Splash and hero now reference one CSS gradient variable, with explicit white FUSTECHHub name and transparent PNG. Browser checks compared computed gradient values at 320/390/768/1440: exact match, no document overflow. Cloudflare build passed.
