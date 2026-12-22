import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const app = require("../app.js");

const catalogPath = path.resolve(process.cwd(), "data/listings.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));

test("catalog JSON has valid schema, portal URL, corridor benchmarks, and listings", () => {
  assert.equal(catalog.portalUrl, "https://maharera.maharashtra.gov.in/projects-search-result");
  assert.ok(Array.isArray(catalog.listings) && catalog.listings.length >= 4);

  const corridorNames = catalog.corridorBenchmarks.corridors.map((c) => c.name);
  for (const required of ["Wardha Road", "Jamtha", "Besa", "Hingna Road", "Jaitala"]) {
    assert.ok(corridorNames.includes(required), `Missing corridor benchmark: ${required}`);
  }

  for (const item of catalog.listings) {
    assert.ok(item.id && item.title && item.locality);
    assert.ok(["plots", "flats"].includes(item.propertyType));
    assert.ok(item.totalPriceInr > 0);
    assert.ok(item.areaSqft > 0);
    assert.ok(item.ownership && item.roadWidth && item.facing);
    assert.ok(Array.isArray(item.landmarks) && item.landmarks.length >= 2);
    if (item.mahareraRegistered) {
      assert.ok(typeof item.mahareraId === "string" && item.mahareraId.length > 5);
    } else {
      assert.equal(item.mahareraId, null);
      assert.ok(typeof item.resaleDisclaimer === "string" && item.resaleDisclaimer.length > 20);
    }
  }
});

test("calculatePricePerSqft and formatUnitRate compute exact rates from total price and area", () => {
  assert.equal(app.calculatePricePerSqft(4860000, 1458), 3333);
  assert.equal(app.formatUnitRate(4860000, 1458), "₹3,333/sqft");
  assert.equal(app.formatUnitRate(6418000, 1398), "₹4,591/sqft");
  assert.equal(app.formatUnitRate(3650000, 1250), "₹2,920/sqft");
  assert.equal(app.formatUnitRate(4681400, 1052), "₹4,450/sqft");
  assert.equal(app.calculatePricePerSqft(0, 1000), null);
  assert.equal(app.calculatePricePerSqft(4860000, 0), null);
});

test("formatIndianCurrency formats Lac and Cr consistently", () => {
  assert.equal(app.formatIndianCurrency(4860000), "₹48.6 Lac");
  assert.equal(app.formatIndianCurrency(3650000), "₹36.5 Lac");
  assert.equal(app.formatIndianCurrency(11800000), "₹1.18 Cr");
  assert.equal(app.formatIndianCurrency(10000000), "₹1 Cr");
});

test("filterListings filters by property type and MahaRERA verified status", () => {
  const all = app.filterListings(catalog.listings, { type: "all", reraOnly: false });
  assert.equal(all.length, catalog.listings.length);

  const plotsOnly = app.filterListings(catalog.listings, { type: "plots", reraOnly: false });
  assert.ok(plotsOnly.length > 0);
  assert.ok(plotsOnly.every((item) => item.propertyType === "plots"));

  const flatsOnly = app.filterListings(catalog.listings, { type: "flats", reraOnly: false });
  assert.ok(flatsOnly.length > 0);
  assert.ok(flatsOnly.every((item) => item.propertyType === "flats"));

  const reraOnly = app.filterListings(catalog.listings, { type: "all", reraOnly: true });
  assert.ok(reraOnly.length > 0 && reraOnly.length < catalog.listings.length);
  assert.ok(reraOnly.every((item) => item.mahareraRegistered && item.mahareraId));

  const reraPlots = app.filterListings(catalog.listings, { type: "plots", reraOnly: true });
  assert.ok(reraPlots.every((item) => item.propertyType === "plots" && item.mahareraRegistered));
});
