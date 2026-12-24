# MIHAN Property Desk

A 100% static, zero-build, GitHub Pages-compatible real estate discovery and inquiry portal tailored exclusively for the **MIHAN (Multi-modal International Cargo Hub and Airport at Nagpur) & Wardha Road corridor** in Nagpur, Maharashtra.

- **Live GitHub Pages URL:** `https://abhinandanpawar.github.io/mihan-property-desk/`
- **Repository:** `abhinandanpawar/mihan-property-desk`

> **Implementation Status Note:** The `main` branch currently holds a minimal `index.html` landing placeholder alongside this documentation suite. The full static MIHAN Property Desk web application (48-listing catalog, MahaRERA detail drawer, accessible Inquiry & Site-Visit modal, 3-step Post Property FREE wizard, and automated tests) is implemented in open consolidated **PR #9** (`stitch/consolidate-open-prs-static-site-jm1-99b97c10-e2cc-4c9d-ae7e-4d782d2ab9e4`). All architecture, schema, and operational docs in this repository describe that target static-site system so reviewers and contributors share a single source of truth before merging further feature work.

---

## Core Architectural Principles

1. **100% Static GitHub Pages-Compatible**: Served directly from GitHub Pages under the `/mihan-property-desk/` project subpath with zero server-side rendering, zero runtime database, and zero mandatory backend infrastructure.
2. **Zero Build Step**: Authored in standards-mode HTML5, vanilla CSS3, and UMD-wrapped vanilla JavaScript (`js/*.js`) that run natively in modern browsers and in Node.js (`node --test`) without bundlers, transpilers, or `npm install`.
3. **Subpath-Safe Relative Asset Paths**: All stylesheets, scripts, JSON fetches (`./data/properties.json`), and SVG assets (`assets/images/*.svg`) use relative paths so the site works identically at both `/` (local preview) and `/mihan-property-desk/` (GitHub Pages).
4. **Regulatory Trust & Privacy by Design**: Strict visual separation between emerald **MahaRERA Verified** badges and neutral slate **Resale / Unregistered** badges (never green for unregistered listings), direct links to the official MahaRERA project search portal, and masked owner phone numbers (`+91 XX*** **XXX`) in the public review queue.

---

## Feature Overview

### 1. MIHAN Property Catalog & URL-Synced Multi-Facet Filtering
- **48 curated MIHAN listings** (`data/properties.json`) spanning **Buy (36)** and **Rent (12)** across four property types (**Plots**, **Flats**, **Villas**, **Commercial**) and five MIHAN localities (**MIHAN SEZ**, **Khapri**, **Jamtha**, **Chinchbhavan**, **Wardha Road**).
- **Multi-facet filter bar**: Buy/Rent segmented toggle, keyword search (matching titles, projects, localities, RERA IDs, highlights, and nearby landmarks), property-type tabs with live counts, and compact popover filters for Locality, Budget Band, BHK, Possession Status, Furnishing, Parking Available, and **RERA Verified Only**.
- **Shareable URL state**: Filter and sort selections synchronize to the URL query string via `history.replaceState` and restore on browser navigation (`popstate`).
- **Empty-state recovery & Shortlist**: Over-constrained searches compute up to 3 ranked one-click filter-relaxation suggestions. Users can shortlist properties into browser `localStorage` and view/manage them in a slide-over **Shortlist Drawer**.

### 2. MahaRERA vs. Resale / Unregistered Verification & Detail Drawer
- **MahaRERA Verified** listings (41 of 48) display an emerald badge with the `P505...` registration ID and link directly to the official [MahaRERA Project Search Portal](https://maharera.maharashtra.gov.in/projects-search-result).
- **Resale / Unregistered** listings (7 of 48) display a neutral slate badge (never green) and an explicit independent title-verification disclaimer (7/12 extract, NA layout sanction, RL letter, and title chain) inside the slide-over **Property Detail Drawer**.
- Automatic `₹/sqft` (or `₹/sqft/mo` for rent) unit-rate calculation, MIHAN corridor price benchmarks, and nearby landmark proximity chips (MIHAN SEZ IT Park, AIIMS Nagpur, IIM Nagpur, Khapri Metro Station, Dr. Babasaheb Ambedkar International Airport, Wardha Road).

### 3. Accessible Inquiry & Site-Visit Modal
- Triggered from the sticky header (`Request Callback`), every property card (`Site Visit` / `Contact`), and the Property Detail Drawer with pre-filled property context and a `Callback` / `Site Visit` intent toggle.
- Validates `+91` 10-digit Indian mobile numbers (`^[6-9]\d{9}$`), optional email, separate WhatsApp opt-in, and required Terms & Privacy consent.
- Supports configurable HTTPS webhook submission (`INQUIRY_CONFIG`) with `X-Idempotency-Key` (`clientRequestId`) retry preserving user inputs, honeypot spam protection (`companyWebsite`), static-local confirmation when `endpoint` is blank, a pre-filled `mailto:` fallback on network error, and timestamped confirmation receipts (`MPD-YYYYMMDD-XXXXXX`).
- Full keyboard accessibility: focus trapping, `Escape` dismissal, and focus restoration to the triggering control.

### 4. Post Property FREE 3-Step Wizard & Moderated Review Queue
- Guided 3-step listing workflow (**1. Role & Contact → 2. Property Details → 3. Review & Submit**) with automatic browser `localStorage` draft saving and a **Resume Draft / Start Fresh** banner.
- Dynamic **Flat vs. Plot** schema switching that preserves shared fields (MIHAN sector, expected price, description) while toggling Flat-specific (`bhk`, `floorNumber`, `carpetArea`, `furnishing`) and Plot-specific (`roadWidth`, `plotArea`, `cornerPlot`) fields.
- Sticky desktop **Live Listing Preview** card and client-side **Moderated Review Queue** displaying `Pending Review` badges, masked phone numbers (`+91 XX*** **XXX`), and `MPD-YYYY-XXXX` reference receipts.

### 5. Offline-Safe Visual Assets & Responsive PropTech UI
- 7 layered architectural SVG illustrations (`assets/images/*.svg`) that render crisply offline with zero external image dependencies.
- Mobile-first responsive layout (`390×844` through `1440×900`) with `Plus Jakarta Sans` + `Inter` typography (system fallbacks), `tabular-nums` alignment for prices and metrics, `>= 44px` touch targets, `:focus-visible` rings, and a branded `404.html` recovery page.

---

## Repository Layout

```text
mihan-property-desk/
├── README.md                              # Project overview & quickstart (this file)
├── CONTRIBUTING.md                        # Contribution, UI/UX, accessibility & docs guidelines
├── docs/
│   ├── product-overview.md                # Product vision, personas, user journeys & roadmap
│   ├── data-schema.md                     # properties.json, URL params, localStorage & inquiry schemas
│   ├── deployment-and-operations.md       # GitHub Pages subpath rules, INQUIRY_CONFIG & verification
│   ├── architecture/
│   │   └── arc42.md                       # Full 12-section arc42 architecture documentation
│   └── adr/
│       ├── README.md                      # Architecture Decision Records index
│       ├── 0001-static-github-pages-zero-build.md
│       ├── 0002-maharera-verification-and-resale-badge-policy.md
│       ├── 0003-serverless-inquiry-webhook-with-mailto-fallback.md
│       └── 0004-client-side-post-property-drafts-and-review-queue.md
│
├── index.html                             # Main HTML shell (minimal placeholder on main; full app in PR #9)
├── 404.html                               # Branded GitHub Pages 404 recovery page (PR #9)
├── styles.css                             # PropTech design system & responsive styles (PR #9)
├── data/
│   └── properties.json                    # 48-listing MIHAN static catalog (PR #9)
├── assets/
│   └── images/                            # 7 offline-safe architectural SVGs (PR #9)
├── js/
│   ├── catalog-engine.js                  # Filtering, sorting, URL sync, ₹/sqft & benchmarks (PR #9)
│   ├── inquiry-service.js                 # INQUIRY_CONFIG, validation, webhook & mailto fallback (PR #9)
│   ├── post-property-engine.js            # 3-step wizard validation, masking & queue receipts (PR #9)
│   └── app.js                             # UI controller for views, drawers, modals & storage (PR #9)
└── tests/
    ├── catalog-engine.test.mjs            # Catalog, URL sync & relaxation unit tests (PR #9)
    ├── inquiry-service.test.mjs           # Validation, webhook, honeypot & mailto tests (PR #9)
    └── post-property-engine.test.mjs      # Wizard schema, phone masking & receipt tests (PR #9)
```

---

## Local Preview & Automated Verification

### Serve Locally
Because the site fetches `./data/properties.json` over HTTP, preview it using any local static HTTP server rather than `file://`:

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Open `http://127.0.0.1:8080/` in your browser. See [Deployment and Operations](docs/deployment-and-operations.md) for testing under the exact `/mihan-property-desk/` GitHub Pages subpath.

### Run Automated Tests (Node 20+)
Once PR #9 is merged (or when checked out on PR #9), run the zero-dependency Node test suite:

```bash
node --test tests/*.test.mjs
```

The suite verifies **11 automated test cases** across `catalog-engine.test.mjs`, `inquiry-service.test.mjs`, and `post-property-engine.test.mjs`.

---

## Configuring `INQUIRY_CONFIG`

In `js/inquiry-service.js` (introduced in PR #9), configure the single `INQUIRY_CONFIG` object:

```js
const INQUIRY_CONFIG = {
  endpoint: '',                           // e.g. 'https://formspree.io/f/YOUR_FORM_ID'
  fallbackEmail: 'desk@mihanpropertydesk.in',
  timeoutMs: 10000,
};
```

- **Live webhook mode (`endpoint` set):** Submits JSON `POST` requests with `Accept: application/json` and `X-Idempotency-Key` (`clientRequestId`). On network or HTTP errors, user inputs remain intact with one-click retry and a pre-filled `mailto:` fallback link.
- **Static-local mode (`endpoint: ''`):** Validates inputs client-side and issues an immediate `MPD-YYYYMMDD-XXXXXX` confirmation receipt so the static site operates out of the box on GitHub Pages.

See [Deployment and Operations](docs/deployment-and-operations.md) and [ADR-0003](docs/adr/0003-serverless-inquiry-webhook-with-mailto-fallback.md) for full details.

---

## Documentation Index

| Document | Purpose |
| :--- | :--- |
| [Architecture Documentation (arc42)](docs/architecture/arc42.md) | Complete 12-section arc42 system architecture with Mermaid diagrams |
| [Architecture Decision Records (ADRs)](docs/adr/README.md) | Index of key technical and domain decisions (`ADR-0001` – `ADR-0004`) |
| [Product Overview](docs/product-overview.md) | Product vision, MIHAN personas, user journeys, non-goals, and phased roadmap |
| [Data Schema Reference](docs/data-schema.md) | `properties.json` contract, URL query parameters, `localStorage` keys, and inquiry/receipt payloads |
| [Deployment & Operations Guide](docs/deployment-and-operations.md) | GitHub Pages subpath rules, `INQUIRY_CONFIG` setup, local testing, and release checklist |
| [Contributing Guide](CONTRIBUTING.md) | Contribution workflow, design system tokens, accessibility rules, and testing standards |
