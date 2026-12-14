// Unit tests for the fair price range, the price check verdicts and the "Describe it" rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePriceRange, roundPrice } from '../src/utils/priceRange.js';
import { checkPrice } from '../src/utils/priceCheck.js';
import { parseAmount, parseDescription } from '../src/utils/describe.js';
import { requirePrice } from '../src/utils/validate.js';

test('roundPrice uses shop-friendly steps', () => {
  assert.equal(roundPrice(347), 350);
  assert.equal(roundPrice(4321), 4300);
  assert.equal(roundPrice(54_321), 54_300);
  assert.equal(roundPrice(212_340), 212_500);
});

test('fair range is the middle half of prices, ignoring outliers', () => {
  const range = computePriceRange([50000, 52000, 53000, 54000, 55000, 56000, 58000, 150000]);
  assert.equal(range.outliersRemoved, 1); // the 150,000 bundle listing
  assert.equal(range.low, 52500);
  assert.equal(range.high, 55500);
  assert.equal(range.median, 54000);
  assert.equal(range.confidence, 'medium');
});

test('one price gives a +-5% range with low confidence', () => {
  const range = computePriceRange([10000]);
  assert.equal(range.low, 9500);
  assert.equal(range.high, 10500);
  assert.equal(range.confidence, 'low');
  assert.equal(computePriceRange([]), null);
});

const offers = [
  { storeName: 'Shop A', price: 50000, inStock: true },
  { storeName: 'Shop B', price: 52000, inStock: true },
  { storeName: 'Shop C', price: 45000, inStock: false }, // out of stock: ignored
];
const range = { low: 50000, high: 54000 };

test('price check verdicts', () => {
  assert.equal(checkPrice(49000, offers, range).verdict, 'BEST');
  assert.equal(checkPrice(51000, offers, range).verdict, 'GOOD'); // within 3% of cheapest
  const fair = checkPrice(53500, offers, range);
  assert.equal(fair.verdict, 'FAIR');
  assert.equal(fair.saving, 3500);
  assert.equal(fair.cheapest.storeName, 'Shop A');
  assert.equal(checkPrice(60000, offers, range).verdict, 'OVERPRICED');
  assert.equal(checkPrice(60000, [], null).verdict, 'UNKNOWN');
});

test('parseAmount understands k / lac', () => {
  assert.equal(parseAmount('60k'), 60000);
  assert.equal(parseAmount('1.5 lac'), 150000);
  assert.equal(parseAmount('25,000'), 25000);
});

test('parseDescription extracts query, category and budget', () => {
  const r = parseDescription('I want a black samsung phone under 60k for my mother');
  assert.equal(r.query, 'black samsung phone');
  assert.equal(r.category, 'electronics');
  assert.equal(r.maxPrice, 60000);
});

test('parseDescription removes people and features that store titles do not contain', () => {
  assert.equal(parseDescription('Air fryer for a small family').query, 'air fryer');
  assert.equal(parseDescription('Samsung phone with good camera under 60k').query, 'samsung phone');
});

test('requirePrice accepts prices up to 1 crore', () => {
  assert.equal(requirePrice(1200000, 'price'), 1200000);
  assert.throws(() => requirePrice(0, 'price'), /between 1 and 10,000,000/);
  assert.throws(() => requirePrice(10000001, 'price'), /between 1 and 10,000,000/);
});
