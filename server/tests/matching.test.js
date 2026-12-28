// Unit tests for utils/matching.js (run with: npm test). Uses Node's built-in test runner.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SAME_PRODUCT_THRESHOLD,
  guessCategory,
  isPtaPriceGap,
  isRelevant,
  isSameVersion,
  ptaStatus,
  searchQueryFromTitle,
  similarity,
  tokenize,
} from '../src/utils/matching.js';

test('tokenize normalises units, spellings and filler words', () => {
  assert.deepEqual(tokenize('Samsung Galaxy A16 8 GB 256GB PTA Approved'), ['samsung', 'galaxy', 'a16', '8gb', '256gb']);
  assert.deepEqual(tokenize('Black T-Shirts'), ['black', 'tshirt']);
});

test('isRelevant keeps real matches and drops unrelated results', () => {
  assert.ok(isRelevant('Samsung Galaxy A16 4GB 128GB', 'samsung galaxy a16'));
  assert.equal(isRelevant('Galaxy Chocolate Minis 137g', 'samsung galaxy'), false);
  assert.equal(isRelevant('Samsung Galaxy A16 Back Cover', 'samsung galaxy a16'), false); // accessory
  assert.ok(isRelevant('Samsung Galaxy A16 Back Cover', 'galaxy a16 cover'));
  // generic words like "phone" are optional (titles rarely contain them)
  assert.ok(isRelevant('Infinix Hot 50 8GB 256GB', 'infinix hot 50 phone'));
});

test('similarity recognises the same product across stores', () => {
  const a = 'Samsung Galaxy A57 12GB RAM 256GB Storage 5G PTA APPROVED';
  const b = 'Samsung Galaxy A57 5G (12GB / 256GB)';
  assert.ok(similarity(a, b) >= SAME_PRODUCT_THRESHOLD);
});

test('similarity rejects different models and storage sizes', () => {
  assert.equal(similarity('Samsung Galaxy A57 12GB 256GB', 'Samsung Galaxy A57 12GB 512GB'), 0);
  assert.equal(similarity('iPhone 16 128GB', 'iPhone 15 128GB'), 0);
  assert.equal(similarity('iPhone 16 Case', 'iPhone 16 128GB'), 0);
  assert.equal(similarity('Apple iPhone 16 128GB Non PTA', 'Apple iPhone 16 Pro Max (Non PTA)'), 0);
});

test('PTA-approved and non-PTA phones are different products', () => {
  assert.equal(ptaStatus('iPhone 16 128GB PTA Approved'), 'pta');
  assert.equal(ptaStatus('iPhone 16 128GB Single Sim NON PTA'), 'nonpta');
  assert.equal(ptaStatus('iPhone 16 128GB'), null);
  assert.equal(similarity('Apple iPhone 16 128GB Non PTA', 'Apple iPhone 16 128GB PTA Approved'), 0);
  assert.ok(similarity('Apple iPhone 16 128GB Non PTA', 'Apple iPhone 16 128GB Dual Sim NON PTA') >= SAME_PRODUCT_THRESHOLD);
});

test('guessCategory routes searches to the right stores', () => {
  assert.equal(guessCategory('black lawn suit'), 'fashion');
  assert.equal(guessCategory('samsung galaxy a16'), 'electronics');
  assert.equal(guessCategory('neem face wash'), 'beauty');
  assert.equal(guessCategory('basmati rice 5kg'), 'grocery');
  assert.equal(guessCategory('cooking oil'), 'grocery');
  assert.equal(guessCategory('hair oil'), 'beauty');
  assert.equal(guessCategory('something random'), null);
});

test('searchQueryFromTitle builds a short query and drops SKU numbers', () => {
  assert.equal(searchQueryFromTitle('GIRLS 2PC KURTA SUIT BLUE ZHS-26 3716'), 'girl 2pc kurta suit blue zhs');
});

test('a TV search returns TVs, not LED candles or wall mounts', () => {
  assert.ok(isRelevant('Dawlance 55" Canvas X 4K UHD Google LED TV', 'led tv'));
  assert.ok(isRelevant('TCL 65 Inch Smart Television', 'led tv'));
  assert.equal(isRelevant('LED CANDLE IR D-43', 'led tv'), false);
  assert.equal(isRelevant('Flexo LCD2901 Led Tv Wall Mount', 'led tv'), false);
});

test('accessories are dropped, but similar looking products are kept', () => {
  assert.equal(isRelevant('Infinix Hot 4 X557 BL-39AX 4000mAh Battery', 'infinix hot'), false);
  assert.equal(isRelevant('Spigen iPhone 16 Plus / 15 Plus GLAS.tR EZ Fit Clear - 2 Pack', 'iphone 15'), false);
  assert.ok(isRelevant('GREEN AIR CIRCULATOR STAND FAN', 'fan')); // a stand fan is not a stand
  assert.ok(isRelevant('Natural Skin Radiant Serum 30ml', 'serum'));
});

test('iPhone 16 and iPhone 16 Plus are different products', () => {
  assert.deepEqual(tokenize('iPhone 16 Plus'), ['iphone', '16', 'plus']); // "plus" is not a plural
  assert.equal(similarity('Apple iPhone 16 128GB', 'Apple iPhone 16 Plus 128GB'), 0);
});

test('new and used phones are different products', () => {
  assert.equal(similarity('Apple iPhone 16 Pro Max 256GB', 'Apple iPhone 16 Pro Max 256GB (Approved Used)'), 0);
  assert.equal(isSameVersion('Apple iPhone 16 Pro Max 256GB (Approved Used)', 'iphone 16 pro max'), false);
  assert.ok(isSameVersion('Apple iPhone 16 Pro Max 256GB (Approved Used)', 'iphone 16 pro max used'));
});

test('a big price gap shows a different PTA status when only one title says it', () => {
  const unknown = { title: 'Apple iPhone 16', price: 215999 };
  assert.ok(isPtaPriceGap(unknown, { title: 'Apple iPhone 16 128GB PTA Approved', price: 319999 }));
  assert.equal(isPtaPriceGap(unknown, { title: 'Apple iPhone 16 128GB Non PTA', price: 219999 }), false);
  assert.equal(isPtaPriceGap({ title: 'Kurta', price: 2000 }, { title: 'Kurta', price: 9000 }), false); // not a PTA product
});

test('isSameVersion keeps only the version the shopper typed', () => {
  assert.ok(isSameVersion('Apple iPhone 16 128GB Non PTA', 'iphone 16'));
  assert.equal(isSameVersion('Apple iPhone 16 Plus', 'iphone 16'), false);
  assert.equal(isSameVersion('Apple iPhone 16 Pro Max', 'iphone 16 pro'), false);
  assert.equal(isSameVersion('Apple iPhone 16 256GB', 'iphone 16 128gb'), false);
  assert.equal(isSameVersion('Apple iPhone 16 Non PTA', 'iphone 16 pta approved'), false);
});
