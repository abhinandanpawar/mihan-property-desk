# Product Overview — MIHAN Property Desk

## 1. Product Vision

**MIHAN Property Desk** is a focused, transparent, zero-friction property discovery and inquiry portal built specifically for **MIHAN (Multi-modal International Cargo Hub and Airport at Nagpur)** and the adjacent **Wardha Road** growth corridor in Nagpur, Maharashtra.

National Indian real estate portals often bury MIHAN buyers under noisy multi-city listings, unverified broker reposts, aggressive phone-gated popups, and unclear MahaRERA status. MIHAN Property Desk solves this by offering:

- **Hyper-local MIHAN intelligence**: Curated listings organized around the 5 primary MIHAN micro-markets (`MIHAN SEZ`, `Khapri`, `Jamtha`, `Chinchbhavan`, `Wardha Road`) with real distance chips to MIHAN landmarks (TCS/Infosys IT Park, AIIMS Nagpur, IIM Nagpur, Khapri Metro Station, Dr. Babasaheb Ambedkar International Airport).
- **Transparent regulatory signals**: Immediate, unambiguous distinction between **MahaRERA Verified** projects (with registration IDs and official portal links) and **Resale / Unregistered** individual properties (with explicit title-verification guidance).
- **Zero-gate browsing & respectful lead capture**: Full catalog exploration, `₹/sqft` benchmarking, URL-shareable filtering, and shortlisting require no login or phone number. Contact details are only requested when a user explicitly clicks `Request Callback`, `Site Visit`, `Contact`, or submits a listing via `Post Property FREE`.

---

## 2. Target Personas

### Persona A: MIHAN SEZ / Institutional Professional (End-User Buyer)
- **Profile**: IT engineer (TCS, Infosys, HCLTech, Tech Mahindra), doctor/faculty at AIIMS Nagpur, or staff at IIM Nagpur looking for a 2–3 BHK flat or villa within 10–15 minutes of work.
- **Primary Goals**: Filter by `Buy` + `Flats`/`Villas`, verify MahaRERA registration, compare `₹/sqft` against corridor benchmarks (`₹4,591/sqft` average for flats), shortlist 3–4 options, and book a weekend site visit.
- **Pain Points**: Unverified project claims, hidden pricing, slow bloated portals on mobile data.

### Persona B: Relocating Renter (Tenant)
- **Profile**: Newly relocated MIHAN SEZ employee or AIIMS resident seeking a semi-furnished or furnished 1–3 BHK rental near Khapri Metro or MIHAN SEZ.
- **Primary Goals**: Switch intent to `Rent`, filter by monthly budget band (`Under ₹15K/mo` to `₹40K/mo`) and furnishing status, and request a quick callback during an evening window.
- **Pain Points**: Outdated rental availability, forced account creation, spam calls on WhatsApp without consent.

### Persona C: Nagpur Plot & Corridor Investor
- **Profile**: Local Nagpur or NRI investor targeting NMRDA-sanctioned / RL plots in Khapri, Jamtha, Chinchbhavan, or MIHAN SEZ, or commercial spaces along Wardha Road.
- **Primary Goals**: Compare plot sizes, road widths, facing, freehold status, and price per sq.ft. against MIHAN plot benchmarks (`₹35.4 Lac – ₹1.38 Cr`), and verify whether a resale plot requires independent 7/12 and RL due diligence.
- **Pain Points**: Confusing resale plots with RERA-registered townships, missing road-width or sanction details.

### Persona D: Local Property Owner / Broker / Builder (Lister)
- **Profile**: Individual MIHAN flat/plot owner, local broker, or developer looking to list a property without paying upfront portal subscription fees.
- **Primary Goals**: Post a Flat or Plot in under 3 minutes via `Post Property FREE`, save progress automatically if interrupted, and keep their personal mobile number masked publicly (`+91 XX*** **XXX`) until verified.
- **Pain Points**: Complex multi-page forms that lose state on refresh, immediate public exposure of personal phone numbers to spam callers.

---

## 3. Core User Journeys

| # | Journey | Key Capabilities | Target Outcome |
| :--- | :--- | :--- | :--- |
| **J1** | **Discover & Filter MIHAN Listings** | Buy/Rent toggle, keyword search, property-type tabs with live counts, Locality/Budget/BHK/Possession/More Filters popovers, sorting, URL query sync, empty-state relaxation suggestions | User narrows 48 listings to a relevant set in < 30 seconds and can share the exact filtered URL |
| **J2** | **Verify & Compare Listing Details** | Property card `₹/sqft` pill, MahaRERA vs. Resale badge, slide-over Property Detail Drawer, corridor benchmarks, landmark distances, official MahaRERA link or resale disclaimer, Shortlist Drawer | User validates compliance and pricing before committing to a call or visit |
| **J3** | **Request Callback or Book Site Visit** | Accessible Inquiry & Site-Visit Modal pre-filled with property context, `+91` mobile validation, callback window picker, separate WhatsApp opt-in, required Terms consent, webhook + `mailto:` fallback | User receives an immediate timestamped confirmation receipt (`MPD-YYYYMMDD-XXXXXX`) with zero lost inputs on network errors |
| **J4** | **Post Property FREE & Track Review** | 3-step guided wizard (`Role & Contact → Property Details → Review & Submit`), automatic `localStorage` draft saving + Resume Draft banner, Flat vs. Plot dynamic schema, sticky Live Preview, Moderated Review Queue | Owner submits a structured listing without losing progress and sees masked contact details (`+91 XX*** **XXX`) with an `MPD-YYYY-XXXX` receipt |

---

## 4. Explicit Non-Goals (v1 Static Release)

To preserve zero-cost hosting, fast load times, and operational simplicity on GitHub Pages, the following are **explicitly out of scope for v1**:

- **No user authentication or account wall**: Browsing, shortlisting, inquiring, and posting drafts require no sign-up or password.
- **No heavy SPA framework or build toolchain**: No React/Next.js/Vue/Angular migration or Node build pipeline in v1.
- **No mandatory paid backend or database**: Inquiries use a configurable static webhook (`INQUIRY_CONFIG`) with local confirmation and `mailto:` fallback; drafts, shortlists, and the demo moderation queue persist in browser `localStorage`.
- **No online payment gateway or booking-amount collection**: MIHAN Property Desk is an information and lead-facilitation desk, not an escrow or transaction processor.
- **No multi-city expansion**: Catalog taxonomy, localities, benchmarks, and landmark distances remain strictly focused on MIHAN & Wardha Road, Nagpur.
- **No live MahaRERA API scraping**: Verification links route buyers directly to the official MahaRERA portal rather than scraping government endpoints.

---

## 5. Phased Roadmap

### Phase 1 — Static Foundation & Core Experience (Current Target — PR #9)
- 48-listing curated MIHAN JSON catalog (`data/properties.json`) with offline-safe architectural SVGs.
- Multi-facet URL-synced filtering, empty-state recovery, and `localStorage` shortlist.
- Strict MahaRERA vs. Resale badge policy and slide-over Property Detail Drawer.
- Accessible Inquiry & Site-Visit Modal with configurable webhook (`INQUIRY_CONFIG`) and `mailto:` fallback.
- 3-step `Post Property FREE` wizard with `localStorage` draft recovery and local Moderated Review Queue.
- Automated Node test suite (`node --test tests/*.test.mjs`) and GitHub Pages `/mihan-property-desk/` compatibility.

### Phase 2 — Operational Lead Routing & Moderation Workflow
- Connect `INQUIRY_CONFIG.endpoint` to a production HTTPS webhook (Formspree, Web3Forms, or Cloudflare Worker) routing leads to the MIHAN desk CRM/email.
- Add optional serverless submission endpoint for `Post Property FREE` so owner submissions reach a real moderation inbox before being promoted into `data/properties.json` via PR.
- Introduce GitHub Actions CI workflow to run `node --test tests/*.test.mjs`, JSON schema validation, and link/accessibility checks on every pull request.

### Phase 3 — Enhanced Discovery & Decision Tools
- Side-by-side Shortlist comparison view (comparing `₹/sqft`, MahaRERA status, possession, and landmark distances).
- Interactive MIHAN corridor map / proximity explorer (progressive enhancement without breaking static hosting).
- EMI & Nagpur stamp-duty / registration estimator inside the Property Detail Drawer.
- Periodic MahaRERA data freshness metadata (`lastVerifiedAt`) per listing.
