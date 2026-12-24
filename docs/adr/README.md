# Architecture Decision Records (ADRs)

This directory records the key architectural, regulatory, and product-engineering decisions for **MIHAN Property Desk**. Each ADR captures the context, the decision made, alternatives considered, and the resulting consequences.

## ADR Index

| ID | Title | Status | Summary |
| :--- | :--- | :--- | :--- |
| [ADR-0001](0001-static-github-pages-zero-build.md) | 100% Static GitHub Pages Architecture with Zero Build Step | Accepted | Vanilla HTML5/CSS3/UMD JS served directly from GitHub Pages under `/mihan-property-desk/` with relative paths and offline-safe SVGs |
| [ADR-0002](0002-maharera-verification-and-resale-badge-policy.md) | Strict MahaRERA Verification vs. Resale/Unregistered Badge Policy | Accepted | Emerald badges strictly for MahaRERA-registered projects with official portal links; neutral slate badges and title-verification disclaimers for resale/unregistered listings |
| [ADR-0003](0003-serverless-inquiry-webhook-with-mailto-fallback.md) | Serverless Inquiry Webhook (`INQUIRY_CONFIG`) with `mailto:` Fallback | Accepted | Single configurable HTTPS JSON webhook with `clientRequestId` idempotency retry, honeypot spam protection, static-local mode, and pre-filled `mailto:` fallback |
| [ADR-0004](0004-client-side-post-property-drafts-and-review-queue.md) | Client-Side Post Property Wizard, Draft Auto-Save & Masked Review Queue | Accepted | 3-step Flat/Plot wizard with `localStorage` draft recovery, shared-field preservation, `+91 XX*** **XXX` phone masking, and local Moderated Review Queue |

---

## Authoring New ADRs

1. Copy the structure of an existing ADR (`Status`, `Date`, `Context`, `Decision`, `Alternatives Considered`, `Consequences`).
2. Number sequentially (`0005-<short-kebab-title>.md`).
3. Add the new entry to both this index and Section 9 of [docs/architecture/arc42.md](../architecture/arc42.md).
