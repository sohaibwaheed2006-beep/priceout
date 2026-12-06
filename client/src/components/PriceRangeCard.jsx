// Shows the fair price range calculated on the server (utils/priceRange.js).
// The bar goes from the lowest to the highest price. The green band is the fair range,
// the dots are the stores and the dark marker is the price being judged.
import { formatPrice } from '../utils/format.js';

const CONFIDENCE_TEXT = {
  high: 'High confidence: many prices agree',
  medium: 'Medium confidence',
  low: 'Low confidence: only a few prices so far',
};

export function PriceRangeCard({ range, price, offers = [], similarRange, title = 'Fair price range', note, compact = false }) {
  if (!range) {
    return (
      <section className="card p-5">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Not enough prices saved yet to work out a fair range. It appears once a few stores have this item.
        </p>
      </section>
    );
  }

  // The two ends of the bar: the lowest and highest price we will draw
  const values = [range.min, range.max, range.low, range.high, price, ...offers.map((o) => o.price)].filter((v) => v > 0);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  // Where a price sits on the bar, as a CSS percentage from the left (0% to 100%)
  const pos = (v) => `${Math.min(100, Math.max(0, ((v - lo) / span) * 100))}%`;

  // Is the price being judged below, inside or above the fair range?
  let position = null;
  if (price != null) {
    if (price < range.low) position = { text: 'Below the fair range: a good deal', tone: 'text-emerald-600 dark:text-emerald-400' };
    else if (price > range.high) position = { text: 'Above the fair range: overpriced', tone: 'text-rose-600 dark:text-rose-400' };
    else position = { text: 'Inside the fair range', tone: 'text-sky-600 dark:text-sky-400' };
  }

  return (
    <section className="card p-5" aria-labelledby="range-heading">
      <h2 id="range-heading" className="text-lg font-semibold">
        {title}
      </h2>
      <p className={`mt-1 font-bold tracking-tight tabular-nums ${compact ? 'text-xl' : 'text-3xl'}`}>
        {formatPrice(range.low)} <span className="text-slate-400">–</span> {formatPrice(range.high)}
      </p>
      {note && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{note}</p>}
      {position && <p className={`mt-1 text-sm font-semibold ${position.tone}`}>{position.text}</p>}

      <div className="relative mt-8 mb-8 h-3 rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
        <div
          className="absolute inset-y-0 rounded-full bg-emerald-400/70"
          style={{ left: pos(range.low), right: `calc(100% - ${pos(range.high)})` }}
        />
        {offers
          .filter((o) => o.price > 0)
          .map((o) => (
            <span
              key={o.id}
              title={`${o.storeName}: ${formatPrice(o.price)}`}
              className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                o.inStock ? 'bg-brand-500' : 'bg-slate-400'
              }`}
              style={{ left: pos(o.price) }}
            />
          ))}
        {price != null && (
          <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: pos(price) }}>
            <span className="block h-6 w-1.5 rounded-full bg-slate-900 dark:bg-white" />
            <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-semibold whitespace-nowrap">This</span>
          </span>
        )}
        <span className="absolute top-5 left-0 text-xs text-slate-500 tabular-nums">{formatPrice(lo)}</span>
        <span className="absolute top-5 right-0 text-xs text-slate-500 tabular-nums">{formatPrice(hi)}</span>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <dt className="text-xs text-slate-500 dark:text-slate-400">Average</dt>
          <dd className="font-semibold tabular-nums">{formatPrice(range.average)}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <dt className="text-xs text-slate-500 dark:text-slate-400">Middle price</dt>
          <dd className="font-semibold tabular-nums">{formatPrice(range.median)}</dd>
        </div>
      </dl>

      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        From {range.sampleSize} saved prices
        {range.outliersRemoved ? `, ${range.outliersRemoved} unusual price${range.outliersRemoved > 1 ? 's' : ''} ignored` : ''}.{' '}
        {CONFIDENCE_TEXT[range.confidence]}.
      </p>
      {similarRange && (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Similar items sell for {formatPrice(similarRange.low)} – {formatPrice(similarRange.high)}.
        </p>
      )}

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-medium text-brand-700 select-none dark:text-brand-300">
          How is the range worked out?
        </summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-600 dark:text-slate-400">
          <li>Collect every price saved for this product: all stores, every day it was seen.</li>
          <li>Drop unusual prices (more than 1.5 × IQR outside the middle half).</li>
          <li>With only 1–2 prices, use ±5% around the middle price.</li>
          <li>The fair range is the 25th to 75th percentile, rounded to shop-friendly numbers.</li>
          <li>The AI only explains these numbers; it never invents prices.</li>
        </ol>
      </details>
    </section>
  );
}
