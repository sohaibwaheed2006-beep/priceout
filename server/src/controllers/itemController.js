// Controllers for the product page, AI advice, current sales and the list of stores.
import { Listing } from '../models/Listing.js';
import { getListingDetails } from '../services/compareService.js';
import { explainPrice } from '../services/aiService.js';
import { toListingCard } from '../services/searchService.js';
import { saveHistory } from '../services/historyService.js';
import { hasOpenReport } from '../services/reportService.js';
import { isOnWishlist } from '../services/wishlistService.js';
import { CATEGORIES, STORES } from '../scrapers/stores.js';
import { ApiError, parseIntParam } from '../utils/validate.js';
import { daysAgo } from '../utils/dates.js';

// Saved AI advice is reused for 12 hours
const ADVICE_KEEP_MS = 12 * 60 * 60 * 1000;

// GET /api/items/:id
export async function getItem(req, res) {
  const details = await getListingDetails(req.params.id);
  const { id, title, storeName, price } = details.item;
  await saveHistory(req.user, { type: 'product', key: id, listing: id, title, storeName, price });

  // For the "Save" and "Report" buttons: did this user already press them?
  const onWishlist = req.user ? await isOnWishlist(req.user, id) : false;
  const reported = req.user ? await hasOpenReport(req.user, id) : false;
  res.json({ ...details, onWishlist, reported });
}

// GET /api/items/:id/advice   (a separate request, because the AI is slower than the rest of the page)
export async function getAdvice(req, res) {
  const details = await getListingDetails(req.params.id);

  // The advice depends on these facts. If they have not changed, the saved advice is still correct.
  const basis = `${details.item.price}|${details.range?.low}|${details.range?.high}|${details.bestDeal?.id}`;
  const listing = await Listing.findById(details.item.id, 'aiAdvice').lean();
  const saved = listing?.aiAdvice;
  const savedIsValid =
    saved?.text && saved.basis === basis && Date.now() - new Date(saved.generatedAt) < ADVICE_KEEP_MS;
  if (savedIsValid) {
    return res.json(JSON.parse(saved.text));
  }

  // Ask the AI and save its answer for next time
  const advice = await explainPrice(details);
  if (advice.source === 'gemini') {
    await Listing.updateOne(
      { _id: details.item.id },
      { $set: { aiAdvice: { text: JSON.stringify(advice), generatedAt: new Date(), basis } } }
    );
  }
  res.json(advice);
}

// GET /api/deals?category=&limit=   real store sales seen in the last 3 days
export async function getDeals(req, res) {
  const limit = parseIntParam(req.query.limit, 'limit', { min: 1, max: 40, fallback: 12 });
  const category = req.query.category;
  if (category && !CATEGORIES.includes(category)) throw new ApiError(400, 'Unknown category');

  // In stock, seen in the last 3 days, and the "was" price is higher than the price
  const filter = {
    inStock: true,
    hidden: { $ne: true }, // not the products a manager has hidden
    lastSeen: { $gte: daysAgo(3) },
    originalPrice: { $gt: 0 },
    $expr: { $gt: ['$originalPrice', '$price'] }, // compares two fields of the same document
  };
  if (category) filter.category = category;
  const listings = await Listing.find(filter).sort({ lastSeen: -1 }).limit(500).lean();

  // Real discounts only (5% to 89%), biggest first
  const sales = listings
    .map(toListingCard)
    .filter((l) => l.discountPct >= 5 && l.discountPct < 90)
    .sort((a, b) => b.discountPct - a.discountPct);

  // Each product once (colours are separate listings) and at most 3 per store, so one shop does not fill the page
  const deals = [];
  const seenTitles = new Set();
  const countPerStore = {};
  for (const sale of sales) {
    const titleKey = `${sale.store}|${sale.title.toLowerCase()}`;
    if (seenTitles.has(titleKey)) continue;
    seenTitles.add(titleKey);

    countPerStore[sale.store] = (countPerStore[sale.store] || 0) + 1;
    if (countPerStore[sale.store] > 3) continue;

    deals.push(sale);
    if (deals.length === limit) break;
  }

  res.json({ results: deals });
}

// GET /api/stores   our stores, and how many prices we saved from each in the last 14 days
export async function getStores(req, res) {
  // $group counts the listings of each store
  const counts = await Listing.aggregate([
    { $match: { lastSeen: { $gte: daysAgo(14) } } },
    { $group: { _id: '$store', listings: { $sum: 1 }, lastSeen: { $max: '$lastSeen' } } },
  ]);

  const stores = STORES.map((store) => {
    const count = counts.find((c) => c._id === store.id);
    return {
      id: store.id,
      name: store.name,
      website: store.website,
      categories: store.categories,
      savedListings: count ? count.listings : 0,
      lastSeen: count ? count.lastSeen : null,
    };
  });

  res.json({ categories: CATEGORIES, stores });
}
