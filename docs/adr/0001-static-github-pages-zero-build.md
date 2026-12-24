# ADR-0001: 100% Static GitHub Pages Architecture with Zero Build Step

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** MIHAN Property Desk Maintainers

---

## Context

MIHAN Property Desk is a focused hyper-local real estate discovery portal for MIHAN, Nagpur, hosted on **GitHub Pages** at `https://abhinandanpawar.github.io/mihan-property-desk/`. The repository originally had no `package.json`, no Node dependency tree, no CI build pipeline, and no backend server.

The portal needs to deliver a modern, fast, mobile-first PropTech experience—multi-facet filtering, URL state sync, MahaRERA detail drawers, accessible inquiry modals, and a 3-step listing wizard—while keeping hosting cost at `$0`, minimizing maintenance overhead, and remaining easy for contributors to preview and test locally.

## Decision

We will build and deploy MIHAN Property Desk as a **100% static, zero-build web application** directly from the repository root on GitHub Pages:

1. **Vanilla Web Standards**: Author directly in standards-mode HTML5 (`index.html`, `404.html`), vanilla CSS3 (`styles.css` with CSS custom properties), and vanilla JavaScript (`js/*.js`).
2. **UMD-Wrapped Pure Logic Modules**: Structure domain engines (`js/catalog-engine.js`, `js/inquiry-service.js`, `js/post-property-engine.js`) using a Universal Module Definition (UMD) IIFE wrapper so they execute natively in browsers via `<script src="...">` (attaching `window.MihanCatalogEngine`, `window.MihanInquiryService`, `window.MihanPostPropertyEngine`) **and** import cleanly in Node.js (`node --test tests/*.test.mjs`) with zero dependencies or transpilation.
3. **Subpath-Safe Relative Paths**: Reference all stylesheets, scripts, `./data/properties.json`, and `assets/images/*.svg` via relative paths so the site functions identically at `/` (local HTTP server) and `/mihan-property-desk/` (GitHub Pages). Only `404.html` uses an explicit `/mihan-property-desk/` recovery link to recover from arbitrary nested missing URLs.
4. **Offline-Safe Architectural SVGs**: Bundle 7 layered architectural SVG illustrations (`assets/images/*.svg`) directly in the repository instead of hotlinking third-party stock photos.

## Alternatives Considered

- **React / Next.js / Vite SPA with GitHub Actions Build**: Rejected for v1 because it introduces `node_modules` dependency churn, build-step failures, base-path configuration complexity, and larger JS payloads for a 48-listing catalog that vanilla JS filters in < 1 ms.
- **Server-Side Rendered App (Node/Python + Database)**: Rejected because it requires paid hosting, database operations, and backend security maintenance, violating the zero-ops GitHub Pages constraint.
- **External Image CDN / Stock Photo URLs**: Rejected due to link rot, slow mobile loads on Nagpur cellular networks, and broken images in offline or sandboxed testing environments.

## Consequences

### Positive
- **$0 hosting & zero ops**: Served globally via GitHub Pages CDN directly from `main`.
- **Instant local setup**: `python3 -m http.server 8080` and `node --test tests/*.test.mjs` work immediately with zero `npm install`.
- **Fast mobile performance**: No framework hydration overhead; full catalog filtering and sorting execute synchronously in-memory.

### Negative / Trade-offs
- **Static catalog scaling ceiling**: Works smoothly up to several hundred listings; scaling to thousands of dynamic listings will eventually require pagination, search indexing, or an API backend.
- **Manual DOM rendering in `js/app.js`**: Requires disciplined HTML escaping (`escapeHtml()`) to prevent XSS when interpolating listing or user-entered strings into templates.
- **No server-side persistence**: Shortlists, wizard drafts, and the demo Review Queue live in browser `localStorage` (mitigated for inquiries by [ADR-0003](0003-serverless-inquiry-webhook-with-mailto-fallback.md)).
