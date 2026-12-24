# Deployment & Operations Guide

This guide covers hosting **MIHAN Property Desk** on GitHub Pages, handling the `/mihan-property-desk/` project subpath, configuring `INQUIRY_CONFIG`, running local previews and automated tests, and verifying releases.

---

## 1. GitHub Pages Deployment Topology

MIHAN Property Desk is deployed as a **GitHub Pages Project Site** directly from the `main` branch root (`/`):

- **Production URL:** `https://abhinandanpawar.github.io/mihan-property-desk/`
- **Source:** Branch `main`, folder `/ (root)`
- **Build step:** None (pure static files served as-is by GitHub Pages CDN)
- **HTTPS:** Enforced via GitHub Pages default TLS certificate

### Subpath Rules (`/mihan-property-desk/`)
Because a GitHub Pages project site is served under `/<repo-name>/` rather than domain root `/`, all application references must follow these rules:

| Asset / Link Type | Required Pattern | Example in Code |
| :--- | :--- | :--- |
| Stylesheet & scripts | Relative path (no leading `/`) | `<link rel="stylesheet" href="styles.css" />`, `<script src="js/app.js"></script>` |
| Catalog JSON fetch | Relative path | `fetch('./data/properties.json', { cache: 'no-store' })` |
| Property SVG illustrations | Relative path | `"image": "assets/images/plot-1.svg"` |
| Brand home reset link (`index.html`) | Relative directory link | `<a class="brand-link" href="./" id="brand-reset-link">` |
| Open Graph canonical URL (`index.html`) | Full production URL | `content="https://abhinandanpawar.github.io/mihan-property-desk/"` |
| Custom `404.html` recovery link | Subpath root | `<a class="btn btn-primary" href="/mihan-property-desk/">Return to MIHAN Property Desk</a>` |
| URL query sync (`js/app.js`) | Preserves current `pathname` | `` `${window.location.pathname}${query}${window.location.hash || ''}` `` |

> **Why `404.html` uses `/mihan-property-desk/`:** GitHub Pages renders `404.html` at arbitrary deep missing URLs (e.g., `/mihan-property-desk/listings/missing/path`), where `./` would resolve to the missing parent folder instead of the site root. Using `/mihan-property-desk/` guarantees recovery from any broken deep link.

---

## 2. Configuring `INQUIRY_CONFIG`

The Inquiry & Site-Visit Modal reads a single configuration object at the top of `js/inquiry-service.js`:

```js
const INQUIRY_CONFIG = {
  endpoint: '',
  fallbackEmail: 'desk@mihanpropertydesk.in',
  timeoutMs: 10000,
};
```

### Configuration Fields

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `endpoint` | `string` | `''` | HTTPS URL of a static-compatible form endpoint accepting JSON `POST` with `Accept: application/json` and `Content-Type: application/json` (e.g., Formspree `https://formspree.io/f/<id>`, Web3Forms, or a custom Cloudflare Worker). |
| `fallbackEmail` | `string` | `'desk@mihanpropertydesk.in'` | Destination email used to build the pre-filled `mailto:` fallback link when `endpoint` fails or times out. |
| `timeoutMs` | `number` | `10000` | `AbortController` request timeout in milliseconds before showing the timeout banner and `mailto:` fallback. |

### Operating Modes

1. **Static-Local Mode (`endpoint: ''`)**:
   - No outbound network request is attempted.
   - After client-side validation passes, `submitInquiry()` returns `{ ok: true, status: 200, receipt }` with `deliveryMode: 'static-local'` and an instant `MPD-YYYYMMDD-XXXXXX` reference ID.
   - Ideal for local development, demos, and initial GitHub Pages deployment before a webhook is provisioned.
2. **Serverless Webhook Mode (`endpoint: 'https://...'`)**:
   - Sends `POST` JSON payload with header `X-Idempotency-Key: <clientRequestId>`.
   - If the remote endpoint returns a JSON object containing `referenceId`, that receipt is displayed; otherwise a local `MPD-YYYYMMDD-XXXXXX` receipt with `deliveryMode: 'endpoint'` is constructed.
   - On HTTP error (`!response.ok`), `{ ok: false }` / `{ success: false }`, timeout (`AbortError`), or network failure, user form inputs are preserved and an inline alert banner offers **Retry Submission** (reusing the same `clientRequestId`) and **Send via Email** (`mailto:` pre-filled with all inquiry details).
3. **Honeypot Spam Mode (`companyWebsite !== ''`)**:
   - Silently short-circuits without calling `endpoint` and returns a synthetic receipt (`deliveryMode: 'honeypot'`), avoiding bot feedback loops.

---

## 3. Local Development & Testing Workflow

### Option A: Quick Root Preview
```bash
python3 -m http.server 8080 --bind 127.0.0.1
```
Visit `http://127.0.0.1:8080/`.

### Option B: Exact GitHub Pages Subpath Preview (`/mihan-property-desk/`)
To verify that all relative paths, `history.replaceState` URL sync, and `404.html` links behave identically to GitHub Pages:

```bash
mkdir -p /tmp/gh-pages-preview
ln -sfn "$(pwd)" /tmp/gh-pages-preview/mihan-property-desk
python3 -m http.server 8765 --bind 127.0.0.1 --directory /tmp/gh-pages-preview
```
Visit `http://127.0.0.1:8765/mihan-property-desk/`.

### Automated Unit & Logic Tests (Node 20+)
```bash
node --test tests/*.test.mjs
```

Expected suites (from PR #9):
- `tests/catalog-engine.test.mjs` — 5 tests covering the 48-listing catalog integrity (zero PII), `₹/sqft` & INR formatting, multi-facet + RERA filtering & sorting, URL query round-trip & malformed query resilience, and empty-state relaxation suggestions.
- `tests/inquiry-service.test.mjs` — 3 tests covering `+91` mobile/email/terms validation, `MPD-YYYYMMDD-XXXXXX` receipt & `mailto:` URL generation, and `submitInquiry()` across static-local, honeypot, and endpoint-error fallback modes.
- `tests/post-property-engine.test.mjs` — 3 tests covering `+91 XX*** **XXX` phone masking, dynamic Flat vs. Plot validation preserving shared fields, and `MPD-YYYY-XXXX` Review Queue submission receipts.

---

## 4. Operational Maintenance

### Updating Property Listings (`data/properties.json`)
1. Add or edit listing entries adhering strictly to [data-schema.md](data-schema.md).
2. Confirm every `image` path points to an existing SVG in `assets/images/`.
3. Verify MahaRERA compliance: set `mahareraRegistered: true` only with a valid `reraId`; for resale/unregistered entries set `mahareraRegistered: false`, `reraId: null`, and provide a clear `resaleDisclaimer`.
4. Run `node --test tests/*.test.mjs` to verify dataset integrity and zero-PII assertions.

### Browser Cache & Asset Freshness
- `js/app.js` fetches `./data/properties.json` with `{ cache: 'no-store' }` so updated listings appear immediately after a GitHub Pages deploy without waiting for browser HTTP cache expiry.
- GitHub Pages automatically serves updated static assets within ~1–2 minutes of merging to `main`.

---

## 5. Pre-Release Verification Checklist

Before merging changes to `main` (especially code or catalog updates):

- [ ] `node --test tests/*.test.mjs` passes with 0 failures.
- [ ] Tested under `/mihan-property-desk/` subpath with 0 console errors, 0 uncaught page errors, and 0 failed network requests (`404`).
- [ ] Verified desktop (`1440×900`, `1280×800`) and mobile (`390×844`) layouts have zero horizontal overflow.
- [ ] Verified MahaRERA badges are emerald and Resale/Unregistered badges are neutral slate (never green) on both cards and the Property Detail Drawer.
- [ ] Verified Inquiry Modal validation, focus trapping, `Escape` close, focus restoration, and receipt generation.
- [ ] Verified Post Property FREE wizard draft persistence across reload, Flat ↔ Plot shared-field preservation, and masked phone numbers in Review Queue.
- [ ] Verified `404.html` renders cleanly and links back to `/mihan-property-desk/`.
- [ ] Verified all Markdown links in `README.md`, `CONTRIBUTING.md`, and `docs/**/*.md` resolve to valid repository files.
