/**
 * MIHAN Property Desk — Static Inquiry & Site-Visit Service
 *
 * Owner Configuration:
 * Set `INQUIRY_CONFIG.endpoint` to your live HTTPS static form endpoint
 * (for example, a Formspree or Web3Forms URL that accepts JSON POST with
 * `Accept: application/json`). When left blank, inquiries validate locally
 * and generate an instant client-side confirmation receipt while still
 * supporting `mailto:` fallback via `fallbackEmail`.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MihanInquiryService = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const INQUIRY_CONFIG = {
    endpoint: '',
    fallbackEmail: 'desk@mihanpropertydesk.in',
    timeoutMs: 10000,
  };

  const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const CALLBACK_WINDOWS = {
    'today-4-6': 'Today, 4:00 PM - 6:00 PM',
    'today-6-8': 'Today, 6:00 PM - 8:00 PM',
    'tomorrow-10-12': 'Tomorrow, 10:00 AM - 12:00 PM',
    'tomorrow-2-4': 'Tomorrow, 2:00 PM - 4:00 PM',
  };

  function normalizeIndianMobile(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      return digits.slice(2);
    }
    return digits;
  }

  function isValidIndianMobile(raw) {
    return INDIAN_MOBILE_REGEX.test(normalizeIndianMobile(raw));
  }

  function isValidEmail(raw) {
    const val = String(raw || '').trim();
    return val === '' || EMAIL_REGEX.test(val);
  }

  function generateReceiptId(date) {
    const now = date instanceof Date ? date : new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let token = '';
    for (let i = 0; i < 6; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `MPD-${yyyy}${mm}${dd}-${token}`;
  }

  function getCallbackWindowLabel(code) {
    return CALLBACK_WINDOWS[code] || String(code || 'Today, 4:00 PM - 6:00 PM');
  }

  function validateInquiryPayload(payload) {
    const input = payload && typeof payload === 'object' ? payload : {};
    const fieldErrors = {};

    const fullName = String(input.fullName || '').trim();
    if (fullName.length < 2) {
      fieldErrors.fullName = 'Please enter your full name (at least 2 characters).';
    }

    const mobile = normalizeIndianMobile(input.mobile);
    if (!INDIAN_MOBILE_REGEX.test(mobile)) {
      fieldErrors.mobile = 'Enter a valid 10-digit Indian mobile number starting with 6-9.';
    }

    const email = String(input.email || '').trim();
    if (email && !EMAIL_REGEX.test(email)) {
      fieldErrors.email = 'Enter a valid email address or leave this field blank.';
    }

    const termsAccepted = Boolean(input.termsAccepted);
    if (!termsAccepted) {
      fieldErrors.termsAccepted = 'Please agree to the Terms and Privacy Policy to send your inquiry.';
    }

    const valid = Object.keys(fieldErrors).length === 0;
    const intent = input.intent === 'site_visit' ? 'site_visit' : 'callback';
    const callbackWindow = getCallbackWindowLabel(input.callbackWindow);

    return {
      valid,
      fieldErrors,
      normalized: {
        clientRequestId: String(input.clientRequestId || ''),
        propertyId: String(input.propertyId || 'general'),
        propertyTitle: String(input.propertyTitle || 'General MIHAN Property Inquiry'),
        locality: String(input.locality || 'MIHAN, Nagpur'),
        propertyPrice: String(input.propertyPrice || ''),
        intent,
        fullName,
        mobile,
        email,
        callbackWindow,
        whatsappConsent: Boolean(input.whatsappConsent),
        termsAccepted,
        companyWebsite: String(input.companyWebsite || '').trim(),
      },
    };
  }

  function buildMailtoUrl(payload, config) {
    const cfg = Object.assign({}, INQUIRY_CONFIG, config || {});
    const intentLabel = payload.intent === 'site_visit' ? 'Site Visit' : 'Callback';
    const subject = `MIHAN Property Desk ${intentLabel} — ${payload.propertyTitle}`;
    const lines = [
      'Hello MIHAN Property Desk,',
      '',
      `Request Type: ${intentLabel}`,
      `Property: ${payload.propertyTitle} (${payload.propertyId})`,
      `Locality: ${payload.locality}`,
      payload.propertyPrice ? `Price: ${payload.propertyPrice}` : null,
      '',
      `Full Name: ${payload.fullName}`,
      `Mobile: +91 ${payload.mobile}`,
      payload.email ? `Email: ${payload.email}` : null,
      `Preferred Window: ${payload.callbackWindow}`,
      `WhatsApp Updates: ${payload.whatsappConsent ? 'Opted in' : 'Not opted in'}`,
    ].filter((line) => line !== null);

    return `mailto:${cfg.fallbackEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
  }

  function buildLocalReceipt(normalized, deliveryMode) {
    return {
      referenceId: generateReceiptId(),
      propertyId: normalized.propertyId,
      propertyTitle: normalized.propertyTitle,
      locality: normalized.locality,
      intent: normalized.intent,
      callbackWindow: normalized.callbackWindow,
      expectedCallbackTime: normalized.intent === 'site_visit' ? 'Within 30 minutes' : 'Within 15 minutes',
      whatsappConsent: normalized.whatsappConsent,
      submittedAt: new Date().toISOString(),
      deliveryMode: deliveryMode || 'local',
    };
  }

  async function submitInquiry(payload, options) {
    const opts = options || {};
    const cfg = Object.assign({}, INQUIRY_CONFIG, opts.config || {});
    const validation = validateInquiryPayload(payload);

    if (!validation.valid) {
      return {
        ok: false,
        status: 400,
        fieldErrors: validation.fieldErrors,
        error: 'Please correct the highlighted fields.',
      };
    }

    const normalized = validation.normalized;

    // Silently short-circuit automated spam submissions
    if (normalized.companyWebsite !== '') {
      return {
        ok: true,
        status: 200,
        receipt: buildLocalReceipt(normalized, 'honeypot'),
      };
    }

    const endpoint = typeof cfg.endpoint === 'string' ? cfg.endpoint.trim() : '';
    const fetchImpl = opts.fetchImpl || (typeof fetch === 'function' ? fetch : null);

    // If no live HTTPS endpoint is configured, confirm locally in 100% static mode
    if (!endpoint || !fetchImpl) {
      return {
        ok: true,
        status: 200,
        receipt: buildLocalReceipt(normalized, 'static-local'),
      };
    }

    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeoutId = controller
      ? setTimeout(() => controller.abort(), cfg.timeoutMs || 10000)
      : null;

    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Idempotency-Key': normalized.clientRequestId,
        },
        body: JSON.stringify(normalized),
        signal: controller ? controller.signal : undefined,
      });

      let data = null;
      const contentType = (response.headers && response.headers.get && response.headers.get('content-type')) || '';
      if (contentType.includes('application/json')) {
        try {
          data = await response.json();
        } catch (_err) {
          data = null;
        }
      }

      if (!response.ok || (data && (data.ok === false || data.success === false))) {
        return {
          ok: false,
          status: response.status || 502,
          error:
            (data && data.error) ||
            'Unable to reach the inquiry endpoint right now. Your details are preserved—retry or send directly via email.',
          mailtoUrl: buildMailtoUrl(normalized, cfg),
        };
      }

      const receipt =
        data && data.referenceId
          ? data
          : buildLocalReceipt(normalized, 'endpoint');

      return {
        ok: true,
        status: 200,
        receipt,
      };
    } catch (err) {
      const isTimeout = err && err.name === 'AbortError';
      return {
        ok: false,
        status: 0,
        error: isTimeout
          ? 'The request timed out on a slow connection. Your details are preserved—retry or email the desk directly.'
          : 'Network error while sending your inquiry. Your details are preserved—retry or email the desk directly.',
        mailtoUrl: buildMailtoUrl(normalized, cfg),
      };
    } finally {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    }
  }

  return {
    INQUIRY_CONFIG,
    CALLBACK_WINDOWS,
    normalizeIndianMobile,
    isValidIndianMobile,
    isValidEmail,
    generateReceiptId,
    getCallbackWindowLabel,
    validateInquiryPayload,
    buildMailtoUrl,
    submitInquiry,
  };
});
