# Data Schema & Client State Reference

This document defines every data contract used by **MIHAN Property Desk**: the static catalog file (`data/properties.json`), URL query parameters, browser `localStorage` keys, and Inquiry & Post Property submission payloads/receipts.

---

## 1. Property Catalog Schema (`data/properties.json`)

`data/properties.json` is a JSON array of **48 property listing objects** fetched at runtime via `fetch('./data/properties.json', { cache: 'no-store' })`.

### Dataset Distribution (PR #9 Baseline)
- **Total listings:** 48
- **By Intent:** `buy` (36), `rent` (12)
- **By Type:** `plots` (13), `flats` (18), `villas` (8), `commercial` (9)
- **By Locality:** `MIHAN SEZ` (16), `Khapri` (10), `Jamtha` (8), `Chinchbhavan` (7), `Wardha Road` (7)
- **By Regulatory Status:** MahaRERA Verified (`41`), Resale / Unregistered (`7`)

### Field-by-Field Specification (28 Fields)

| Field | Type | Required | Allowed Values / Format | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Unique slug, e.g. `"mihan-plot-001"` | Stable listing identifier used for shortlisting, detail drawer, and inquiry context |
| `intent` | `string` | Yes | `"buy"` \| `"rent"` | Transaction intent |
| `type` | `string` | Yes | `"plots"` \| `"flats"` \| `"villas"` \| `"commercial"` | Primary property category |
| `title` | `string` | Yes | Human-readable title | Card and drawer headline |
| `project` | `string` | Yes | Project or layout name | Township, apartment, or layout name |
| `locality` | `string` | Yes | `"MIHAN SEZ"` \| `"Khapri"` \| `"Jamtha"` \| `"Chinchbhavan"` \| `"Wardha Road"` | Primary MIHAN micro-market used by the Locality filter |
| `subLocality` | `string` | Yes | Display string, e.g. `"Khapri, MIHAN"` | Secondary locality subtitle shown on cards and drawers |
| `priceInr` | `number` | Yes | Positive integer in INR | Total sale price (`buy`) or monthly rent (`rent`) |
| `areaSqFt` | `number` | Yes | Positive number | Area in sq.ft.; used to compute `₹/sqft` or `₹/sqft/mo` |
| `bhk` | `string \| null` | Yes | `"1 RK"` \| `"1 BHK"` \| `"2 BHK"` \| `"3 BHK"` \| `"4+ BHK"` \| `null` | Configuration for flats/villas; `null` for plots and commercial spaces |
| `possession` | `string` | Yes | `"Ready to Move"` \| `"Under Construction"` | Possession status |
| `furnishing` | `string` | Yes | `"Furnished"` \| `"Semi-Furnished"` \| `"Unfurnished"` | Furnishing state |
| `parking` | `boolean` | Yes | `true` \| `false` | Whether dedicated parking / internal access is available |
| `parkingLabel` | `string` | Yes | Display string, e.g. `"Internal 40 ft Road"`, `"1 Covered Car Park"` | Human-readable parking or road-access summary |
| `reraStatus` | `string` | Yes | `"RERA Verified"` \| `"Resale / Unregistered"` | Display label for compliance status |
| `reraId` | `string \| null` | Yes | MahaRERA ID (e.g. `"P50500048102"`) or `null` | Official registration ID; must be non-empty when `mahareraRegistered` is `true` |
| `mahareraRegistered` | `boolean` | Yes | `true` \| `false` | Governs emerald vs. neutral slate badge rendering (`isMahaReraVerified(item)`) |
| `resaleDisclaimer` | `string \| null` | Yes | Disclaimer copy or `null` | Required independent title-verification notice when `mahareraRegistered` is `false` |
| `facing` | `string` | Yes | e.g. `"East Facing"`, `"North-East"` | Cardinal orientation |
| `roadWidthFt` | `number \| null` | Yes | Positive number (feet) or `null` | Approach / internal road width in feet |
| `ownership` | `string` | Yes | e.g. `"Freehold"`, `"Leasehold"` | Ownership tenure |
| `dimensions` | `string \| null` | Yes | e.g. `"25 X 60 ft"` or `null` | Plot dimensions (populated for plots; `null` otherwise) |
| `highlights` | `string[]` | Yes | Array of short highlight strings | Key property tags indexed by keyword search |
| `image` | `string` | Yes | Relative SVG path under `assets/images/*.svg` | Offline-safe architectural illustration (`plot-1..3.svg`, `flat-1..2.svg`, `villa-1.svg`, `commercial-1.svg`) |
| `listedAt` | `string` | Yes | ISO date `"YYYY-MM-DD"` | Listing date used by `newest` sort |
| `relevance` | `number` | Yes | Numeric score (e.g. `80`–`99`) | Ranking weight used by default `relevance` sort and tie-breaking |
| `landmarks` | `Landmark[]` | Yes | Array of `{ name, chipLabel, distanceKm }` | Nearby MIHAN landmarks rendered as card chips and drawer distance rows |
| `corridorNote` | `string` | Yes | Corridor context note | Micro-market benchmark commentary shown in the Property Detail Drawer |

#### Nested `Landmark` Object
```json
{
  "name": "Khapri Metro Station",
  "chipLabel": "Khapri Metro",
  "distanceKm": 0.8
}
```

### Derived Metrics (Computed in `js/catalog-engine.js`)
- `isMahaReraVerified(item)`: `Boolean(item && item.mahareraRegistered && typeof item.reraId === 'string' && item.reraId.trim().length > 0)`
- `calculatePricePerSqft(priceInr, areaSqFt)`: `Math.round(priceInr / areaSqFt)`
- `formatUnitRate(priceInr, areaSqFt, intent)`: `₹X,XXX/sqft` for `buy`, `₹XX/sqft/mo` for `rent`
- `formatIndianCurrency(priceInr)`: `₹X.XX Cr` (`>= 1 Cr`), `₹X.X Lac` (`>= 1 Lac`), or `₹X,XXX` (`< 1 Lac`)

---

## 2. URL Query Parameters (Catalog Filter State)

Synchronized bi-directionally via `parseQueryToState()` and `serializeStateToQuery()` in `js/catalog-engine.js` using `window.history.replaceState` and `window.addEventListener('popstate')`. Default values are omitted from the query string to keep URLs clean.

| Query Param | State Key | Type | Default (Omitted) | Allowed Values / Encoding |
| :--- | :--- | :--- | :--- | :--- |
| `intent` | `intent` | `string` | `"buy"` | `"buy"` \| `"rent"` |
| `type` | `type` | `string` | `"all"` | `"all"` \| `"plots"` \| `"flats"` \| `"villas"` \| `"commercial"` |
| `q` | `q` | `string` | `""` | Free-text keyword(s); space-separated AND token search across title, project, locality, subLocality, RERA ID/status, type, BHK, highlights, and landmarks |
| `locality` | `localities` | `string[]` | `[]` | Comma-separated subset of `MIHAN SEZ`, `Khapri`, `Jamtha`, `Chinchbhavan`, `Wardha Road` |
| `budget` | `budget` | `string` | `""` | Buy bands: `20-40`, `40-60`, `40-75`, `60-100`, `100-200`, `200+`; Rent bands: `0-15k`, `15k-25k`, `25k-40k`, `40k-75k`, `75k+` |
| `bhk` | `bhk` | `string[]` | `[]` | Comma-separated subset of `1 RK`, `1 BHK`, `2 BHK`, `3 BHK`, `4+ BHK` |
| `possession` | `possession` | `string` | `""` | `"Ready to Move"` \| `"Under Construction"` |
| `furnishing` | `furnishing` | `string` | `""` | `"Furnished"` \| `"Semi-Furnished"` \| `"Unfurnished"` |
| `parking` | `parking` | `boolean` | `false` | `"1"` (or `"true"` on parse) |
| `rera` | `reraOnly` | `boolean` | `false` | `"1"` (or `"true"` on parse) |
| `sort` | `sort` | `string` | `"relevance"` | `"relevance"` \| `"price_asc"` \| `"price_desc"` \| `"area_desc"` \| `"newest"` |

Malformed or unknown parameter values are silently discarded by `normalizeState()` without throwing errors.

---

## 3. Browser `localStorage` Keys & Structures

All client persistence is wrapped in `try/catch` to degrade gracefully in private-browsing or quota-restricted environments.

| `localStorage` Key | Owner Module | Stored JSON Type | Purpose |
| :--- | :--- | :--- | :--- |
| `mihan_property_desk_shortlist_v1` | `js/app.js` | `string[]` | Array of shortlisted property `id` strings (e.g. `["mihan-plot-001", "mihan-flat-003"]`) |
| `mihan_property_desk_draft_v1` | `js/post-property-engine.js` + `js/app.js` | `DraftEnvelope` | Auto-saved 3-step Post Property FREE wizard state |
| `mihan_property_desk_queue_v1` | `js/post-property-engine.js` + `js/app.js` | `ReviewQueueItem[]` | Local Moderated Review Queue entries (seeded with `SEED_QUEUE` if empty) |

### `DraftEnvelope` (`mihan_property_desk_draft_v1`)
```json
{
  "step": 2,
  "updatedAt": "2026-12-22T18:30:00.000Z",
  "data": {
    "role": "Owner",
    "intent": "Sell",
    "contactName": "Rajesh Deshmukh",
    "contactPhone": "9823456789",
    "whatsappEnabled": true,
    "propertyType": "Flat",
    "sector": "MIHAN Sector 11 - Residential",
    "bhk": "2 BHK",
    "carpetArea": "1180",
    "floorNumber": "4",
    "furnishing": "Semi-Furnished",
    "plotArea": "",
    "roadWidth": "",
    "cornerPlot": false,
    "expectedPrice": "5400000",
    "description": "East-facing 2 BHK flat in MIHAN Sector 11 with covered parking."
  }
}
```
Cleared automatically upon successful wizard submission (`clearDraft()`).

### `ReviewQueueItem` (`mihan_property_desk_queue_v1`)
```json
{
  "id": "MPD-2026-1042",
  "title": "3 BHK Flat · MIHAN Sector 9",
  "maskedPhone": "+91 98*** **412",
  "status": "Pending Review",
  "role": "Owner",
  "intent": "Sell",
  "propertyType": "Flat",
  "sector": "MIHAN Sector 9 - Residential",
  "priceCompact": "₹68 Lac",
  "createdAt": "2026-12-20T09:15:00.000Z"
}
```
- **Reference ID format:** `MPD-YYYY-XXXX` (4-digit random suffix `1000`–`9999`).
- **Phone masking rule:** `maskIndianPhone(raw)` always outputs `+91 XX*** **XXX` so raw owner phone numbers are never stored in or rendered by the public review queue.

---

## 4. Inquiry & Site-Visit Payloads and Receipts

Managed by `js/inquiry-service.js` (`validateInquiryPayload`, `submitInquiry`, `buildMailtoUrl`).

### Normalized Request Payload (`POST` JSON body)
Sent when `INQUIRY_CONFIG.endpoint` is configured, accompanied by HTTP header `X-Idempotency-Key: <clientRequestId>`:

```json
{
  "clientRequestId": "req-1766428200000-a9f3k2",
  "propertyId": "mihan-plot-001",
  "propertyTitle": "NMRDA Sanctioned Plot near Khapri Metro",
  "locality": "Khapri",
  "propertyPrice": "₹54.5 Lac",
  "intent": "site_visit",
  "fullName": "Aarav Deshmukh",
  "mobile": "9823014520",
  "email": "aarav.deshmukh@example.com",
  "callbackWindow": "Today, 4:00 PM - 6:00 PM",
  "whatsappConsent": true,
  "termsAccepted": true,
  "companyWebsite": ""
}
```

#### Validation Constraints
- `fullName`: trimmed length `>= 2`.
- `mobile`: normalized to 10 digits (strips non-digits and optional leading `91` on 12-digit inputs), must match `/^[6-9]\d{9}$/`.
- `email`: optional; if non-empty must match `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/`.
- `intent`: `"callback"` (default) or `"site_visit"`.
- `callbackWindow`: maps codes `today-4-6`, `today-6-8`, `tomorrow-10-12`, `tomorrow-2-4` to human-readable labels.
- `termsAccepted`: must be `true`.
- `whatsappConsent`: independent boolean (never bundled with Terms).
- `companyWebsite`: hidden honeypot field; non-empty values silently short-circuit without hitting `endpoint`.

### Confirmation Receipt Object
```json
{
  "referenceId": "MPD-20261222-K7P4M9",
  "propertyId": "mihan-plot-001",
  "propertyTitle": "NMRDA Sanctioned Plot near Khapri Metro",
  "locality": "Khapri",
  "intent": "site_visit",
  "callbackWindow": "Today, 4:00 PM - 6:00 PM",
  "expectedCallbackTime": "Within 30 minutes",
  "whatsappConsent": true,
  "submittedAt": "2026-12-22T18:45:12.345Z",
  "deliveryMode": "static-local"
}
```
- **Reference ID format:** `MPD-YYYYMMDD-XXXXXX` using unambiguous uppercase alphanumeric characters (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, excluding `I`, `O`, `0`, `1`).
- **`expectedCallbackTime`:** `"Within 30 minutes"` for `site_visit`, `"Within 15 minutes"` for `callback`.
- **`deliveryMode`:** `"endpoint"` (live webhook), `"static-local"` (blank endpoint), or `"honeypot"` (silent spam short-circuit).
