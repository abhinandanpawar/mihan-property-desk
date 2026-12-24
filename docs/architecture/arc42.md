# Architecture Documentation — MIHAN Property Desk (arc42)

> **System:** MIHAN Property Desk (`abhinandanpawar/mihan-property-desk`)
> **Production URL:** `https://abhinandanpawar.github.io/mihan-property-desk/`
> **Architecture Baseline:** Target 100% static GitHub Pages implementation consolidated in open PR #9 (`stitch/consolidate-open-prs-static-site-jm1-99b97c10-e2cc-4c9d-ae7e-4d782d2ab9e4`). Note: `main` currently holds a minimal `index.html` placeholder plus this documentation suite.

---

## Table of Contents

1. [Introduction and Goals](#1-introduction-and-goals)
2. [Architecture Constraints](#2-architecture-constraints)
3. [Context and Scope](#3-context-and-scope)
4. [Solution Strategy](#4-solution-strategy)
5. [Building Block View](#5-building-block-view)
6. [Runtime View](#6-runtime-view)
7. [Deployment View](#7-deployment-view)
8. [Cross-cutting Concepts](#8-cross-cutting-concepts)
9. [Architecture Decisions](#9-architecture-decisions)
10. [Quality Requirements](#10-quality-requirements)
11. [Risks and Technical Debt](#11-risks-and-technical-debt)
12. [Glossary](#12-glossary)

---

## 1. Introduction and Goals

### 1.1 Requirements Overview
**MIHAN Property Desk** is a hyper-local, 100% static real estate discovery, verification, lead-capture, and listing-submission portal for **MIHAN (Multi-modal International Cargo Hub and Airport at Nagpur)** and the adjacent **Wardha Road** growth corridor in Nagpur, Maharashtra.

Core functional capabilities:
- **Multi-facet property discovery**: Browse and filter 48 curated MIHAN listings (`Buy` and `Rent`) across 4 property types (`Plots`, `Flats`, `Villas`, `Commercial`) and 5 MIHAN localities (`MIHAN SEZ`, `Khapri`, `Jamtha`, `Chinchbhavan`, `Wardha Road`) with live type counts, URL query synchronization, sorting, shortlisting, and empty-state relaxation suggestions.
- **MahaRERA & Resale transparency**: Strict visual separation between **MahaRERA Verified** projects (with registration IDs and official MahaRERA portal links) and **Resale / Unregistered** listings (with neutral slate badges and independent title-verification disclaimers), paired with `₹/sqft` unit rates, corridor price benchmarks, and MIHAN landmark proximity chips.
- **Resilient lead capture**: Accessible **Inquiry & Site-Visit Modal** with `+91` Indian mobile validation, callback window selection, separate WhatsApp consent, required Terms consent, configurable HTTPS webhook (`INQUIRY_CONFIG`), `clientRequestId` retry, honeypot spam guard, and pre-filled `mailto:` fallback.
- **Guided owner listing submission**: **Post Property FREE** 3-step wizard (`Role & Contact → Property Details → Review & Submit`) with automatic `localStorage` draft recovery, dynamic Flat vs. Plot schema switching preserving shared fields, sticky Live Preview, phone masking (`+91 XX*** **XXX`), and a local **Moderated Review Queue**.

### 1.2 Quality Goals

| Priority | Quality Goal | Motivation & Concrete Target |
| :--- | :--- | :--- |
| **1** | **Zero-Ops Static Hosting & Subpath Portability** | Deploy directly from GitHub Pages at `/mihan-property-desk/` with `$0` infrastructure cost, zero build step, zero mandatory backend, and identical behavior at `/` and `/mihan-property-desk/`. |
| **2** | **MahaRERA Regulatory Trust & User Privacy** | Zero visual ambiguity between statutory MahaRERA registrations (emerald) and Resale/Unregistered properties (neutral slate — never green); strict consent separation (WhatsApp vs. Terms); public phone masking (`+91 XX*** **XXX`). |
| **3** | **Mobile-First Accessibility (WCAG 2.1 AA)** | Full keyboard navigation, focus trapping in dialogs/drawers, semantic landmarks, skip link, pinch-zoom enabled, `>= 44px` touch targets, and zero horizontal overflow on `390×844` mobile viewports. |
| **4** | **Fast, Offline-Resilient UX** | Instant client-side filtering (`< 5 ms` over 48 listings), offline-safe layered architectural SVG illustrations, `display=swap` webfonts with crisp system fallbacks, and resilient inquiry fallback on flaky cellular connections. |

### 1.3 Stakeholders

| Stakeholder | Role / Interest | Expectations |
| :--- | :--- | :--- |
| **MIHAN Homebuyers & Investors** | IT/SEZ professionals, AIIMS/IIM staff, Nagpur & NRI investors | Accurate MahaRERA IDs, honest resale disclaimers, `₹/sqft` corridor comparison, and fast mobile filtering without login walls. |
| **Relocating Tenants** | MIHAN SEZ employees and medical/academic residents | Quick `Rent` filtering by monthly budget, furnishing, and proximity to Khapri Metro or MIHAN SEZ. |
| **Local Property Owners, Brokers & Builders** | Listing submitters | Fast 3-step free posting with draft auto-save and masked public phone numbers until moderation approval. |
| **Repository Owner / Desk Operator** | `@abhinandanpawar` | Clean modern PropTech aesthetic, single-object `INQUIRY_CONFIG` webhook setup, zero-cost GitHub Pages operations, and clear documentation. |
| **Contributors & Reviewers** | Developers and AI coding agents | Pure UMD-testable JS modules, zero-dependency `node --test` verification, and clear ADRs and data schemas. |

---

## 2. Architecture Constraints

### 2.1 Technical Constraints

| Constraint | Description & Rationale |
| :--- | :--- |
| **GitHub Pages Project Subpath** | Production URL is `https://abhinandanpawar.github.io/mihan-property-desk/`. All internal references (`styles.css`, `./data/properties.json`, `assets/images/*.svg`, `js/*.js`) must use relative paths; `404.html` must link to `/mihan-property-desk/`. |
| **Zero Build Toolchain** | No `package.json`, no `node_modules`, no bundler (Vite/Webpack), no transpiler (TypeScript/Babel), and no CSS preprocessor. Files in the repo are the exact files served to browsers. |
| **Vanilla Web Standards & UMD Modules** | Standards-mode HTML5, vanilla CSS3 custom properties, and UMD-wrapped vanilla JS (`js/catalog-engine.js`, `js/inquiry-service.js`, `js/post-property-engine.js`) so scripts load via `<script src="...">` in browsers and run natively in Node.js 20+ (`node --test`). |
| **Zero Mandatory Backend** | No database or application server is required. Lead submission degrades cleanly from HTTPS JSON webhook to static-local confirmation or pre-filled `mailto:` fallback; user state lives in URL query strings and `localStorage`. |
| **Offline-Safe Local Assets** | All property imagery must be self-contained SVG files under `assets/images/*.svg` to eliminate external image CDN failures. |

### 2.2 Domain & Regulatory Constraints

| Constraint | Description & Rationale |
| :--- | :--- |
| **MahaRERA Badge Policy** | Emerald verification styling is permitted **only** when `mahareraRegistered === true` and `reraId` is non-empty. Resale/unregistered listings must use neutral slate styling and display an explicit independent title-verification disclaimer ([ADR-0002](../adr/0002-maharera-verification-and-resale-badge-policy.md)). |
| **Indian Mobile Number Validation** | Both Inquiry Modal and Post Property Wizard enforce 10-digit Indian mobile numbers starting with `6–9` (`^[6-9]\d{9}$`), normalizing optional `+91`/`91` prefixes. |
| **Consent Separation** | Marketing/WhatsApp updates (`whatsappConsent`) must remain an independent optional checkbox separate from mandatory Terms & Privacy Policy acceptance (`termsAccepted`). |
| **Zero PII in Repository** | Static JSON (`data/properties.json`) and seeded review queue data (`SEED_QUEUE`) must contain zero real personal phone numbers or personal emails. |

---

## 3. Context and Scope

### 3.1 Business Context

MIHAN Property Desk connects **property seekers** (buyers, investors, tenants) and **property listers** (owners, brokers, builders) with curated MIHAN, Nagpur listings and the MIHAN Property Desk advisory workflow, while routing statutory verification directly to the official **MahaRERA** government portal.

### 3.2 Technical Context

```mermaid
flowchart LR
    Buyer["Buyer / Tenant<br/>(Desktop or Mobile Browser)"]
    Owner["Property Owner / Broker / Builder<br/>(Desktop or Mobile Browser)"]

    subgraph Browser["Client Browser Runtime"]
        App["MIHAN Property Desk<br/>(Static HTML5 + CSS3 + Vanilla JS)"]
        Storage["Browser localStorage<br/>(Shortlist, Draft, Review Queue)"]
        URLState["Browser History / URL<br/>(?intent, ?type, ?locality, ...)"]
    end

    GHPages["GitHub Pages CDN<br/>/mihan-property-desk/<br/>(HTML, CSS, JS, JSON, SVGs)"]
    Fonts["Google Fonts CDN<br/>(Plus Jakarta Sans & Inter)<br/>Optional / swap fallback"]
    MahaRERA["Official MahaRERA Portal<br/>maharera.maharashtra.gov.in"]
    Webhook["Optional Serverless Webhook<br/>(INQUIRY_CONFIG.endpoint)<br/>Formspree / Web3Forms / Worker"]
    MailClient["User Email Client<br/>(mailto: fallback)<br/>desk@mihanpropertydesk.in"]

    Buyer --> App
    Owner --> App
    App <-->|"HTTPS GET static assets &<br/>./data/properties.json"| GHPages
    App -.->|"Optional CSS webfonts<br/>(display=swap)"| Fonts
    App <-->|"Read / Write JSON"| Storage
    App <-->|"replaceState / popstate"| URLState
    Buyer -->|"External verification link<br/>(target=_blank)"| MahaRERA
    App -->|"HTTPS POST JSON +<br/>X-Idempotency-Key"| Webhook
    App -.->|"On network/HTTP error:<br/>pre-filled mailto:"| MailClient
```

### 3.3 External Interfaces

| External System | Protocol / Mechanism | Purpose | Failure Behavior |
| :--- | :--- | :--- | :--- |
| **GitHub Pages CDN** | HTTPS `GET` | Serves `index.html`, `404.html`, `styles.css`, `js/*.js`, `data/properties.json`, `assets/images/*.svg` | Standard browser/CDN caching; `404.html` recovers invalid paths |
| **Google Fonts CDN** | HTTPS `GET` CSS (`display=swap`) | Loads `Plus Jakarta Sans` and `Inter` | Graceful fallback to `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` |
| **MahaRERA Official Portal** | External HTTPS hyperlink (`noopener noreferrer`) | Allows buyers to independently verify `P505...` project IDs | External tab; no runtime dependency on portal availability |
| **Serverless Inquiry Webhook** | HTTPS `POST` JSON (`Accept: application/json`, `X-Idempotency-Key`) | Delivers validated Callback / Site-Visit leads when `INQUIRY_CONFIG.endpoint` is set | Preserves user inputs; offers idempotent **Retry** and pre-filled `mailto:` fallback |
| **User Email Client (`mailto:`)** | `mailto:` URI scheme | Zero-infrastructure fallback when webhook is unreachable | Pre-populates subject and body with full property & contact context |

---

## 4. Solution Strategy

| Challenge | Chosen Strategy | Reference |
| :--- | :--- | :--- |
| **Zero-cost, zero-ops hosting on GitHub Pages** | Pure static HTML5/CSS3/UMD-JS with relative asset paths, `data/properties.json`, and 7 bundled architectural SVGs. | [ADR-0001](../adr/0001-static-github-pages-zero-build.md) |
| **Clean testability without a build step** | Separate pure domain logic (`catalog-engine.js`, `inquiry-service.js`, `post-property-engine.js`) from DOM orchestration (`app.js`) using UMD wrappers executable in both browser and Node.js `node --test`. | [Section 5](#5-building-block-view) |
| **Statutory MahaRERA vs. Resale clarity** | Strict `isMahaReraVerified()` gate controlling emerald vs. neutral slate badges, official MahaRERA portal links, and mandatory resale title-verification disclaimers. | [ADR-0002](../adr/0002-maharera-verification-and-resale-badge-policy.md) |
| **Serverless lead capture with mobile resilience** | Single `INQUIRY_CONFIG` object supporting live JSON webhook + `X-Idempotency-Key` retry, silent honeypot spam short-circuit, static-local receipt mode, and pre-filled `mailto:` fallback. | [ADR-0003](../adr/0003-serverless-inquiry-webhook-with-mailto-fallback.md) |
| **High-completion, privacy-safe property posting** | 3-step guided wizard with automatic `localStorage` draft save/resume, Flat ↔ Plot schema toggle preserving shared fields, `+91 XX*** **XXX` phone masking, and client-side Moderated Review Queue. | [ADR-0004](../adr/0004-client-side-post-property-drafts-and-review-queue.md) |
| **Shareable filtered catalog without backend routing** | Bi-directional URL query string serialization (`history.replaceState` + `popstate`) synced to a normalized filter state object. | [Data Schema](../data-schema.md#2-url-query-parameters-catalog-filter-state) |

---

## 5. Building Block View

### 5.1 Level 1 — Static Application Decomposition

```mermaid
flowchart TB
    subgraph Presentation["Presentation & Entry Shell"]
        Index["index.html<br/>(3 Views, Drawers, Modals, Landmarks)"]
        NotFound["404.html<br/>(Branded Subpath Recovery)"]
        Styles["styles.css<br/>(PropTech Design Tokens & Responsive CSS)"]
    end

    subgraph Controller["UI Orchestration Layer"]
        AppJS["js/app.js<br/>(DOM Controller, Events, Storage, Focus Traps)"]
    end

    subgraph Engines["Pure UMD Domain Engines (Browser + Node)"]
        Catalog["js/catalog-engine.js<br/>(Filter, Sort, URL Sync, ₹/sqft, Relaxation)"]
        Inquiry["js/inquiry-service.js<br/>(INQUIRY_CONFIG, Validation, Webhook, mailto:)"]
        PostProp["js/post-property-engine.js<br/>(Wizard Validation, Masking, Queue Receipts)"]
    end

    subgraph StaticData["Static Data & Offline Assets"]
        PropsJSON["data/properties.json<br/>(48 MIHAN Listings)"]
        SVGs["assets/images/*.svg<br/>(7 Architectural Illustrations)"]
    end

    subgraph Tests["Automated Verification (Node 20+)"]
        TestSuite["tests/*.test.mjs<br/>(11 Unit & Integration Tests)"]
    end

    Index --> Styles
    NotFound --> Styles
    Index --> AppJS
    AppJS --> Catalog
    AppJS --> Inquiry
    AppJS --> PostProp
    AppJS -->|"fetch('./data/properties.json')"| PropsJSON
    AppJS -->|"img src"| SVGs
    TestSuite --> Catalog
    TestSuite --> Inquiry
    TestSuite --> PostProp
    TestSuite --> PropsJSON
```

### 5.2 Level 2 — Module & File Responsibilities

| Component / File | Responsibility | Key Exports / Contents |
| :--- | :--- | :--- |
| **`index.html`** | Standards-mode HTML5 shell with SEO/OG metadata, skip link, sticky header, 3 toggleable views (`Listings`, `Post Property FREE`, `Review Queue`), slide-over **Property Detail Drawer**, **Shortlist Drawer**, **Inquiry & Site-Visit Modal**, **Info Modal** (`MIHAN Guide` / `MahaRERA Info`), and toast region. | Semantic `<header>`, `<nav>`, `<main id="main-content">`, `<footer>`; loads `js/catalog-engine.js`, `js/inquiry-service.js`, `js/post-property-engine.js`, `js/app.js`. |
| **`404.html`** | Branded GitHub Pages fallback page for unknown paths under `/mihan-property-desk/`. | Shares `styles.css` and links back to `/mihan-property-desk/`. |
| **`styles.css`** | Complete PropTech visual design system, responsive grids, popover menus, drawers/modals with `backdrop-filter: blur(4px)`, and accessibility states. | CSS custom properties (`--primary`, `--rera-*`, `--resale-*`, `--pending-*`, `--shadow-*`, `--focus-ring`), `.tabular-nums`, `.sr-only`, `.skip-link`. |
| **`data/properties.json`** | Curated 48-listing MIHAN static catalog (36 Buy, 12 Rent; 41 MahaRERA Verified, 7 Resale/Unregistered). | 28-field schema per listing including `mahareraRegistered`, `reraId`, `resaleDisclaimer`, `landmarks[]`, and `corridorNote`. |
| **`assets/images/*.svg`** | 7 self-contained, layered architectural SVG illustrations (`plot-1.svg`, `plot-2.svg`, `plot-3.svg`, `flat-1.svg`, `flat-2.svg`, `villa-1.svg`, `commercial-1.svg`). | Zero external image dependencies; crisp at all DPIs. |
| **`js/catalog-engine.js`** | Pure UMD module (`window.MihanCatalogEngine`) handling catalog filtering, sorting, live counts, URL query sync, empty-state relaxation, INR/unit-rate formatting, and corridor benchmarks. | `MAHARERA_PORTAL_URL`, `CORRIDOR_BENCHMARKS`, `BUDGET_BANDS`, `isMahaReraVerified`, `calculatePricePerSqft`, `formatIndianCurrency`, `formatUnitRate`, `parseQueryToState`, `serializeStateToQuery`, `filterProperties`, `sortProperties`, `computeTypeCounts`, `computeRelaxationSuggestions`. |
| **`js/inquiry-service.js`** | Pure UMD module (`window.MihanInquiryService`) managing lead validation, `INQUIRY_CONFIG`, webhook delivery, honeypot filtering, `mailto:` fallback, and confirmation receipts. | `INQUIRY_CONFIG`, `CALLBACK_WINDOWS`, `normalizeIndianMobile`, `isValidIndianMobile`, `validateInquiryPayload`, `buildMailtoUrl`, `generateReceiptId`, `submitInquiry`. |
| **`js/post-property-engine.js`** | Pure UMD module (`window.MihanPostPropertyEngine`) managing 3-step wizard defaults, dynamic Flat vs. Plot validation, phone masking, and Review Queue submission formatting. | `DRAFT_STORAGE_KEY`, `QUEUE_STORAGE_KEY`, `SEED_QUEUE`, `createDefaultWizardData`, `maskIndianPhone`, `validateWizardStep1`, `validateWizardStep2`, `generateListingRefId`, `buildReviewQueueSubmission`. |
| **`js/app.js`** | Browser-only IIFE UI controller wiring DOM events, view switching, catalog rendering, URL history sync, `localStorage` persistence, dialog focus traps, and toast notifications. | Manages `mihan_property_desk_shortlist_v1`, `mihan_property_desk_draft_v1`, `mihan_property_desk_queue_v1`, and `escapeHtml()` output sanitization. |
| **`tests/*.test.mjs`** | Zero-dependency Node.js test suite (`node --test tests/*.test.mjs`). | 11 automated tests across `catalog-engine.test.mjs` (5), `inquiry-service.test.mjs` (3), and `post-property-engine.test.mjs` (3). |

---

## 6. Runtime View

### 6.1 Scenario 1: Catalog Discovery, Multi-Facet Filtering, URL Sync & Empty-State Recovery

```mermaid
sequenceDiagram
    actor User
    participant App as js/app.js
    participant Engine as js/catalog-engine.js
    participant History as window.history
    participant Data as ./data/properties.json

    User->>App: Open /mihan-property-desk/?type=flats&rera=1
    App->>Engine: parseQueryToState(window.location.search)
    Engine-->>App: normalized state
    App->>Data: fetch('./data/properties.json', { cache: 'no-store' })
    Data-->>App: 48 property listings
    App->>Engine: computeTypeCounts(catalog, state)
    App->>Engine: filterProperties(catalog, state) & sortProperties()
    Engine-->>App: filtered & sorted listings
    App-->>User: Render property cards, active filter chips & tab counts

    User->>App: Apply restrictive Budget + Locality + BHK filter
    App->>Engine: normalizeState(patch)
    App->>Engine: serializeStateToQuery(state)
    App->>History: replaceState(null, '', pathname + query)
    App->>Engine: filterProperties(catalog, state)
    Engine-->>App: [] (0 matches)
    App->>Engine: computeRelaxationSuggestions(catalog, state)
    Engine-->>App: Top 3 ranked patches (by match count)
    App-->>User: Render Empty-State Recovery Panel with one-click relaxation buttons
```

### 6.2 Scenario 2: Property Detail & MahaRERA / Resale Verification Drawer

```mermaid
sequenceDiagram
    actor User
    participant App as js/app.js
    participant Engine as js/catalog-engine.js
    participant Drawer as Property Detail Drawer
    participant RERA as Official MahaRERA Portal

    User->>App: Click "Details" on property card
    App->>Engine: isMahaReraVerified(item)
    App->>Engine: formatPrice(item) & formatUnitRate(priceInr, areaSqFt, intent)
    alt MahaRERA Verified (mahareraRegistered && reraId)
        App->>Drawer: Render emerald MahaRERA Verified badge + reraId + official portal link
    else Resale / Unregistered
        App->>Drawer: Render neutral slate badge (never green) + resaleDisclaimer callout
    end
    App->>Drawer: Render hero SVG, key facts, corridor benchmarks, landmark distances & sticky CTA bar
    App->>Drawer: Open dialog, lock body scroll, enable Tab focus trap
    User->>RERA: (Optional) Click "Verify on MahaRERA Portal" (new tab)
    User->>Drawer: Press Escape or click Close
    Drawer-->>App: Close drawer & restore focus to triggering card button
```

### 6.3 Scenario 3: Inquiry & Site-Visit Submission (Webhook + Retry + `mailto:` Fallback)

```mermaid
sequenceDiagram
    actor User
    participant Modal as Inquiry Modal (js/app.js)
    participant Service as js/inquiry-service.js
    participant Webhook as INQUIRY_CONFIG.endpoint
    participant Mail as mailto: Fallback

    User->>Modal: Click "Site Visit" or "Contact" (or Header "Request Callback")
    Modal-->>User: Open dialog pre-filled with property context & intent toggle (focus trapped)
    User->>Modal: Fill Name, +91 Mobile, Callback Window, WhatsApp opt-in, Terms consent & Submit
    Modal->>Modal: Generate/reuse clientRequestId
    Modal->>Service: submitInquiry(payload)
    Service->>Service: validateInquiryPayload(payload)
    alt Invalid input
        Service-->>Modal: { ok: false, status: 400, fieldErrors }
        Modal-->>User: Highlight invalid fields & focus first error
    else Honeypot populated (companyWebsite !== '')
        Service-->>Modal: { ok: true, receipt (deliveryMode: 'honeypot') }
        Modal-->>User: Show confirmation receipt silently (no network call)
    else endpoint is empty ('')
        Service-->>Modal: { ok: true, receipt (MPD-YYYYMMDD-XXXXXX, deliveryMode: 'static-local') }
        Modal-->>User: Display timestamped confirmation receipt
    else endpoint configured
        Service->>Webhook: POST JSON + X-Idempotency-Key: clientRequestId (timeoutMs)
        alt HTTP 200 OK
            Webhook-->>Service: JSON response
            Service-->>Modal: { ok: true, receipt }
            Modal->>Modal: Reset clientRequestId
            Modal-->>User: Display confirmation receipt
        else Network error / Timeout / Non-2xx
            Webhook-->>Service: Error / AbortError
            Service->>Service: buildMailtoUrl(normalized, config)
            Service-->>Modal: { ok: false, error, mailtoUrl }
            Modal-->>User: Preserve inputs + show Retry (same clientRequestId) & "Send via Email"
            User->>Mail: (Optional) Click "Send via Email"
        end
    end
```

### 6.4 Scenario 4: Post Property FREE 3-Step Wizard, Draft Recovery & Review Queue

```mermaid
sequenceDiagram
    actor Owner as Property Owner / Broker / Builder
    participant App as js/app.js
    participant Wizard as js/post-property-engine.js
    participant LS as browser localStorage

    Owner->>App: Navigate to "Post Property FREE"
    App->>LS: getItem('mihan_property_desk_draft_v1')
    alt Existing draft found
        LS-->>App: { step, data, updatedAt }
        App-->>Owner: Show "Resume Draft / Start Fresh" banner
    end

    Owner->>App: Complete Step 1 (Role, Intent, Name, +91 Phone, WhatsApp)
    App->>Wizard: validateWizardStep1(formData)
    App->>LS: setItem('mihan_property_desk_draft_v1', draftPayload)
    App-->>Owner: Advance to Step 2 & update Live Listing Preview

    Owner->>App: Toggle Property Type (Flat <-> Plot)
    App->>App: Switch schema fields while preserving sector, expectedPrice & description
    Owner->>App: Complete Step 2 & click Continue
    App->>Wizard: validateWizardStep2(formData)
    App-->>Owner: Render Step 3 Review Summary + masked phone preview (+91 XX*** **XXX)

    Owner->>App: Click Submit Listing
    App->>Wizard: buildReviewQueueSubmission(formData)
    Wizard->>Wizard: maskIndianPhone() & generateListingRefId() -> MPD-YYYY-XXXX
    Wizard-->>App: ReviewQueueItem (status: 'Pending Review', maskedPhone)
    App->>LS: Prepend to 'mihan_property_desk_queue_v1'
    App->>LS: removeItem('mihan_property_desk_draft_v1')
    App-->>Owner: Show MPD-YYYY-XXXX receipt & updated Review Queue count
```

---

## 7. Deployment View

```mermaid
flowchart TB
    subgraph GitHub["GitHub Infrastructure"]
        Repo["Repository: abhinandanpawar/mihan-property-desk<br/>Branch: main (root /)"]
        Pages["GitHub Pages Static CDN<br/>https://abhinandanpawar.github.io/mihan-property-desk/"]
        Repo -->|"Automatic static publish<br/>(zero build step)"| Pages
    end

    subgraph Clients["End-User Devices"]
        Desktop["Desktop Browser<br/>(1280x800 / 1440x900)"]
        Mobile["Mobile Browser<br/>(390x844+)"]
    end

    subgraph LocalDev["Developer / CI Workstation"]
        PyHTTP["Local Static HTTP Server<br/>python3 -m http.server<br/>(/ or /mihan-property-desk/)"]
        NodeTest["Node.js 20+ Test Runner<br/>node --test tests/*.test.mjs"]
        PW["Optional Playwright / Headless Chrome<br/>Visual & E2E Checks"]
    end

    Pages -->|"HTTPS Static Assets + 404.html"| Desktop
    Pages -->|"HTTPS Static Assets + 404.html"| Mobile
    PyHTTP --> PW
```

### Deployment Environment Details
- **Production Hosting**: GitHub Pages serving the `main` branch root under `/mihan-property-desk/`. No build artifact directory (`dist/` or `build/`) is used.
- **Subpath Routing & 404 Handling**: GitHub Pages automatically serves `404.html` on missing paths. `404.html` loads `styles.css` and provides a recovery link to `/mihan-property-desk/`.
- **Local Development**: Served over HTTP (`python3 -m http.server`) so `fetch('./data/properties.json')` succeeds without browser `file://` CORS restrictions. See [Deployment and Operations Guide](../deployment-and-operations.md) for subpath simulation.
- **Automated Testing**: `node --test tests/*.test.mjs` runs directly against the UMD modules and `data/properties.json` with Node.js 20+ and zero third-party packages.

---

## 8. Cross-cutting Concepts

### 8.1 Visual Design System & Typography
- **Color Palette**: Airy light slate canvas (`#F8FAFC`), crisp elevated white surfaces (`#FFFFFF`), deep slate primary ink (`#0F172A`), secondary slate (`#475569`), muted slate (`#64748B`), and deep teal primary accent (`#0F766E` / `#115E59` hover / `#134E4A` active / `#F0FDFA` soft tint).
- **Semantic Status Colors**:
  - MahaRERA Verified: Emerald (`#ECFDF5` bg, `#A7F3D0` border, `#065F46` text)
  - Resale / Unregistered: Neutral Slate (`#F1F5F9` bg, `#CBD5E1` border, `#334155` text — strictly never green)
  - Pending Review: Amber (`#FFFBEB` bg, `#FDE68A` border, `#92400E` text)
  - Shortlist Active: Rose (`#E11D48`)
  - Validation / Error: Red (`#DC2626` ink, `#FEF2F2` bg, `#FECACA` border)
- **Typography**: `Plus Jakarta Sans` (display/headings) and `Inter` (body) loaded via Google Fonts with `display=swap` and clean system fallbacks. `.tabular-nums` (`font-variant-numeric: tabular-nums`) aligns prices, `₹/sqft` rates, distances, counts, phone numbers, and reference IDs.

### 8.2 Accessibility (WCAG 2.1 AA)
- **Semantic Landmarks & Skip Link**: `<header>`, `<nav>`, `<main id="main-content" tabindex="-1">`, `<footer>`, plus a `.skip-link` visible on keyboard focus.
- **Zoom & Touch Ergonomics**: `<meta name="viewport" content="width=device-width, initial-scale=1" />` (pinch-zoom never blocked) and `>= 44px` minimum touch targets.
- **Dialog & Drawer Focus Management**: All modals and slide-over drawers use `role="dialog" aria-modal="true"`, trap `Tab` / `Shift+Tab` focus across `FOCUSABLE_SELECTOR`, dismiss on `Escape` or backdrop click, lock body scroll (`body.modal-open`), and restore focus to the triggering element on close.
- **Screen-Reader Feedback**: `aria-live="polite"` on results headings, receipts, draft status pill, queue lists, and toasts; `role="alert"` and `aria-invalid="true"` + `aria-describedby` on form field errors.

### 8.3 Privacy, Security & Spam Protection
- **Phone Number Masking**: `maskIndianPhone()` formats all Review Queue numbers as `+91 XX*** **XXX` before storing or rendering.
- **XSS Prevention**: All dynamic HTML template interpolations in `js/app.js` sanitize strings through `escapeHtml()`.
- **External Link Safety**: All `target="_blank"` links (MahaRERA portal) include `rel="noopener noreferrer"`.
- **Honeypot Spam Guard**: Hidden `companyWebsite` field (`tabindex="-1"`, `aria-hidden="true"`) silently short-circuits automated form bots.

### 8.4 State Management & URL Serialization
- **Catalog State**: Single normalized state object in `js/app.js` synchronized to URL query parameters via `history.replaceState` and restored via `popstate` (omitting defaults for clean URLs).
- **Persistent Client State**: Three versioned `localStorage` keys (`mihan_property_desk_shortlist_v1`, `mihan_property_desk_draft_v1`, `mihan_property_desk_queue_v1`), all wrapped in `try/catch` for private-browsing resilience.

### 8.5 Error Handling & Graceful Degradation
- **Network / Timeout Failures**: Inquiry webhook uses `AbortController` (`timeoutMs: 10000`), preserves all form values, supports idempotent retry (`X-Idempotency-Key`), and offers a pre-filled `mailto:` link.
- **Malformed URL Parameters**: `parseQueryToState()` + `normalizeState()` safely ignore invalid enum values or unknown query parameters.
- **Over-Constrained Searches**: `computeRelaxationSuggestions()` prevents dead ends by computing up to 3 single-click filter relaxations ranked by resulting listing count.

---

## 9. Architecture Decisions

| ADR | Decision Summary | Status |
| :--- | :--- | :--- |
| [ADR-0001](../adr/0001-static-github-pages-zero-build.md) | 100% static GitHub Pages architecture with zero build step, UMD vanilla JS modules, relative asset paths, and bundled architectural SVGs | Accepted |
| [ADR-0002](../adr/0002-maharera-verification-and-resale-badge-policy.md) | Strict emerald MahaRERA Verified vs. neutral slate Resale/Unregistered badge policy, official portal link, and resale title-verification disclaimer | Accepted |
| [ADR-0003](../adr/0003-serverless-inquiry-webhook-with-mailto-fallback.md) | Configurable `INQUIRY_CONFIG` serverless webhook with `clientRequestId` retry, honeypot spam guard, static-local mode, and pre-filled `mailto:` fallback | Accepted |
| [ADR-0004](../adr/0004-client-side-post-property-drafts-and-review-queue.md) | Client-side 3-step Post Property FREE wizard with `localStorage` draft recovery, Flat/Plot shared-field preservation, phone masking, and local Review Queue | Accepted |

---

## 10. Quality Requirements

### 10.1 Quality Tree

```text
Quality
├── Portability & Deployability
│   ├── Zero-build GitHub Pages compatibility (/mihan-property-desk/)
│   └── Identical behavior at / and /mihan-property-desk/
├── Trust & Compliance
│   ├── Zero green badges on unregistered/resale listings
│   ├── Direct official MahaRERA verification links
│   └── Masked owner phone numbers (+91 XX*** **XXX) in public queue
├── Usability & Accessibility
│   ├── Keyboard-only operation & dialog focus trapping
│   ├── Zero horizontal overflow on 390x844 mobile & 1440x900 desktop
│   └── Zero lost user inputs on inquiry network failure or wizard reload
└── Reliability & Performance
    ├── Offline-safe SVG assets & graceful webfont fallback
    └── Sub-10ms in-memory catalog filtering & sorting
```

### 10.2 Concrete Quality Scenarios

| ID | Quality Attribute | Scenario | Verification Method |
| :--- | :--- | :--- | :--- |
| **QS-1** | **Subpath Portability** | Serving the repository under `/mihan-property-desk/` loads `styles.css`, `js/*.js`, `data/properties.json`, and all 7 SVGs with HTTP `200` and zero console errors. | Local subpath HTTP server + Playwright network check |
| **QS-2** | **Regulatory Trust** | Filtering by `RERA Verified Only` returns only listings where `mahareraRegistered === true` and `reraId` is non-empty; every resale card renders `.badge-resale` (slate) and shows `resaleDisclaimer` in the Detail Drawer. | `tests/catalog-engine.test.mjs` + visual inspection |
| **QS-3** | **Inquiry Resilience** | When `INQUIRY_CONFIG.endpoint` returns HTTP `500` or times out after `10000 ms`, all entered inquiry fields remain populated, retrying sends the identical `clientRequestId` in `X-Idempotency-Key`, and the `mailto:` link contains pre-filled property & contact data. | `tests/inquiry-service.test.mjs` |
| **QS-4** | **Draft & Schema Integrity** | In the Post Property wizard, switching from `Flat` to `Plot` preserves `sector`, `expectedPrice`, and `description`; reloading the page restores the saved draft from `mihan_property_desk_draft_v1`; submitting masks the phone as `+91 XX*** **XXX`. | `tests/post-property-engine.test.mjs` + Playwright E2E |
| **QS-5** | **Responsive Accessibility** | At `390×844` (mobile) and `1440×900` (desktop), `scrollWidth <= innerWidth`, interactive controls meet `>= 44px` touch size, and opening/closing dialogs traps and restores keyboard focus. | Playwright viewport & keyboard checks |

---

## 11. Risks and Technical Debt

| Risk / Debt Item | Impact | Likelihood | Mitigation Path |
| :--- | :--- | :--- | :--- |
| **Static JSON Catalog Scaling Ceiling** | Fetching and filtering a single `data/properties.json` file degrades once listings grow beyond ~500–1,000 entries. | Medium (long-term) | Keep v1 focused on curated MIHAN inventory; in future phases, split JSON by intent/locality or introduce a lightweight static search index / serverless API with pagination. |
| **Client-Only Review Queue Moderation** | Submissions saved in `mihan_property_desk_queue_v1` exist only in the submitter's browser and do not reach a central moderator. | High (known v1 limitation) | Clearly communicate local demo queue behavior in UI/docs; connect a Phase 2 serverless submission webhook (mirroring `INQUIRY_CONFIG`) to forward submissions to a moderation inbox before promoting verified entries into `data/properties.json`. |
| **Manual MahaRERA Data Freshness** | Static `reraId` and `possession` fields in `data/properties.json` can drift from live MahaRERA project extensions or status changes. | Medium | Link every verified listing directly to the official MahaRERA project search portal for real-time buyer verification; add a `lastVerifiedAt` audit field in Phase 3. |
| **External Google Fonts Dependency** | Blocked or slow connections to `fonts.googleapis.com` could delay custom font rendering. | Low | `display=swap` plus clean system UI fallbacks (`system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`) prevent invisible text (FOIT) and layout breaks. |
| **Unconfigured Inquiry Webhook** | Leaving `INQUIRY_CONFIG.endpoint` blank in production means leads are confirmed locally in the browser rather than delivered to the desk. | Medium | Documented prominently in `README.md` and [Deployment and Operations](../deployment-and-operations.md#2-configuring-inquiry_config) with a pre-release checklist item. |

---

## 12. Glossary

| Term | Definition |
| :--- | :--- |
| **MIHAN** | **Multi-modal International Cargo Hub and Airport at Nagpur** — a major Special Economic Zone (SEZ) and logistics/IT/residential development corridor in south Nagpur, Maharashtra. |
| **SEZ (MIHAN SEZ)** | Special Economic Zone inside MIHAN housing major IT and aerospace employers (TCS, Infosys, HCLTech, Tech Mahindra, Dassault Reliance Aerospace). |
| **Wardha Road Corridor** | Primary arterial highway (NH-44) connecting central Nagpur to Dr. Babasaheb Ambedkar International Airport, Chinchbhavan, Khapri, MIHAN SEZ, and Jamtha. |
| **Khapri / Khapri Metro** | Key MIHAN residential node and terminal station on the Nagpur Metro Orange Line, providing direct metro transit to central Nagpur. |
| **Jamtha** | Rapidly growing plotted-development and township micro-market south of MIHAN along Wardha Road, near VCA Stadium and NCI Nagpur. |
| **Chinchbhavan** | Established residential and mixed-use corridor between Nagpur Airport and MIHAN along Wardha Road. |
| **AIIMS Nagpur / IIM Nagpur** | Premier national medical and management institutes located within MIHAN that drive end-user housing and rental demand. |
| **MahaRERA** | **Maharashtra Real Estate Regulatory Authority** — statutory body regulating real estate projects in Maharashtra; Nagpur district project registrations carry `P505...` IDs. |
| **Resale / Unregistered** | Individual resale flats, plots, or small layouts not covered by an active MahaRERA project registration; always styled in neutral slate (never green) with an independent title-verification disclaimer. |
| **NMRDA / RL Sanction** | **Nagpur Metropolitan Region Development Authority** layout sanction / **Release Letter (RL)** — local urban planning approvals commonly verified for plotted developments around MIHAN. |
| **7/12 Extract (Satbara)** | Official Maharashtra land revenue record establishing land ownership, survey number, and encumbrances; essential due diligence for resale plots. |
| **Carpet Area** | Net usable floor area within the walls of a flat (as mandated by RERA), measured in sq.ft. |
| **Ready to Move** | Completed property available for immediate possession or occupancy (as opposed to `Under Construction`). |
| **₹/sqft** | Unit price rate computed as `Math.round(priceInr / areaSqFt)` (or `₹/sqft/mo` for rental listings) used to compare value against MIHAN corridor benchmarks. |
| **UMD (Universal Module Definition)** | JavaScript module wrapper pattern allowing `js/catalog-engine.js`, `js/inquiry-service.js`, and `js/post-property-engine.js` to run natively via `<script>` tags in browsers and via `require()`/`import` in Node.js tests. |
| **Honeypot Field** | Hidden form input (`companyWebsite`) invisible to human users that catches and silently short-circuits automated spam bots. |
