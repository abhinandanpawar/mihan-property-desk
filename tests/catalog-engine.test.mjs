import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Engine = require('../js/catalog-engine.js');

const catalogPath = path.resolve(process.cwd(), 'data/properties.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

test('data/properties.json has 48 enriched listings, MahaRERA & resale coverage, landmarks, and zero PII', () => {
  assert.equal(catalog.length, 48, 'Expected 48 MIHAN listings');
  assert.equal(Engine.MAHARERA_PORTAL_URL, 'https://maharera.maharashtra.gov.in/projects-search-result');

  const rawText = JSON.stringify(catalog);
  assert.equal(/@[a-z0-9.-]+\.[a-z]{2,}/i.test(rawText), false, 'Catalog must not contain email PII');
  assert.equal(/\b[6-9]\d{9}\b/.test(rawText), false, 'Catalog must not contain phone PII');

  const seenIds = new Set();
  const seenTypes = new Set();
  const seenLocalities = new Set();
  const seenIntents = new Set();
  const seenBhk = new Set();
  let reraCount = 0;
  let resaleCount = 0;

  for (const item of catalog) {
    assert.ok(item.id && !seenIds.has(item.id), `Duplicate or missing id: ${item.id}`);
    seenIds.add(item.id);
    assert.ok(Engine.INTENTS.includes(item.intent));
    assert.ok(['plots', 'flats', 'villas', 'commercial'].includes(item.type));
    assert.ok(Engine.LOCALITIES.includes(item.locality));
    assert.ok(typeof item.priceInr === 'number' && item.priceInr > 0);
    assert.ok(typeof item.areaSqFt === 'number' && item.areaSqFt > 0);
    assert.ok(Array.isArray(item.landmarks) && item.landmarks.length >= 3);
    assert.ok(item.image && !item.image.startsWith('/'), 'Image paths must be relative for GitHub Pages');

    if (item.mahareraRegistered) {
      reraCount++;
      assert.equal(item.reraStatus, 'RERA Verified');
      assert.ok(typeof item.reraId === 'string' && item.reraId.length > 5);
      assert.equal(Engine.isMahaReraVerified(item), true);
    } else {
      resaleCount++;
      assert.equal(item.reraStatus, 'Resale / Unregistered');
      assert.equal(item.reraId, null);
      assert.ok(typeof item.resaleDisclaimer === 'string' && item.resaleDisclaimer.length > 30);
      assert.equal(Engine.isMahaReraVerified(item), false);
    }

    seenTypes.add(item.type);
    seenLocalities.add(item.locality);
    seenIntents.add(item.intent);
    if (item.bhk) seenBhk.add(item.bhk);
  }

  assert.ok(reraCount >= 35, 'Expected majority MahaRERA verified listings');
  assert.ok(resaleCount >= 5, 'Expected multiple Resale / Unregistered listings');
  for (const t of ['plots', 'flats', 'villas', 'commercial']) assert.ok(seenTypes.has(t));
  for (const loc of Engine.LOCALITIES) assert.ok(seenLocalities.has(loc));
  for (const intent of Engine.INTENTS) assert.ok(seenIntents.has(intent));
  for (const bhk of Engine.BHK_OPTIONS) assert.ok(seenBhk.has(bhk));
});

test('₹/sqft unit rate and INR currency formatting work accurately', () => {
  assert.equal(Engine.calculatePricePerSqft(4860000, 1458), 3333);
  assert.equal(Engine.formatUnitRate(4860000, 1458, 'buy'), '₹3,333/sqft');
  assert.equal(Engine.formatUnitRate(6418000, 1398, 'buy'), '₹4,591/sqft');
  assert.equal(Engine.formatUnitRate(24000, 1200, 'rent'), '₹20/sqft/mo');
  assert.equal(Engine.calculatePricePerSqft(0, 1200), null);
  assert.equal(Engine.formatIndianCurrency(4860000), '₹48.6 Lac');
  assert.equal(Engine.formatIndianCurrency(11800000), '₹1.18 Cr');
  assert.equal(Engine.formatIndianCurrency(10000000), '₹1 Cr');
});

test('multi-facet filtering, RERA Verified Only filter, and sorting', () => {
  const buyPlotsKhapri = Engine.normalizeState({
    intent: 'buy',
    type: 'plots',
    budget: '40-60',
    localities: ['Khapri'],
    sort: 'price_asc',
  });
  const plotResults = Engine.sortProperties(Engine.filterProperties(catalog, buyPlotsKhapri), buyPlotsKhapri.sort);
  assert.ok(plotResults.length >= 2);
  for (let i = 0; i < plotResults.length; i++) {
    assert.equal(plotResults[i].locality, 'Khapri');
    assert.equal(plotResults[i].type, 'plots');
    if (i > 0) assert.ok(plotResults[i].priceInr >= plotResults[i - 1].priceInr);
  }

  const reraOnlyState = Engine.normalizeState({ intent: 'buy', reraOnly: true });
  const reraResults = Engine.filterProperties(catalog, reraOnlyState);
  const allBuy = Engine.filterProperties(catalog, Engine.createDefaultState());
  assert.ok(reraResults.length > 0 && reraResults.length < allBuy.length);
  assert.ok(reraResults.every((item) => Engine.isMahaReraVerified(item)));
});

test('URL query parameter round-trip serialization and malformed query resilience', () => {
  const original = Engine.normalizeState({
    intent: 'buy',
    type: 'flats',
    q: 'AIIMS',
    localities: ['MIHAN SEZ', 'Khapri'],
    budget: '60-100',
    bhk: ['2 BHK', '3 BHK'],
    possession: 'Ready to Move',
    furnishing: 'Semi-Furnished',
    parking: true,
    reraOnly: true,
    sort: 'price_asc',
  });

  const query = Engine.serializeStateToQuery(original);
  assert.ok(query.startsWith('?'));
  assert.deepEqual(Engine.parseQueryToState(query), original);

  const malformed = Engine.parseQueryToState('?intent=bad&type=ufo&locality=Mars&budget=999&sort=nope');
  assert.deepEqual(malformed, Engine.createDefaultState());
});

test('over-constrained search produces valid relaxation suggestions', () => {
  const state = Engine.normalizeState({
    intent: 'buy',
    type: 'plots',
    localities: ['Khapri'],
    budget: '20-40',
    furnishing: 'Furnished',
  });
  assert.equal(Engine.filterProperties(catalog, state).length, 0);

  const suggestions = Engine.computeRelaxationSuggestions(catalog, state);
  assert.ok(suggestions.length >= 1);
  for (const s of suggestions) {
    assert.ok(s.count > 0);
    const relaxed = Engine.normalizeState({ ...state, ...s.patch });
    assert.equal(Engine.filterProperties(catalog, relaxed).length, s.count);
  }
});
