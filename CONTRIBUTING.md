# Contributing to MIHAN Property Desk

Thank you for contributing to **MIHAN Property Desk**. This guide defines the engineering, UI/UX, regulatory compliance, accessibility, testing, and documentation standards for the repository.

> **Repository Note:** Application code (`index.html`, `404.html`, `styles.css`, `data/properties.json`, `js/*.js`, `tests/*.test.mjs`) is being consolidated in PR #9. Keep all contributions aligned with the zero-build static architecture documented in [docs/architecture/arc42.md](docs/architecture/arc42.md).

---

## 1. Core Architectural Rules

Before opening a Pull Request, ensure your changes preserve these non-negotiable constraints:

1. **100% Static & Zero Build Step**: Do not introduce bundlers (Webpack, Vite, Parcel), SPA frameworks, CSS preprocessors, or mandatory `npm install` build pipelines. Everything must run directly in modern browsers from GitHub Pages.
2. **Subpath-Safe Relative Paths**: The production site is hosted at `https://abhinandanpawar.github.io/mihan-property-desk/`. Always use relative paths (`styles.css`, `./data/properties.json`, `assets/images/flat-1.svg`, `js/app.js`) so the site works at both `/` and `/mihan-property-desk/`. The only intentional `/mihan-property-desk/` root-relative link is the recovery link inside `404.html`.
3. **UMD-Compatible Pure Logic Modules**: Business logic in `js/catalog-engine.js`, `js/inquiry-service.js`, and `js/post-property-engine.js` must remain DOM-free and use the UMD wrapper pattern so each module works both via `<script src="...">` in the browser and via Node.js `node --test`.
4. **No Real PII in Repository Data**: `data/properties.json` and `SEED_QUEUE` in `js/post-property-engine.js` must never contain real personal phone numbers, personal emails, or unmasked seller contact information.

---

## 2. UI/UX & Visual Design System Standards

MIHAN Property Desk uses a clean, airy **modern PropTech** aesthetic established through owner review feedback:

| Token / Aspect | Standard |
| :--- | :--- |
| **Canvas & Surfaces** | Light slate canvas (`#F8FAFC`), elevated white cards (`#FFFFFF`), muted slate surfaces (`#F1F5F9`) |
| **Typography Ink** | Deep slate primary ink (`#0F172A`), secondary slate (`#475569`), muted slate (`#64748B`) |
| **Primary Accent** | Deep teal (`#0F766E` default, `#115E59` hover, `#134E4A` active, `#F0FDFA` soft tint) |
| **Font Stack** | `Plus Jakarta Sans` (headings/display) + `Inter` (body) with `display=swap` and system UI fallbacks |
| **Numeric Alignment** | Apply `.tabular-nums` (`font-variant-numeric: tabular-nums`) to all prices, `₹/sqft` rates, counts, distances, phone numbers, and reference IDs |
| **Borders & Elevation** | Hairline borders (`rgba(15, 23, 42, 0.08)` / `0.13`) and layered soft shadows (`--shadow-sm` to `--shadow-xl`) |
| **Illustrations** | Offline-safe layered architectural SVGs in `assets/images/*.svg`; avoid external stock image hotlinks |
| **Controls** | Use compact popover filters, tactile pill/chip selectors, and backdrop-blurred drawers/modals (`backdrop-filter: blur(4px)`) |

---

## 3. MahaRERA & Regulatory Compliance Rules

Every contributor modifying catalog data, badges, or detail views must follow [ADR-0002](docs/adr/0002-maharera-verification-and-resale-badge-policy.md):

- **Emerald badge (`--rera-bg: #ECFDF5`, `--rera-text: #065F46`)** is strictly reserved for listings where `mahareraRegistered === true` **and** `reraId` is a non-empty string.
- **Neutral slate badge (`--resale-bg: #F1F5F9`, `--resale-text: #334155`)** must be used for all `Resale / Unregistered` listings. **Never** style an unregistered or resale listing in green.
- Verified listings in the Property Detail Drawer must link to the official MahaRERA project search portal (`https://maharera.maharashtra.gov.in/projects-search-result`) with `target="_blank" rel="noopener noreferrer"`.
- Unregistered / resale listings must display the independent title-verification disclaimer (`resaleDisclaimer`).
- **Consent separation**: Marketing/WhatsApp opt-in checkboxes must remain separate from the required Terms & Privacy Policy consent checkbox.

---

## 4. Accessibility Standards (WCAG 2.1 AA)

- **Landmarks & Skip Link**: Maintain `<header>`, `<nav>`, `<main id="main-content" tabindex="-1">`, and `<footer>` landmarks along with the visible-on-focus `.skip-link`.
- **Viewport & Zoom**: Keep `<meta name="viewport" content="width=device-width, initial-scale=1" />`—never disable pinch-zoom (`user-scalable=no` or `maximum-scale=1`).
- **Touch Targets**: All interactive buttons, chips, links, and checkboxes must meet `>= 44px` minimum touch-target size on mobile viewports.
- **Keyboard & Focus Management**:
  - Preserve `:focus-visible` focus rings (`--focus-ring`) on all interactive elements.
  - All drawers and modals (`role="dialog" aria-modal="true"`) must trap `Tab`/`Shift+Tab` focus, close on `Escape`, and restore focus to the triggering element on close.
- **Live Regions & Form Validation**: Use `role="alert"` for field validation errors, `aria-invalid="true"` + `aria-describedby` on invalid inputs, and `aria-live="polite"` for results headings, draft save indicators, receipts, and toasts.

---

## 5. Testing & Verification Expectations

### Unit & Logic Tests
Run the built-in Node test runner (Node 20+, zero dependencies):

```bash
node --test tests/*.test.mjs
```

- Add or update unit tests in `tests/` whenever you change filtering, URL serialization, `₹/sqft` formatting, inquiry validation, webhook/fallback behavior, wizard validation, or phone masking.
- Never weaken or remove existing baseline test assertions to mask regressions.

### Visual & Responsive Verification
For any UI/CSS/HTML change, serve the site locally under `/mihan-property-desk/` and verify across:
- **Desktop**: `1440×900` and `1280×800`
- **Mobile**: `390×844`

Confirm:
- Zero console errors, zero uncaught page errors, zero failed local asset requests (`404`).
- Zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
- Interactive flows (filter URL sync, Detail Drawer, Inquiry Modal, Post Property 3-step wizard, `404.html`) operate cleanly.

---

## 6. Documentation Update Rules

Keep documentation synchronized with code changes in the same PR:

| Change Type | Docs to Update |
| :--- | :--- |
| New or modified field in `data/properties.json`, URL query params, `localStorage` keys, or inquiry payload | [docs/data-schema.md](docs/data-schema.md) |
| New module, view, or structural runtime flow | [docs/architecture/arc42.md](docs/architecture/arc42.md) (Sections 5 & 6) |
| Significant architectural or policy decision | Add a new numbered ADR in [docs/adr/](docs/adr/README.md) and link it from `arc42.md` Section 9 |
| Deployment, `INQUIRY_CONFIG`, or test workflow change | [docs/deployment-and-operations.md](docs/deployment-and-operations.md) and [README.md](README.md) |
| Scope, persona, or roadmap change | [docs/product-overview.md](docs/product-overview.md) |

---

## 7. Pull Request Workflow

1. Branch from `main` using a descriptive branch name (e.g., `feat/...`, `fix/...`, `docs/...`).
2. Keep PRs focused—avoid mixing unrelated refactors with feature or documentation changes.
3. Run `node --test tests/*.test.mjs` (when code/tests are present) and validate all relative Markdown links when editing docs.
4. Include a concise summary of changes, verification output, and desktop/mobile screenshots for UI changes in the PR description.
