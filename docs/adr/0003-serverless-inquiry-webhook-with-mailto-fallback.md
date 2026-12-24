# ADR-0003: Serverless Inquiry Webhook (`INQUIRY_CONFIG`) with `mailto:` Fallback

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** MIHAN Property Desk Maintainers

---

## Context

A core goal of MIHAN Property Desk is converting property discovery into high-intent **Callback** and **Site Visit** leads without requiring a custom backend server or database on GitHub Pages. At the same time, Indian mobile users frequently browse on variable cellular connections where webhook requests may time out or fail, and static forms on public websites are prime targets for automated spam bots.

## Decision

We implement lead capture in `js/inquiry-service.js` using a **single configurable `INQUIRY_CONFIG` object** paired with resilient client-side validation, idempotent retry, spam filtering, and a `mailto:` fallback:

1. **Single Configuration Point (`INQUIRY_CONFIG`)**:
   ```js
   const INQUIRY_CONFIG = {
     endpoint: '',
     fallbackEmail: 'desk@mihanpropertydesk.in',
     timeoutMs: 10000,
   };
   ```
   Site owners can plug in any HTTPS static form webhook accepting JSON `POST` with `Accept: application/json` (e.g., Formspree, Web3Forms, or a Cloudflare Worker) without changing application logic.
2. **Out-of-the-Box Static-Local Mode**: When `endpoint` is empty (`''`), `submitInquiry()` validates all fields locally and returns an instant confirmation receipt (`MPD-YYYYMMDD-XXXXXX`, `deliveryMode: 'static-local'`) so the GitHub Pages site remains fully functional prior to webhook provisioning.
3. **Idempotent Retry Preserving Inputs**: Each modal submission generates a `clientRequestId` sent via both the JSON payload and the `X-Idempotency-Key` header. If the request fails or times out (`AbortController` at `timeoutMs`), all form inputs remain intact and the user can click **Retry Submission** reusing the exact same `clientRequestId` (preventing duplicate CRM leads).
4. **Pre-Filled `mailto:` Fallback**: Any HTTP error, `{ ok: false }` response, timeout, or network failure displays an inline error banner with a pre-filled `mailto:` link (`buildMailtoUrl()`) containing the property ID, title, locality, price, intent, mobile number, preferred callback window, and WhatsApp consent status.
5. **Honeypot Spam Protection**: A visually hidden, `tabindex="-1"`, `aria-hidden="true"` `companyWebsite` input silently short-circuits bot submissions (`deliveryMode: 'honeypot'`) without making an outbound network call.
6. **Indian Lead Validation & Consent Separation**: Validates 10-digit Indian mobile numbers (`^[6-9]\d{9}$`, stripping optional `+91`/`91` prefixes), optional email, and enforces separate checkboxes for optional WhatsApp updates vs. required Terms & Privacy Policy consent.

## Alternatives Considered

- **Custom Express / Serverless Node Backend in This Repo**: Rejected because GitHub Pages serves static files only and maintaining a separate hosted API adds operational and cost overhead.
- **`mailto:`-Only Form (No Webhook Support)**: Rejected because desktop and mobile browsers without a configured email client provide a poor user experience and cannot return structured confirmation receipts.
- **Third-Party CAPTCHA (reCAPTCHA / hCaptcha)**: Rejected for v1 to avoid third-party tracking scripts, external script failures, and mobile friction; honeypot + client validation provide a lightweight baseline.

## Consequences

### Positive
- Zero backend required to deploy on GitHub Pages, with a one-line upgrade path to live lead routing via `INQUIRY_CONFIG.endpoint`.
- Zero lost user input on flaky mobile connections thanks to `clientRequestId` retry + pre-filled `mailto:` fallback.
- Fully unit-testable via dependency-injected `fetchImpl` in `tests/inquiry-service.test.mjs`.

### Negative / Trade-offs
- In static-local mode (`endpoint: ''`), inquiries are confirmed locally in the browser and are **not** transmitted to a server until the owner configures `INQUIRY_CONFIG.endpoint`.
- A public static webhook URL is visible in client-side JS and relies on the webhook provider's rate limiting and origin/spam controls for abuse protection beyond the honeypot field.
