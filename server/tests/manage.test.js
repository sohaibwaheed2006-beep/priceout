// Unit tests for the product filters of the dashboard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildProductFilter } from '../src/services/manageService.js';

test('without filters every product is shown', () => {
  assert.deepEqual(buildProductFilter({}), {});
});

test('status and store become a database filter', () => {
  assert.deepEqual(buildProductFilter({ status: 'hidden', store: 'alfatah' }), { hidden: true, store: 'alfatah' });
  assert.deepEqual(buildProductFilter({ status: 'outofstock' }), { inStock: false });
});

test('the title must have every search word, in any order and in big or small letters', () => {
  const { $and: rules } = buildProductFilter({ search: '  15  IPHONE ' });
  const matches = (title) => rules.every((rule) => rule.title.test(title));
  assert.equal(matches('Apple iPhone 15 128GB'), true);
  assert.equal(matches('Apple iPhone 16 128GB'), false);
});

test('special characters in a search are normal text, not a pattern', () => {
  const { $and: rules } = buildProductFilter({ search: '.*' });
  assert.equal(rules[0].title.test('Apple iPhone 15'), false);
});
