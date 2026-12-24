# ADR-0002: Strict MahaRERA Verification vs. Resale / Unregistered Badge Policy

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** MIHAN Property Desk Maintainers

---

## Context

In Maharashtra real estate—especially in fast-growing corridors like **MIHAN, Khapri, Jamtha, and Wardha Road**—buyers encounter both **MahaRERA-registered new projects** (regulated under RERA with `P505...` Nagpur district registration IDs) and **individual resale or unregistered plots/homes** (which may be legitimate NMRDA-sanctioned / RL freehold properties but are outside MahaRERA project registration).

Many property portals blur this distinction by showing generic green "Verified" checkmarks on all listings, creating regulatory risk and misleading buyers into assuming a resale plot has MahaRERA protection.

## Decision

We enforce a **strict, non-negotiable visual and data separation** between MahaRERA-registered listings and Resale/Unregistered listings across the data schema, cards, filters, and Property Detail Drawer:

1. **Strict Verification Predicate (`isMahaReraVerified`)**: A listing is treated as MahaRERA Verified **if and only if** `item.mahareraRegistered === true` **and** `item.reraId` is a non-empty string.
2. **Visual Color Separation**:
   - **MahaRERA Verified** listings render an **emerald badge** (`--rera-bg: #ECFDF5`, `--rera-border: #A7F3D0`, `--rera-text: #065F46`) with a verification emblem and explicit `reraId` (`MahaRERA: P50500048102` on cards; `MahaRERA Verified · P50500048102` in the Detail Drawer).
   - **Resale / Unregistered** listings render a **neutral slate badge** (`--resale-bg: #F1F5F9`, `--resale-border: #CBD5E1`, `--resale-text: #334155`) labeled `Resale / Unregistered`. **Green styling is never applied to unregistered or resale listings.**
3. **Direct Official Portal Verification**: Every MahaRERA Verified listing in the Property Detail Drawer provides a direct external link to the official MahaRERA Project Search Portal (`https://maharera.maharashtra.gov.in/projects-search-result`) with `target="_blank" rel="noopener noreferrer"` so buyers can independently verify registration validity.
4. **Mandatory Resale Disclaimer**: Every Resale/Unregistered listing carries a `resaleDisclaimer` in `data/properties.json` displayed prominently in the Property Detail Drawer advising buyers to independently verify the 7/12 extract, NA layout sanction, RL letter, and title chain before paying any booking amount.
5. **Dedicated Compliance Filter**: The `More Filters` popover exposes a `RERA Verified Only` checkbox (URL parameter `rera=1`) that filters strictly by `isMahaReraVerified(item)`.

## Alternatives Considered

- **Hide Resale / Unregistered Listings Completely**: Rejected because resale RL plots and individual flats in Khapri and MIHAN are a major legitimate segment of the local Nagpur market; excluding them would reduce catalog usefulness.
- **Single Generic "Verified by Desk" Green Badge**: Rejected because it conflates internal desk review with statutory MahaRERA registration and undermines buyer trust.
- **Live MahaRERA API Scraping**: Rejected because MahaRERA does not offer a public CORS-enabled static-site API and scraping government portals is brittle and inappropriate for a static client.

## Consequences

### Positive
- High buyer trust and clear regulatory transparency for MIHAN buyers and investors.
- Reduces legal/reputational liability by explicitly distinguishing statutory RERA coverage from resale title due diligence.
- Automated tests in `tests/catalog-engine.test.mjs` verify that the catalog covers both verified and resale listings with valid metadata.

### Negative / Trade-offs
- MahaRERA registration statuses in `data/properties.json` are curated manually and can become stale if a project's registration expires or is extended (documented as a risk in [arc42 Section 11](../architecture/arc42.md#11-risks-and-technical-debt)).
