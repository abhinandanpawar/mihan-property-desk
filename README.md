# MIHAN Property Desk

Static GitHub Pages landing page and inline property inquiry form for MIHAN, Nagpur.

## Architecture

- `index.html` — Responsive HTML5 landing page and structured inquiry form.
- `styles.css` — Self-contained vanilla CSS (no build step or external CSS framework required).
- `app.js` — Client-side validation, spam honeypot handling, HTTPS form submission, confirmation state, and pre-filled `mailto:` fallback on error.

## Configuring the Form Endpoint

Update the single `INQUIRY_CONFIG` block at the top of `app.js`:

```js
const INQUIRY_CONFIG = {
  endpoint: "https://formspree.io/f/YOUR_FORM_ID",
  fallbackEmail: "desk@mihanpropertydesk.in",
};
```

Any HTTPS static form endpoint that accepts JSON `POST` requests with `Accept: application/json` (such as Formspree or Web3Forms) works directly from GitHub Pages.
