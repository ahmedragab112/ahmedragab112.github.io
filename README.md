# ahmedragab112.github.io

Single page, no build step, no JavaScript. Fonts are local (assets/fonts), so it works offline and loads without a third-party request.

## Files
- `index.html` — all the text lives here.
- `styles.css` — the whole design.
- `assets/apps/` — real screenshots, cropped from the live Play Store and App Store listings.
- `assets/icons/` — the app icons from the same listings.
- `assets/ahmed-ragab-cv.pdf` — the CV behind the "CV, one page" button.
- `assets/fonts/` — Archivo, IBM Plex Mono, IBM Plex Sans Arabic.
- `.nojekyll` — keep this, GitHub Pages needs it when a folder starts with an underscore.

## Publish on GitHub Pages
1. Create a public repo named `ahmedragab112.github.io`.
2. Upload every file in this folder, keeping the `assets` folder and `.nojekyll` as they are.
3. Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
4. Open https://ahmedragab112.github.io/ after a minute or two.

## Editing
Everything is plain HTML. App entries are `<article class="app">` blocks; the screenshot rows are `<figure class="shot">` elements. Changing a store link means changing the `href` on the matching `.links a`.

## Provenance (December 2026)
- Screenshots in `assets/apps/` and icons in `assets/icons/` were taken from the live Google Play and App Store listings on 11 December 2026 and cropped to the app screens. They are not mockups.
- All 22 store links on the page were opened on 11 December 2026 and returned the correct app listing.
- Copy comes from the CV (`assets/ahmed-ragab-cv.pdf`): 3.5 years, 16 apps, the 40/35/30/25% figures, and the three roles.
