// Parsers: turn a store's search page into a list of products.
// There is one parser per kind of website. Each product looks like:
//   { title, url, image, price, originalPrice, inStock }
// These functions do no network calls, so they can be tested with saved HTML (see tests/).
import * as cheerio from 'cheerio';

/** Reads a price from text: "Rs 114,999.00" -> 114999, "211,999" -> 211999. Returns null if there is none. */
export function parsePrice(value) {
  if (value == null) return null;
  const number = Number(String(value).replace(/[^\d.]/g, '')); // keep only digits and the dot
  return Number.isFinite(number) && number > 0 ? Math.round(number) : null;
}

// Turns a relative link ("/band") into a full one ("https://shop.pk/band")
function absoluteUrl(href, base) {
  try {
    return new URL(href, base).href;
  } catch {
    return null;
  }
}

/** Magento websites (iShopping.pk, Shophive): read the HTML of the search page. */
export function parseMagento(html, baseUrl) {
  const $ = cheerio.load(html);
  const items = [];

  // Every product card on the page
  $('.product-item-info').each((_, element) => {
    const card = $(element);
    const link = card.find('a.product-item-link').first();
    const title = link.text().trim() || link.attr('title');
    const url = absoluteUrl(link.attr('href'), baseUrl);
    const price = parsePrice(card.find('[data-price-type="finalPrice"]').first().attr('data-price-amount'));
    if (!title || !url || !price) return; // skip incomplete cards

    const image = card.find('img.product-image-photo, img').first();
    const oldPrice = parsePrice(card.find('[data-price-type="oldPrice"]').first().attr('data-price-amount'));
    const cardText = card.text().toLowerCase();

    items.push({
      title,
      url,
      image: absoluteUrl(image.attr('src') || image.attr('data-src') || '', baseUrl),
      price,
      originalPrice: oldPrice && oldPrice > price ? oldPrice : null,
      inStock: !/out of stock|sold out|coming soon/.test(cardText) && card.find('.stock.unavailable').length === 0,
    });
  });

  // Some pages show the same product twice (e.g. in a slider): keep one per URL
  const byUrl = new Map();
  for (const item of items) byUrl.set(item.url, item);
  return Array.from(byUrl.values());
}

/** Shopify websites: they offer a public JSON search (/search/suggest.json), so no HTML is needed. */
export function parseShopifySuggest(data, baseUrl) {
  const products = data?.resources?.results?.products || [];
  const items = [];
  for (const product of products) {
    const price = parsePrice(product.price);
    const comparePrice = parsePrice(product.compare_at_price_max); // the "was" price during a sale
    const item = {
      title: product.title?.trim(),
      url: absoluteUrl((product.url || '').split('?')[0], baseUrl), // remove tracking like "?_pos=1"
      image: product.image || product.featured_image?.url || null,
      price,
      originalPrice: comparePrice && comparePrice > price ? comparePrice : null,
      inStock: product.available !== false,
    };
    if (item.title && item.url && item.price) items.push(item);
  }
  return items;
}

/** Mega.pk has its own website design, so it gets its own HTML parser. */
export function parseMegaPk(html, baseUrl) {
  const $ = cheerio.load(html);
  const items = [];

  $('li[data-slug]').each((_, element) => {
    const card = $(element);
    const link = card.find('#lap_name_div a, h3 a').first();
    const title = link.text().trim();
    const url = absoluteUrl(link.attr('href'), baseUrl);

    // The price box holds the old price (".was"), the new price and " - PKR" in a <span>.
    // Copy the box, remove the old price and the span, and what is left is the new price.
    const priceBox = card.find('.cat_price').first();
    const oldPrice = parsePrice(priceBox.find('.was').text());
    const priceOnly = priceBox.clone();
    priceOnly.children('.was, span').remove();
    const price = parsePrice(priceOnly.text());
    if (!title || !url || !price) return;

    const image = card.find('.image img').first();
    items.push({
      title,
      url,
      image: absoluteUrl(image.attr('src') || image.attr('data-src') || '', baseUrl),
      price,
      originalPrice: oldPrice && oldPrice > price ? oldPrice : null,
      inStock: !/out of stock|coming soon/i.test(card.text()),
    });
  });
  return items;
}
