// Controller for "I'm about to buy this for Rs X. Is that a good price?"
import { getListingDetails } from '../services/compareService.js';
import { searchEverywhere } from '../services/searchService.js';
import { findNearbyShops } from '../services/nearbyService.js';
import { saveHistory } from '../services/historyService.js';
import { isSameVersion, ptaStatus } from '../utils/matching.js';
import { checkPrice } from '../utils/priceCheck.js';
import { computePriceRange } from '../utils/priceRange.js';
import { ApiError, isObjectId, requirePrice } from '../utils/validate.js';
import { parseLatLng } from '../utils/geo.js';

// PTA-approved phones cost much more than non-PTA ones. If the shopper did not say which one it is
// and the stores have both, tell them how to get an exact answer.
function ptaNote(query, offers) {
  const statuses = offers.map((offer) => ptaStatus(offer.title));
  if (ptaStatus(query) || !statuses.includes('pta') || !statuses.includes('nonpta')) return null;
  return 'These prices mix PTA approved and non-PTA phones. Add "PTA approved" or "non PTA" to the product name for an exact check.';
}

// POST /api/price-check
// body: { listingId or query, price, lat, lng }
//  - listingId: checking a product from its page
//  - query:     the shopper typed the product name
export async function priceCheck(req, res) {
  const body = req.body || {};
  const price = requirePrice(body.price, 'price');
  const origin = parseLatLng(body.lat, body.lng);

  // 1. Find the same product at the stores
  let title;
  let offers;
  let range;
  let note = null;
  if (body.listingId) {
    if (!isObjectId(body.listingId)) throw new ApiError(400, 'Invalid listingId');
    const details = await getListingDetails(body.listingId);
    title = details.item.title;
    offers = details.offers;
    range = details.range;
  } else {
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    if (query.length < 2) throw new ApiError(400, 'Send a "listingId" or a product "query"');
    const found = await searchEverywhere(query);
    title = query;
    // A search for "iphone 16" also finds the Plus and Pro Max, so keep only the version that was typed
    offers = found.results.filter((offer) => isSameVersion(offer.title, query));
    range = computePriceRange(offers.filter((offer) => offer.inStock).map((offer) => offer.price));
    note = ptaNote(query, offers);
  }

  // 2. Compare the shopper's price
  const result = checkPrice(price, offers, range);

  // 3. For each cheaper store, add the address of its nearest physical branch
  if (origin && result.cheaperOptions.length > 0) {
    const storeIds = [...new Set(result.cheaperOptions.map((o) => o.store).filter(Boolean))];
    if (storeIds.length > 0) {
      const { shops } = await findNearbyShops(origin, { storeIds, radiusKm: 25, limit: 40 });
      // shops are sorted nearest first, so find() gives the nearest branch of each store
      result.cheaperOptions = result.cheaperOptions.map((option) => ({
        ...option,
        nearestBranch: shops.find((shop) => shop.storeId === option.store) || null,
      }));
    }
  }

  // 4. Remember the check for logged-in users
  await saveHistory(req.user, {
    type: 'check',
    key: `${body.listingId || title.toLowerCase()}|${price}`,
    listing: body.listingId || null,
    title,
    price,
    verdict: result.verdict,
  });

  res.json({ title, range, note, ...result });
}
