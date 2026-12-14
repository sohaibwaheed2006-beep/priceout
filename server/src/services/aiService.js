// The two AI features. Both have a rule-based answer that is used when the AI is not available.
//  1. understandDescription: "kala kurta under 3000" -> search words, category and budget
//  2. explainPrice: short advice about a product's price, written from numbers OUR code computed
import { aiEnabled, generateJson } from './gemini.js';
import { parseDescription } from '../utils/describe.js';
import { CATEGORIES } from '../scrapers/stores.js';

function formatRs(n) {
  return n == null ? 'unknown' : `Rs ${Math.round(n).toLocaleString('en-PK')}`;
}

/** Free text from the shopper -> { query, category, maxPrice, minPrice, source } */
export async function understandDescription(text) {
  const ruleBasedAnswer = { ...parseDescription(text), source: 'rules' };
  if (!aiEnabled()) return ruleBasedAnswer;

  try {
    const result = await generateJson({
      prompt:
        'A shopper in Pakistan describes what they want to buy. Convert it into a short store search query ' +
        '(1-4 words, only English words a store title would contain: product type, brand, model, colour; ' +
        'translate Urdu/Roman Urdu like "joote" -> "shoes"). ' +
        'Leave out opinions, features and people, because store titles do not contain them: ' +
        '"Dell laptop with long battery for my son" -> "Dell laptop", "big microwave for a large family" -> "microwave". ' +
        'Extract the budget in PKR if given ("50k" = 50000, "1 lac" = 100000). Use null when not given.\n\n' +
        `Shopper: """${text.slice(0, 500)}"""`,
      // The exact shape we want back
      schema: {
        type: 'OBJECT',
        properties: {
          query: { type: 'STRING' },
          category: { type: 'STRING', enum: [...CATEGORIES, 'other'] },
          maxPrice: { type: 'NUMBER', nullable: true },
          minPrice: { type: 'NUMBER', nullable: true },
          explanation: { type: 'STRING' },
        },
        required: ['query', 'category'],
      },
    });
    if (!result.query?.trim()) return ruleBasedAnswer;

    // "other" is not one of our categories, so it becomes null (= search all stores)
    const category = CATEGORIES.includes(result.category) ? result.category : null;
    return { ...result, category, source: 'gemini' };
  } catch {
    return ruleBasedAnswer;
  }
}

// Advice written by our own rules (no AI)
function ruleBasedAdvice(details) {
  const { item, range, bestDeal, offers } = details;
  if (!range) return 'We do not have enough prices for this item yet. Check back after a few searches.';

  const sentences = [`Based on ${range.sampleSize} saved prices, a fair price is ${formatRs(range.low)} – ${formatRs(range.high)}.`];

  if (bestDeal && bestDeal.id !== item.id) {
    sentences.push(
      `${bestDeal.storeName} has it cheapest at ${formatRs(bestDeal.price)}, ${formatRs(item.price - bestDeal.price)} less than ${item.storeName}.`
    );
  } else if (bestDeal && offers.length > 1) {
    sentences.push(`${item.storeName} is the cheapest of ${offers.length} stores right now.`);
  }

  if (item.price > range.high) sentences.push('This listing is above the usual range, so waiting or bargaining makes sense.');
  else if (item.price <= range.low) sentences.push('This is at the low end of the range, which makes it a good deal.');

  return sentences.join(' ');
}

/**
 * Short plain-language advice about a product's price: { text, tip, source }.
 * The numbers are calculated by computePriceRange. Gemini only explains them,
 * so it cannot invent prices.
 */
export async function explainPrice(details) {
  const ruleBasedAnswer = { text: ruleBasedAdvice(details), source: 'rules' };
  if (!aiEnabled() || !details.range) return ruleBasedAnswer;

  // Only these facts are sent to the AI
  const otherStores = details.offers.filter((o) => !o.isCurrent).slice(0, 6);
  const facts = {
    product: details.item.title,
    thisStore: details.item.storeName,
    thisPrice: details.item.price,
    inStockHere: details.item.inStock,
    fairRange: {
      low: details.range.low,
      high: details.range.high,
      median: details.range.median,
      basedOnPrices: details.range.sampleSize,
    },
    otherStores: otherStores.map((o) => ({ store: o.storeName, price: o.price, inStock: o.inStock, discountPct: o.discountPct })),
    cheapestInStock: details.bestDeal ? { store: details.bestDeal.storeName, price: details.bestDeal.price } : null,
  };

  try {
    const result = await generateJson({
      prompt:
        'You are a friendly price advisor for shoppers in Pakistan. Using ONLY the facts below (do not invent any number), ' +
        'write "advice": 2-3 short sentences in simple English saying whether this is a good price, the fair range, ' +
        'and where to buy cheaper if anywhere. Write prices like "Rs 12,345". ' +
        'Also write "tip": one practical shopping tip for this item in Pakistan (e.g. check PTA approval, warranty, fabric quality, expiry date).\n\n' +
        JSON.stringify(facts),
      schema: {
        type: 'OBJECT',
        properties: { advice: { type: 'STRING' }, tip: { type: 'STRING' } },
        required: ['advice'],
      },
    });
    return { text: result.advice, tip: result.tip || null, source: 'gemini' };
  } catch {
    return ruleBasedAnswer;
  }
}
