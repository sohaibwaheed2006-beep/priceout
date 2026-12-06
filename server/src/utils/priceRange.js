// Works out the "fair price range" of a product from every price we have saved for it.
// The numbers come only from real saved prices. The AI later only explains them.

// Value at position p (0..1) of a sorted list, e.g. p = 0.5 is the median.
// If the position falls between two prices, we take the value in between.
function percentile(sorted, p) {
  if (sorted.length === 1) return sorted[0];
  const index = (sorted.length - 1) * p;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

// Rounds to a price a shop would use:
// to Rs 10 under 1,000, Rs 50 under 10,000, Rs 100 under 1 lac, otherwise Rs 500
export function roundPrice(n) {
  let step;
  if (n < 1000) step = 10;
  else if (n < 10000) step = 50;
  else if (n < 100000) step = 100;
  else step = 500;
  return Math.round(n / step) * step;
}

/**
 * prices: every saved price of the product (all stores, every day it was seen)
 * Returns null when there are no prices, otherwise:
 * { low, high, median, average, min, max, sampleSize, outliersRemoved, confidence }
 * low..high is the fair range.
 */
export function computePriceRange(prices) {
  // 1. Keep only real positive numbers and sort them from low to high
  const clean = (prices || []).filter((p) => Number.isFinite(p) && p > 0).sort((a, b) => a - b);
  if (clean.length === 0) return null;

  // 2. Remove unusual prices (wrong listings, bundles) with the 1.5 x IQR rule.
  //    IQR = distance between the 25th and 75th percentile.
  let kept = clean;
  if (clean.length >= 4) {
    const q1 = percentile(clean, 0.25);
    const q3 = percentile(clean, 0.75);
    const iqr = q3 - q1;
    kept = clean.filter((p) => p >= q1 - 1.5 * iqr && p <= q3 + 1.5 * iqr);
  }

  // 3. Fair range = 25th to 75th percentile (the middle half of the prices)
  const count = kept.length;
  const median = percentile(kept, 0.5);
  let low = percentile(kept, 0.25);
  let high = percentile(kept, 0.75);

  // With only 1-2 prices (or almost no spread) use 5% below and above the median
  if (count < 3 || high - low < median * 0.02) {
    low = Math.min(low, median * 0.95);
    high = Math.max(high, median * 1.05);
  }

  // 4. How much we trust the range depends on how many prices we have
  let confidence = 'low';
  if (count >= 8) confidence = 'high';
  else if (count >= 3) confidence = 'medium';

  let sum = 0;
  for (const p of kept) sum += p;

  return {
    low: roundPrice(low),
    high: roundPrice(high),
    median: roundPrice(median),
    average: roundPrice(sum / count),
    min: kept[0],
    max: kept[count - 1],
    sampleSize: count,
    outliersRemoved: clean.length - count,
    confidence,
  };
}
