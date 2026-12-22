# MIHAN Property Desk

A 100% static, zero-build, GitHub Pages-compatible web application for discovering, comparing, shortlisting, inquiring on, and posting residential and commercial properties in **MIHAN, Nagpur, Maharashtra**.

Live GitHub Pages URL: `https://abhinandanpawar.github.io/mihan-property-desk/`

## Architecture

Everything runs natively in the browser with relative asset paths (works at both `/` and `/mihan-property-desk/`) and requires no backend server or build step:

- **`index.html`** — Standards-mode HTML5 shell with SEO & Open Graph metadata, zoom-friendly mobile viewport (`initial-scale=1`), skip-to-main-content link, semantic landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), and three unified views (`Listings`, `Post Property FREE`, `Review Queue`).
- **`404.html`** — Branded static fallback page with a recovery link back to `/mihan-property-desk/`.
- **`styles.css`** — Self-contained vanilla CSS with `>= 44px` touch targets, `:focus-visible` outlines, responsive layouts, and strict visual separation between green **MahaRERA Verified** badges and neutral **Resale / Unregistered** badges.
- **`data/properties.json`** — 48-listing static JSON catalog covering `Buy` & `Rent`, 4 property types (`Plots`, `Flats`, `Villas`, `Commercial`), 5 MIHAN localities (`MIHAN SEZ`, `Khapri`, `Jamtha`, `Chinchbhavan`, `Wardha Road`), MahaRERA IDs or resale disclaimers, automatic `₹/sqft` calculation inputs, and nearby MIHAN landmark distances.
- **`assets/images/*.svg`** — Offline-safe architectural SVG illustrations.
- **`js/catalog-engine.js`** — Client-side multi-facet filtering, sorting, URL query parameter sync (`history.replaceState` + `popstate`), empty-state relaxation suggestions, `₹/sqft` & INR currency formatting, and MahaRERA corridor benchmarks.
- **`js/inquiry-service.js`** — Configurable static inquiry endpoint (`INQUIRY_CONFIG`), `+91` 10-digit Indian mobile validation, honeypot spam protection, `clientRequestId` retry handling, pre-filled `mailto:` fallback, and `MPD-YYYYMMDD-XXXXXX` confirmation receipts.
- **`js/post-property-engine.js`** — Guided 3-step `Post Property FREE` wizard validation (dynamic Flat vs Plot schema), `localStorage` draft auto-save/resume, phone number masking (`+91 XX*** **XXX`), and `MPD-YYYY-XXXX` Moderated Review Queue receipts.
- **`js/app.js`** — UI controller wiring the catalog, Property Detail Slide-over Drawer (with official MahaRERA portal link & resale disclaimers), Shortlist Drawer, accessible Inquiry & Site-Visit Modal (focus trap + `Escape` + focus restoration), and Post Property wizard.

## Configuring the Static Inquiry Endpoint

Update `INQUIRY_CONFIG` at the top of `js/inquiry-service.js`:

```js
const INQUIRY_CONFIG = {
  endpoint: 'https://formspree.io/f/YOUR_FORM_ID',
  fallbackEmail: 'desk@mihanpropertydesk.in',
  timeoutMs: 10000,
};
```

- When `endpoint` is set to any HTTPS static form endpoint that accepts JSON `POST` with `Accept: application/json` (such as Formspree or Web3Forms), inquiries submit directly from GitHub Pages with retry preserving inputs and a pre-filled `mailto:` fallback on network failure.
- When `endpoint` is left empty (`''`), the form validates locally and generates an instant client-side confirmation receipt (`MPD-YYYYMMDD-XXXXXX`) so the static site works out of the box.

## Running Locally & Running Tests

Serve the static files locally with any HTTP server (for example, Python's built-in server):

```bash
python3 -m http.server 8080
```

Run the automated Node unit & integration test suite (Node 20+):

```bash
node --test tests/*.test.mjs
```
