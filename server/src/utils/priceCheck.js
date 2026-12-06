// "I'm going to buy this for Rs X. Is that a good price?"
// Compares the shopper's price with the same product at other stores and with the fair range.

function formatRs(n) {
  return `Rs ${Math.round(n).toLocaleString('en-PK')}`;
}

/**
 * price:  the price the shopper is about to pay
 * offers: the same product at stores we checked ({ price, inStock, storeName, title, ... })
 * range:  the fair price range from computePriceRange (or null)
 */
export function checkPrice(price, offers, range) {
  // Only stores that have it in stock count
  const available = offers.filter((o) => o.inStock !== false && o.price > 0);

  // The cheapest store that has it
  let cheapest = null;
  for (const offer of available) {
    if (!cheapest || offer.price < cheapest.price) cheapest = offer;
  }

  // Stores cheaper than the shopper's price, cheapest first.
  // One product in several colours is several listings, so each store + title is shown only once.
  const cheaperSorted = available.filter((o) => o.price < price).sort((a, b) => a.price - b.price);
  const cheaper = [];
  const seen = new Set();
  for (const offer of cheaperSorted) {
    const key = `${offer.storeName}|${(offer.title || '').toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    cheaper.push(offer);
  }

  const saving = cheapest ? Math.max(0, price - cheapest.price) : 0;

  // Decide the verdict
  let verdict;
  let message;
  if (!cheapest && !range) {
    // Nothing to compare with
    verdict = 'UNKNOWN';
    message = 'We have no other prices for this item yet, so we cannot judge this price.';
  } else if (!cheapest || price <= cheapest.price) {
    // No store is cheaper
    if (range && price > range.high) {
      verdict = 'FAIR';
      message = `No store we checked is cheaper, but ${formatRs(price)} is above the usual range (${formatRs(range.low)} – ${formatRs(range.high)}). Try bargaining.`;
    } else {
      verdict = 'BEST';
      message = cheapest
        ? `${formatRs(price)} is the lowest price we know. Go ahead and buy it.`
        : `${formatRs(price)} is inside the normal range. Go ahead and buy it.`;
    }
  } else if (price <= cheapest.price * 1.03 || (range && price <= range.low)) {
    // A cheaper store exists, but only by 3% or less (or the price is at the low end of the range)
    verdict = 'GOOD';
    message = `Good price. ${cheapest.storeName} is only ${formatRs(saving)} cheaper.`;
  } else if (!range || price <= range.high) {
    // Inside the fair range, but a cheaper store exists
    verdict = 'FAIR';
    message = `Fair, but you can save ${formatRs(saving)} at ${cheapest.storeName} (${formatRs(cheapest.price)}).`;
  } else {
    // Above the fair range and a cheaper store exists
    verdict = 'OVERPRICED';
    message = `Too expensive. The usual price is ${formatRs(range.low)} – ${formatRs(range.high)}, and ${cheapest.storeName} sells it for ${formatRs(cheapest.price)} (save ${formatRs(saving)}).`;
  }

  return {
    verdict,
    message,
    yourPrice: price,
    cheapest,
    saving,
    savingPct: cheapest && price > 0 ? Math.round((saving / price) * 1000) / 10 : 0, // one decimal place
    cheaperOptions: cheaper.slice(0, 5),
  };
}
