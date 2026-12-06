// Product page: the same product at every store we found it, cheapest in-stock first.
// The order and the "Best deal" flag come from the server (compareService.js).
import { Link } from 'react-router-dom';
import { formatPrice, formatRelativeTime } from '../utils/format.js';
import { ExternalLinkIcon } from './Icons.jsx';
import { ProductImage } from './ProductImage.jsx';

export function CompareTable({ offers }) {
  return (
    <section className="card overflow-hidden" aria-labelledby="compare-heading">
      <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <h2 id="compare-heading" className="text-lg font-semibold">
          Prices at {offers.length} store{offers.length === 1 ? '' : 's'}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Same product, matched by brand and model</p>
      </div>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {offers.map((o) => (
          <li
            key={o.id}
            className={`flex flex-wrap items-center gap-3 px-5 py-3 sm:flex-nowrap ${
              o.isBestDeal ? 'bg-emerald-50/70 dark:bg-emerald-500/5' : ''
            }`}
          >
            <ProductImage src={o.image} category={o.category} name={o.title} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {o.storeName}
                {o.isBestDeal && (
                  <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-bold text-white">Best deal</span>
                )}
                {o.isCurrent && (
                  <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium dark:bg-slate-700">Viewing</span>
                )}
                {!o.inStock && (
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                    Out of stock
                  </span>
                )}
              </p>
              {o.isCurrent ? (
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{o.title}</p>
              ) : (
                <Link to={`/item/${o.id}`} className="block truncate text-xs text-slate-500 hover:text-brand-600 dark:text-slate-400">
                  {o.title}
                </Link>
              )}
              <p className="text-xs text-slate-400">Checked {formatRelativeTime(o.lastSeen)}</p>
            </div>
            <div className="text-right">
              <p className="font-bold tabular-nums">{formatPrice(o.price)}</p>
              {o.originalPrice && (
                <p className="text-xs text-slate-400 tabular-nums">
                  <span className="line-through">{formatPrice(o.originalPrice)}</span>{' '}
                  <span className="font-semibold text-rose-500">−{o.discountPct}%</span>
                </p>
              )}
            </div>
            <a
              href={o.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary px-3 py-2 text-xs"
              aria-label={`Open ${o.storeName} website (new tab)`}
            >
              Store <ExternalLinkIcon className="h-3.5 w-3.5" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
