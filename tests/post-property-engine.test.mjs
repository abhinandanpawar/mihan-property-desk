import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Wizard = require('../js/post-property-engine.js');

test('masks Indian mobile numbers as +91 XX*** **XXX', () => {
  assert.equal(Wizard.maskIndianPhone('9823456789'), '+91 98*** **789');
  assert.equal(Wizard.maskIndianPhone('+91 94221 12809'), '+91 94*** **809');
  assert.equal(Wizard.maskIndianPhone('1234'), '+91 ** *** ****');
});

test('validates Step 1 and Step 2 dynamically for Flat vs Plot while preserving shared fields', () => {
  const data = Wizard.createDefaultWizardData();
  assert.equal(Wizard.validateWizardStep1(data).valid, false);

  data.contactName = 'Priya Kulkarni';
  data.contactPhone = '9823456789';
  assert.equal(Wizard.validateWizardStep1(data).valid, true);

  // Flat schema validation
  data.propertyType = 'Flat';
  data.floorNumber = '4';
  data.carpetArea = '1,180';
  data.expectedPrice = '54,00,000';
  data.description = 'East-facing 2 BHK flat near AIIMS Nagpur with covered parking.';
  assert.equal(Wizard.validateWizardStep2(data).valid, true);

  // Switching to Plot preserves sector, expectedPrice, and description
  data.propertyType = 'Plot';
  const plotIncomplete = Wizard.validateWizardStep2(data);
  assert.equal(plotIncomplete.valid, false);
  assert.ok(plotIncomplete.errors.roadWidth);
  assert.ok(plotIncomplete.errors.plotArea);
  assert.equal(plotIncomplete.errors.expectedPrice, undefined);
  assert.equal(plotIncomplete.errors.description, undefined);

  data.roadWidth = '30';
  data.plotArea = '1500';
  assert.equal(Wizard.validateWizardStep2(data).valid, true);
});

test('generates MPD-YYYY-XXXX receipt ID and masked Review Queue submission', () => {
  const refId = Wizard.generateListingRefId(2026);
  assert.match(refId, /^MPD-2026-\d{4}$/);

  const data = {
    ...Wizard.createDefaultWizardData(),
    role: 'Owner',
    intent: 'Sell',
    contactName: 'Priya Kulkarni',
    contactPhone: '9823456789',
    propertyType: 'Plot',
    sector: 'MIHAN Sector 11 - Residential',
    plotArea: '1500',
    roadWidth: '30',
    expectedPrice: '52,00,000',
    description: 'Corner NMRDA plot with 30 ft cement road.',
  };

  const item = Wizard.buildReviewQueueSubmission(data, refId);
  assert.equal(item.id, refId);
  assert.equal(item.status, 'Pending Review');
  assert.equal(item.maskedPhone, '+91 98*** **789');
  assert.equal(item.priceCompact, '₹52 Lac');
  assert.ok(!JSON.stringify(item).includes('9823456789'), 'Unmasked phone must not appear in queue item');
});
