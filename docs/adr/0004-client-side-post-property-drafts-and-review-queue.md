# ADR-0004: Client-Side Post Property Wizard, Draft Auto-Save & Masked Review Queue

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** MIHAN Property Desk Maintainers

---

## Context

Local MIHAN property owners, brokers, and builders need a fast, zero-fee way to submit residential flats and plots (`Post Property FREE`). Two recurring failure modes affect property submission forms in India:
1. **Abandonment on interruption**: Users frequently gather carpet area, plot dimensions, or price details mid-form and lose their progress on accidental tab reload or mobile backgrounding.
2. **Phone-number spam exposure**: Displaying raw personal mobile numbers publicly immediately upon submission exposes owners to unsolicited telemarketing calls.

Because MIHAN Property Desk runs 100% statically on GitHub Pages without a backend database, we also need a clean moderation UX that demonstrates and validates the submission lifecycle locally while remaining ready for a future backend moderation endpoint.

## Decision

We implement the **Post Property FREE** workflow in `js/post-property-engine.js` and `js/app.js` with the following architecture:

1. **Guided 3-Step Wizard**:
   - **Step 1 — Role & Contact**: Role (`Owner`, `Broker`, `Builder`), transaction intent (`Sell`, `Rent`, `Lease`), full name, `+91` 10-digit Indian mobile validation, and WhatsApp updates toggle.
   - **Step 2 — Property Details**: Dynamic **Flat vs. Plot** schema switcher. Switching between `Flat` (`bhk`, `floorNumber`, `carpetArea`, `furnishing`) and `Plot` (`roadWidth`, `plotArea`, `cornerPlot`) **preserves all shared fields** (`sector`, `expectedPrice`, `description`) and keeps type-specific inputs in memory during the session.
   - **Step 3 — Review & Submit**: Read-only structured summary with `Edit` jump buttons back to Step 1 or Step 2 and an explicit privacy notice showing the masked phone preview.
2. **Automatic `localStorage` Draft Persistence**:
   - Every edit persists `{ step, data, updatedAt }` to `localStorage` under `mihan_property_desk_draft_v1` (with an explicit `Save Draft` action and live status pill).
   - Returning users with a saved draft see a **Resume Draft / Start Fresh** banner. Submitting clears the draft automatically.
3. **Mandatory Phone Masking (`+91 XX*** **XXX`)**:
   - `maskIndianPhone()` masks all 10-digit numbers to `+91 XX*** **XXX` (showing only the first 2 and last 3 digits).
   - Public Review Queue records store only `maskedPhone`, never the raw mobile number.
4. **Client-Side Moderated Review Queue (`mihan_property_desk_queue_v1`)**:
   - Submitted listings receive an `MPD-YYYY-XXXX` confirmation receipt and are prepended to the local **Moderated Review Queue** with a `Pending Review` amber badge rather than being injected directly into the verified catalog (`data/properties.json`).
   - Pre-seeded with 2 anonymized MIHAN sample entries (`SEED_QUEUE`) when `localStorage` is empty so users immediately understand how moderation works.

## Alternatives Considered

- **Direct Injection into Live Catalog**: Rejected because unverified user submissions could pollute the curated MIHAN catalog with spam, duplicate entries, or false MahaRERA claims.
- **Single-Page Long Form (All Fields Visible)**: Rejected because Flat and Plot schemas differ significantly (`floorNumber`/`bhk` vs. `roadWidth`/`cornerPlot`) and long mobile forms suffer higher drop-off.
- **External Google Form Embed**: Rejected because embedded iframes break the cohesive PropTech UI, prevent live listing previews, and cannot enforce dynamic Flat/Plot schemas or masked review queues.

## Consequences

### Positive
- Users never lose in-progress listing details across page reloads or Flat/Plot switches.
- Owner privacy is protected by default via `+91 XX*** **XXX` masking in the Review Queue.
- Pure validation, masking, and receipt logic in `js/post-property-engine.js` is 100% unit-tested in `tests/post-property-engine.test.mjs`.

### Negative / Trade-offs
- **Browser-local persistence only**: Review Queue submissions stored in `mihan_property_desk_queue_v1` are visible only on the submitting device/browser until a Phase 2 serverless submission webhook is connected to transmit listings to a central moderator inbox.
- Clearing browser storage deletes unsaved/local drafts and locally submitted queue items.
