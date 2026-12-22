import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Engine = require('../js/catalog-engine.js');

const catalogPath = path.resolve(process.cwd(), 'data/properties.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

test('data/properties.json schema, coverage, and zero PII', () => {
  assert.ok(Array.isArray(catalog) && catalog.length >= 30, 'Catalog should contain realistic MIHAN listings');

  const rawText = JSON.stringify(catalog);
  assert.equal(/@[a-z0-9.-]+\.[a-z]{2,}/i.test(rawText), false, 'Catalog must not contain email PII');
  assert.equal(/\b[6-9]\d{9}\b/.test(rawText), false, 'Catalog must not contain phone number PII');

  const seenIds = new Set();
  const seenTypes = new Set();
  const seenLocalities = new Set();
  const seenIntents = new Set();
  const seenBhk = new Set();

  for (const item of catalog) {
    assert.ok(item.id && !seenIds.has(item.id), `Duplicate or missing id: ${item.id}`);
    seenIds.add(item.id);
    assert.ok(Engine.INTENTS.includes(item.intent), `Invalid intent: ${item.intent}`);
    assert.ok(['plots', 'flats', 'villas', 'commercial'].includes(item.type), `Invalid type: ${item.type}`);
    assert.ok(Engine.LOCALITIES.includes(item.locality), `Invalid locality: ${item.locality}`);
    assert.equal(typeof item.priceInr, 'number');
    assert.ok(item.priceInr > 0);
    assert.equal(typeof item.areaSqFt, 'number');
    assert.ok(item.areaSqFt > 0);
    assert.ok(Engine.POSSESSION_OPTIONS.includes(item.possession));
    assert.ok(Engine.FURNISHING_OPTIONS.includes(item.furnishing));
    assert.equal(typeof item.parking, 'boolean');
    assert.ok(item.reraStatus && item.reraId);

    seenTypes.add(item.type);
    seenLocalities.add(item.locality);
    seenIntents.add(item.intent);
    if (item.bhk) seenBhk.add(item.bhk);
  }

  for (const t of ['plots', 'flats', 'villas', 'commercial']) {
    assert.ok(seenTypes.has(t), `Missing property type: ${t}`);
  }
  for (const loc of Engine.LOCALITIES) {
    assert.ok(seenLocalities.has(loc), `Missing required locality: ${loc}`);
  }
  for (const intent of Engine.INTENTS) {
    assert.ok(seenIntents.has(intent), `Missing intent: ${intent}`);
  }
  for (const bhk of Engine.BHK_OPTIONS) {
    assert.ok(seenBhk.has(bhk), `Missing BHK option: ${bhk}`);
  }
});

test('Scenario 1: Plot buyer filters Buy + Plots + ₹40L-₹60L + Khapri sorted Price Low to High', () => {
  const state = Engine.normalizeState({
    intent: 'buy',
    type: 'plots',
    budget: '40-60',
    localities: ['Khapri'],
    sort: 'price_asc',
  });

  const results = Engine.sortProperties(Engine.filterProperties(catalog, state), state.sort);
  assert.ok(results.length >= 2, 'Expected multiple matching Khapri plots under ₹60L');

  for (let i = 0; i < results.length; i++) {
    const item = results[i];
    assert.equal(item.intent, 'buy');
    assert.equal(item.type, 'plots');
    assert.equal(item.locality, 'Khapri');
    assert.ok(item.priceInr >= 4000000 && item.priceInr <= 6000000);
    if (i > 0) {
      assert.ok(results[i].priceInr >= results[i - 1].priceInr, 'Results must be sorted ascending by price');
    }
  }
});

test('Scenario 2: Family filters Flats + 2 BHK & 3 BHK + Ready to Move + Parking', () => {
  const state = Engine.normalizeState({
    intent: 'buy',
    type: 'flats',
    bhk: ['2 BHK', '3 BHK'],
    possession: 'Ready to Move',
    parking: true,
  });

  const results = Engine.filterProperties(catalog, state);
  assert.ok(results.length >= 4, 'Expected multiple matching ready 2/3 BHK flats with parking');
  for (const item of results) {
    assert.equal(item.type, 'flats');
    assert.ok(item.bhk === '2 BHK' || item.bhk === '3 BHK');
    assert.equal(item.possession, 'Ready to Move');
    assert.equal(item.parking, true);
  }
});

test('Scenario 3: Over-constrained search returns zero listings with valid relaxation suggestions', () => {
  const state = Engine.normalizeState({
    intent: 'buy',
    type: 'plots',
    localities: ['Khapri'],
    budget: '20-40',
    furnishing: 'Furnished',
  });

  const results = Engine.filterProperties(catalog, state);
  assert.equal(results.length, 0, 'Expected zero results for over-constrained search');

  const suggestions = Engine.computeRelaxationSuggestions(catalog, state);
  assert.ok(suggestions.length >= 1, 'Expected at least one relaxation suggestion');
  for (const s of suggestions) {
    assert.ok(s.count > 0, 'Every relaxation suggestion must unlock at least one listing');
    const relaxedState = Engine.normalizeState({ ...state, ...s.patch });
    assert.equal(Engine.filterProperties(catalog, relaxedState).length, s.count);
  }
});

test('URL query parameter round-trip serialization and malformed input resilience', () => {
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
  const restored = Engine.parseQueryToState(query);
  assert.deepEqual(restored, original);

  // Malformed query params should degrade cleanly to defaults
  const malformed = Engine.parseQueryToState('?intent=invalid&type=spaceship&locality=Mars&budget=999&sort=random');
  assert.deepEqual(malformed, Engine.createDefaultState());
});

test('Performance: filtering and sorting 1,000 listings completes within 100 ms', () => {
  const largeCatalog = [];
  for (let i = 0; i < 1000; i++) {
    const base = catalog[i % catalog.length];
    largeCatalog.push({
      ...base,
      id: `${base.id}-bench-${i}`,
      priceInr: base.priceInr + (i % 15) * 100000,
    });
  }

  const state = Engine.normalizeState({
    intent: 'buy',
    type: 'plots',
    localities: ['Khapri', 'MIHAN SEZ'],
    budget: '40-75',
    q: 'MIHAN',
    sort: 'price_asc',
  });

  const start = performance.now();
  const filtered = Engine.filterProperties(largeCatalog, state);
  const sorted = Engine.sortProperties(filtered, state.sort);
  const counts = Engine.computeTypeCounts(largeCatalog, state);
  const elapsedMs = performance.now() - start;

  assert.ok(sorted.length > 0);
  assert.ok(counts.all > 0);
  assert.ok(elapsedMs < 100, `Expected <100ms for 1,000 listings, got ${elapsedMs.toFixed(2)}ms`);
});
