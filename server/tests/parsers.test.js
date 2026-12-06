// Unit tests for scrapers/parsers.js, using small pieces of store HTML/JSON (no internet needed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMagento, parseMegaPk, parsePrice, parseShopifySuggest } from '../src/scrapers/parsers.js';

test('parsePrice understands Pakistani price formats', () => {
  assert.equal(parsePrice('Rs 114,999.00'), 114999);
  assert.equal(parsePrice('211,999 - PKR'), 211999);
  assert.equal(parsePrice('3843.00'), 3843);
  assert.equal(parsePrice(''), null);
  assert.equal(parsePrice(null), null);
});

test('parseMagento reads name, link, sale price and old price', () => {
  const html = `
    <ol><li class="item"><div class="product-item-info">
      <img class="product-image-photo" src="/media/watch.jpg">
      <strong class="product-item-name"><a class="product-item-link" href="https://shop.pk/watch-ultra">Samsung Galaxy Watch Ultra</a></strong>
      <span data-price-amount="114999" data-price-type="finalPrice"></span>
      <span data-price-amount="119999" data-price-type="oldPrice"></span>
    </div></li>
    <li class="item"><div class="product-item-info">
      <a class="product-item-link" href="/band">Galaxy Band</a>
      <span data-price-amount="16999" data-price-type="finalPrice"></span>
      <div class="stock unavailable">Out of stock</div>
    </div></li></ol>`;
  const items = parseMagento(html, 'https://shop.pk/');
  assert.equal(items.length, 2);
  assert.deepEqual(items[0], {
    title: 'Samsung Galaxy Watch Ultra',
    url: 'https://shop.pk/watch-ultra',
    image: 'https://shop.pk/media/watch.jpg',
    price: 114999,
    originalPrice: 119999,
    inStock: true,
  });
  assert.equal(items[1].url, 'https://shop.pk/band');
  assert.equal(items[1].inStock, false);
});

test('parseShopifySuggest maps predictive-search JSON', () => {
  const data = {
    resources: {
      results: {
        products: [
          { title: 'Lawn Suit', url: '/products/lawn-suit?_pos=1', price: '4990.00', compare_at_price_max: '6990.00', available: true, image: 'https://cdn/x.jpg' },
          { title: 'No price', url: '/products/x', price: '0.00' },
        ],
      },
    },
  };
  const items = parseShopifySuggest(data, 'https://brand.pk/');
  assert.equal(items.length, 1);
  assert.equal(items[0].url, 'https://brand.pk/products/lawn-suit');
  assert.equal(items[0].originalPrice, 6990);
});

test('parseMegaPk reads cards and ignores the "was" price block', () => {
  const html = `<ul><li data-slug="a57"><div class="image"><img src="https://www.mega.pk/items_images/a57.webp"></div>
    <div id="lap_name_div"><h3><a href="https://www.mega.pk/mobiles_products/1/a57.html">Samsung Galaxy A57 12GB 256GB</a></h3></div>
    <div class="cat_price"><div class="was text-muted">189,999</div> 174,999<span> - PKR</span></div></li></ul>`;
  const [item] = parseMegaPk(html, 'https://www.mega.pk/');
  assert.equal(item.price, 174999);
  assert.equal(item.originalPrice, 189999);
});
