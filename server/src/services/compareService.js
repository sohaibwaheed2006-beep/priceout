// Everything the product page needs: the same product at other stores, the best deal,
// a store that has it when this one is out of stock, similar items and the fair price range.
import { Listing } from '../models/Listing.js';
import { ListingPrice } from '../models/ListingPrice.js';
import { ApiError, isObjectId } from '../utils/validate.js';
import { daysAgo } from '../utils/dates.js';
import {
  SAME_PRODUCT_THRESHOLD,
  SIMILAR_THRESHOLD,
  isPtaPriceGap,
  searchQueryFromTitle,
  similarity,
  tokenize,
} from '../utils/matching.js';
import { computePriceRange } from '../utils/priceRange.js';
import { searchEverywhere, toListingCard } from './searchService.js';

// Listings not seen for 2 weeks have old prices, so they are ignored
const RECENT_DAYS = 14;

async function findListingOr404(id) {
  if (!isObjectId(id)) throw new ApiError(400, 'Invalid item id');
  const listing = await Listing.findById(id).lean();
  if (!listing || listing.hidden) throw new ApiError(404, 'Item not found');
  return listing;
}

/**
 * Finds saved listings that are the same product at other stores, and similar products.
 * Step 1: MongoDB text search gives possible matches.
 * Step 2: our similarity() score decides which ones are really the same product.
 */
async function findMatches(listing) {
  const words = tokenize(listing.title).slice(0, 10).join(' ');
  if (!words) return { same: [], similar: [] };

  const candidates = await Listing.find(
    {
      $text: { $search: words },
      _id: { $ne: listing._id },
      lastSeen: { $gte: daysAgo(RECENT_DAYS) },
      hidden: { $ne: true }, // not the products a manager has hidden
    },
    { score: { $meta: 'textScore' } }
  )
    .sort({ score: { $meta: 'textScore' } })
    .limit(300)
    .lean();

  // Score every candidate (PTA-approved and non-PTA versions of a phone are never compared)
  const scored = candidates
    .filter((doc) => !isPtaPriceGap(listing, doc))
    .map((doc) => ({ doc, score: similarity(listing.title, doc.title) }));

  // Same product: high score and a different store. Only the cheapest listing of each store is kept.
  const sameSorted = scored
    .filter((s) => s.score >= SAME_PRODUCT_THRESHOLD && s.doc.store !== listing.store)
    .map((s) => s.doc)
    .sort((a, b) => a.price - b.price);
  const same = [];
  for (const doc of sameSorted) {
    const storeAlreadyListed = same.some((d) => d.store === doc.store);
    if (!storeAlreadyListed) same.push(doc);
  }

  // Similar product: medium score, best matches first, at most 8
  const similar = scored
    .filter((s) => s.score >= SIMILAR_THRESHOLD && s.score < SAME_PRODUCT_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((s) => s.doc);

  return { same, similar };
}

// Every in-stock price saved for these listings in the last 90 days (one per listing per day)
async function savedPrices(listingIds) {
  const rows = await ListingPrice.find(
    { listing: { $in: listingIds }, date: { $gte: daysAgo(89) }, inStock: { $ne: false } },
    { price: 1, _id: 0 }
  ).lean();
  return rows.map((row) => row.price);
}

export async function getListingDetails(id) {
  const listing = await findListingOr404(id);

  // 1. Same product at other stores
  let { same, similar } = await findMatches(listing);
  if (same.length < 2) {
    // Not enough comparisons saved yet: ask the stores now (the answer is cached), then look again
    try {
      await searchEverywhere(searchQueryFromTitle(listing.title), { category: listing.category });
      ({ same, similar } = await findMatches(listing));
    } catch {
      // Stores unreachable: show what we already have
    }
  }

  // 2. All offers (this listing + the same product elsewhere): in stock first, then cheapest first
  const offerDocs = [listing, ...same];
  const offers = offerDocs.map((doc) => ({ ...toListingCard(doc), isCurrent: doc._id.equals(listing._id) }));
  offers.sort((a, b) => b.inStock - a.inStock || a.price - b.price);

  // 3. Best deal = the first offer that is in stock (the list is already sorted)
  const best = offers.find((o) => o.inStock) || null;
  for (const offer of offers) {
    offer.isBestDeal = offer === best;
  }

  // 4. Fair price range from today's prices plus every saved price of this product
  const todayPrices = offers.filter((o) => o.inStock).map((o) => o.price);
  const historyPrices = await savedPrices(offerDocs.map((doc) => doc._id));
  const range = computePriceRange([...todayPrices, ...historyPrices]);
  const similarRange = computePriceRange(similar.filter((s) => s.inStock).map((s) => s.price));

  return {
    item: toListingCard(listing),
    offers,
    bestDeal: best,
    alternative: listing.inStock ? null : best, // out of stock here -> cheapest store that has it
    similar: similar.map(toListingCard),
    range,
    similarRange,
  };
}
