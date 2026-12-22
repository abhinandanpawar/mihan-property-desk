import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Inquiry = require('../js/inquiry-service.js');

test('validates Indian +91 mobile numbers, optional email, and required Terms consent', () => {
  assert.equal(Inquiry.isValidIndianMobile('9823014520'), true);
  assert.equal(Inquiry.isValidIndianMobile('+91 98230 14520'), true);
  assert.equal(Inquiry.isValidIndianMobile('5823014520'), false);
  assert.equal(Inquiry.isValidIndianMobile('98230'), false);

  const invalid = Inquiry.validateInquiryPayload({
    fullName: 'A',
    mobile: '12345',
    email: 'not-an-email',
    termsAccepted: false,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.fieldErrors.fullName);
  assert.ok(invalid.fieldErrors.mobile);
  assert.ok(invalid.fieldErrors.email);
  assert.ok(invalid.fieldErrors.termsAccepted);

  const valid = Inquiry.validateInquiryPayload({
    fullName: 'Aarav Deshmukh',
    mobile: '98230 14520',
    email: '',
    intent: 'site_visit',
    callbackWindow: 'tomorrow-10-12',
    whatsappConsent: true,
    termsAccepted: true,
    propertyId: 'mihan-plot-001',
    propertyTitle: 'NMRDA Sanctioned Plot near Khapri Metro',
    locality: 'Khapri, MIHAN',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.normalized.mobile, '9823014520');
  assert.equal(valid.normalized.intent, 'site_visit');
  assert.equal(valid.normalized.callbackWindow, 'Tomorrow, 10:00 AM - 12:00 PM');
});

test('generates MPD-YYYYMMDD-XXXXXX receipt and pre-filled mailto: fallback URL', () => {
  const receiptId = Inquiry.generateReceiptId(new Date('2026-12-22T12:00:00Z'));
  assert.match(receiptId, /^MPD-20261222-[A-Z0-9]{6}$/);

  const mailto = Inquiry.buildMailtoUrl({
    intent: 'callback',
    propertyId: 'mihan-plot-001',
    propertyTitle: 'Khapri Plot',
    locality: 'Khapri, MIHAN',
    propertyPrice: '₹54.5 Lac',
    fullName: 'Aarav Deshmukh',
    mobile: '9823014520',
    email: 'aarav@example.com',
    callbackWindow: 'Today, 4:00 PM - 6:00 PM',
    whatsappConsent: true,
  });
  assert.ok(mailto.startsWith(`mailto:${Inquiry.INQUIRY_CONFIG.fallbackEmail}?subject=`));
  assert.ok(mailto.includes(encodeURIComponent('Khapri Plot')));
  assert.ok(mailto.includes(encodeURIComponent('+91 9823014520')));
});

test('submitInquiry handles static local confirmation, honeypot short-circuit, and endpoint error mailto fallback', async () => {
  const basePayload = {
    clientRequestId: 'req-test-123',
    propertyId: 'mihan-plot-001',
    propertyTitle: 'NMRDA Sanctioned Plot near Khapri Metro',
    locality: 'Khapri, MIHAN',
    intent: 'callback',
    fullName: 'Aarav Deshmukh',
    mobile: '9823014520',
    email: 'aarav@example.com',
    callbackWindow: 'today-4-6',
    whatsappConsent: true,
    termsAccepted: true,
  };

  // Default static local mode (empty endpoint)
  const localRes = await Inquiry.submitInquiry(basePayload, { config: { endpoint: '' } });
  assert.equal(localRes.ok, true);
  assert.match(localRes.receipt.referenceId, /^MPD-\d{8}-[A-Z0-9]{6}$/);

  // Honeypot short-circuit should not invoke fetch
  let fetchCalled = false;
  const hpRes = await Inquiry.submitInquiry(
    { ...basePayload, companyWebsite: 'https://spam.example' },
    {
      config: { endpoint: 'https://formspree.io/f/test' },
      fetchImpl: async () => {
        fetchCalled = true;
        throw new Error('Should not be called');
      },
    }
  );
  assert.equal(hpRes.ok, true);
  assert.equal(fetchCalled, false);

  // Network failure returns retryable error + pre-filled mailto: fallback
  const errRes = await Inquiry.submitInquiry(basePayload, {
    config: { endpoint: 'https://formspree.io/f/test', fallbackEmail: 'desk@mihanpropertydesk.in' },
    fetchImpl: async () => {
      throw new Error('Network down');
    },
  });
  assert.equal(errRes.ok, false);
  assert.ok(errRes.mailtoUrl.startsWith('mailto:desk@mihanpropertydesk.in?subject='));
});
