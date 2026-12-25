// Searching all stores, saving the results in MongoDB, and reusing them for 6 hours.
import { config } from '../config/env.js';
import { Listing } from '../models/Listing.js';
import { ListingPrice } from '../models/ListingPrice.js';
import { SearchCache } from '../models/SearchCache.js';
import { searchStores } from '../scrapers/index.js';
import { ApiError, escapeRegex } from '../utils/validate.js';
import { guessCategory, isRelevant, tokenize } from '../utils/matching.js';
import { computePriceRange } from '../utils/priceRange.js';
import { startOfDayUTC } from '../utils/dates.js';

const CACHE_TIME_MS = config.searchCacheHours * 60 * 60 * 1000;

// "  Lawn   SUIT " -> "lawn suit"
function cleanQuery(q) {
  return String(q || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 80);
}

// Ascending price, but in-stock items always come before out-of-stock ones
function byStockThenPrice(a, b) {
  return b.inStock - a.inStock || a.price - b.price;
}

/** The shape of one listing as the website receives it. */
export function toListingCard(listing) {
  const onSale = listing.originalPrice > listing.price;
  return {
    id: String(listing._id),
    store: listing.store,
    storeName: listing.storeName,
    title: listing.title,
    url: listing.url,
    image: listing.image || null,
    price: listing.price,
    originalPrice: listing.originalPrice || null,
    discountPct: onSale ? Math.round((1 - listing.price / listing.originalPrice) * 100) : 0,
    inStock: listing.inStock,
    category: listing.category,
    lastSeen: listing.lastSeen,
  };
}

/**
 * Saves scraped items in MongoDB:
 *  - "listings": insert new products, update existing ones (matched by URL)
 *  - "listingprices": today's price of each product (one row per product per day)
 * Returns the saved listings.
 */
export async function saveItems(items, category) {
  if (items.length === 0) return [];
  const now = new Date();

  // bulkWrite sends all the updates to MongoDB in one go. upsert = insert if it does not exist yet.
  const listingUpdates = items.map((item) => ({
    updateOne: {
      filter: { url: item.url },
      update: {
        $set: {
          store: item.store,
          storeName: item.storeName,
          title: item.title,
          image: item.image,
          price: item.price,
          originalPrice: item.originalPrice || null,
          inStock: item.inStock,
          lastSeen: now,
        },
        $setOnInsert: { category }, // the category is only set the first time
      },
      upsert: true,
    },
  }));
  await Listing.bulkWrite(listingUpdates);

  // Read the saved listings back (we need their _id) and record today's price for each
  const saved = await Listing.find({ url: { $in: items.map((item) => item.url) } }).lean();
  const today = startOfDayUTC(now);
  const priceUpdates = saved.map((listing) => ({
    updateOne: {
      filter: { listing: listing._id, date: today },
      update: { $set: { price: listing.price, inStock: listing.inStock } },
      upsert: true,
    },
  }));
  await ListingPrice.bulkWrite(priceUpdates);

  return saved;
}

// The answer sent to the website for a search
function buildResult({ query, category, listings, statuses, fetchedAt, source }) {
  // Products that a manager has hidden are left out
  const visible = listings.filter((listing) => !listing.hidden);
  const results = visible.map(toListingCard).sort(byStockThenPrice);
  const inStockPrices = results.filter((r) => r.inStock).map((r) => r.price);
  return {
    query,
    category,
    source, // "live" = just asked the stores, "cache" = saved answer, "stale" = stores down, old answer
    fetchedAt,
    statuses,
    count: results.length,
    range: computePriceRange(inStockPrices),
    results,
  };
}

/**
 * Searches every store that sells this kind of product.
 *  1. A saved answer younger than 6 hours is reused (source "cache").
 *  2. Otherwise all stores are asked live (source "live").
 *  3. If every store fails, the last saved answer is shown and marked "stale".
 *     Without a saved answer the shopper gets an error, and nothing is saved, so the next search tries again.
 */
export async function searchEverywhere(rawQuery, { category = null, refresh = false } = {}) {
  const query = cleanQuery(rawQuery);
  const cat = category || guessCategory(query);
  const key = `${query}|${cat || 'all'}`;

  // 1. Saved answer?
  const cached = await SearchCache.findOne({ key }).populate('listings').lean();
  if (cached) {
    cached.listings = cached.listings.filter(Boolean); // drop listings that were deleted
  }
  const cacheIsFresh = cached && Date.now() - cached.fetchedAt.getTime() < CACHE_TIME_MS;
  if (cacheIsFresh && !refresh) {
    return buildResult({ ...cached, source: 'cache' });
  }

  // 2. Ask the stores
  const { items, statuses } = await searchStores(query, cat);

  // 3. No store answered: show the old answer if we have one
  const anyStoreAnswered = statuses.some((s) => s.ok);
  if (!anyStoreAnswered) {
    if (cached) return buildResult({ ...cached, statuses, source: 'stale' });
    throw new ApiError(503, 'The stores could not be reached right now. Please try again in a minute.');
  }

  // Keep only results that really match the search, save them and remember this search
  const relevant = items.filter((item) => isRelevant(item.title, query));
  const saved = await saveItems(relevant, cat);
  const fetchedAt = new Date();
  await SearchCache.updateOne(
    { key },
    { $set: { query, category: cat, listings: saved.map((l) => l._id), statuses, fetchedAt } },
    { upsert: true }
  );
  return buildResult({ query, category: cat, listings: saved, statuses, fetchedAt, source: 'live' });
}

/** Suggestions while typing: only from listings already in MongoDB (the stores are not contacted). */
export async function suggestFromSaved(rawQuery, limit = 6) {
  const words = tokenize(rawQuery).slice(0, 5);
  if (words.length === 0) return [];

  // Every word must appear somewhere in the title (case-insensitive)
  const conditions = words.map((word) => ({ title: new RegExp(escapeRegex(word), 'i') }));
  conditions.push({ hidden: { $ne: true } }); // not the products a manager has hidden
  const listings = await Listing.find({ $and: conditions }).sort({ lastSeen: -1 }).limit(limit).lean();
  return listings.map(toListingCard);
}
