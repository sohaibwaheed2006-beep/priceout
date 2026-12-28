// Product page (/item/:id): the product, its price at every store, the fair price range,
// AI advice, the price check form, nearby shops and similar items.
import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { getCategory } from '../utils/categories.js';
import { formatPrice, formatRelativeTime } from '../utils/format.js';
import { ProductImage } from '../components/ProductImage.jsx';
import { ItemActions } from '../components/ItemActions.jsx';
import { ListingCard } from '../components/ListingCard.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';
import { EmptyState, ErrorState } from '../components/StateMessages.jsx';
import { CompareTable } from '../components/CompareTable.jsx';
import { PriceRangeCard } from '../components/PriceRangeCard.jsx';
import { AdviceCard } from '../components/AdviceCard.jsx';
import { PriceCheckPanel } from '../components/PriceCheckPanel.jsx';
import { NearbyShops } from '../components/NearbyShops.jsx';
import { AlertIcon, ExternalLinkIcon } from '../components/Icons.jsx';

export default function ItemPage() {
  const { id } = useParams(); // the :id part of the address
  const { data, loading, error, retry } = useFetch((signal) => api.getItem(id, { signal }), [id]);
  useDocumentTitle(data?.item.title);

  // While loading (the first product, or another one after it), or when it failed,
  // show that instead of the page
  if (loading && data?.item.id !== id) return <PageSkeleton />;
  if (error) {
    return (
      <div className="container-page py-16">
        {error.status === 404 ? (
          <EmptyState
            title="Item not found"
            message="It may have been removed from the store."
            action={<Link to="/" className="btn-primary">Back to home</Link>}
          />
        ) : (
          <ErrorState title="Could not load this item" error={error} onRetry={retry} />
        )}
      </div>
    );
  }

  const { item, offers, bestDeal, alternative, similar, range, similarRange, onWishlist, reported } = data;
  const category = getCategory(item.category);
  // Stores that have it in stock: their nearest branches are listed under "Buy it in person"
  const storeIds = [...new Set(offers.filter((o) => o.inStock).map((o) => o.store))];

  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-slate-500 dark:text-slate-400">
        <Link to="/" className="hover:text-brand-600">Home</Link>
        <span className="mx-2">/</span>
        <Link
          to={`/search?q=${encodeURIComponent(item.title.split(' ').slice(0, 3).join(' '))}&category=${item.category || ''}`}
          className="hover:text-brand-600"
        >
          {category.label}
        </Link>
      </nav>

      {/* Header */}
      <section className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        <ProductImage src={item.image} category={item.category} name={item.title} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold tracking-wide text-brand-600 uppercase dark:text-brand-400">{item.storeName}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{item.title}</h1>
          <div className="mt-3 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold tabular-nums">{formatPrice(item.price)}</span>
            {item.originalPrice && (
              <span className="text-slate-400 tabular-nums line-through">{formatPrice(item.originalPrice)}</span>
            )}
            {item.discountPct > 0 && (
              <span className="rounded-full bg-rose-500 px-2 py-0.5 text-sm font-bold text-white">−{item.discountPct}% sale</span>
            )}
            <span className={`text-sm font-semibold ${item.inStock ? 'text-emerald-600' : 'text-rose-600'}`}>
              {item.inStock ? 'In stock' : 'Out of stock'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">Price checked {formatRelativeTime(item.lastSeen)}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
              Open on {item.storeName} <ExternalLinkIcon className="h-4 w-4" />
            </a>
            {/* key: another product starts with its own "saved" and "reported" state */}
            <ItemActions key={item.id} item={item} onWishlist={onWishlist} reported={reported} />
          </div>
        </div>
      </section>

      {/* Out of stock -> where to get it instead */}
      {!item.inStock && (
        <section
          className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-500/10"
          role="alert"
        >
          <AlertIcon className="h-6 w-6 shrink-0 text-amber-600" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold text-amber-900 dark:text-amber-200">Out of stock at {item.storeName}</p>
            {alternative ? (
              <p className="text-amber-800 dark:text-amber-300">
                {alternative.storeName} has it in stock for <strong>{formatPrice(alternative.price)}</strong>. The address of
                their nearest branch is listed below.
              </p>
            ) : (
              <p className="text-amber-800 dark:text-amber-300">No other store we checked has it in stock right now.</p>
            )}
          </div>
          {alternative && (
            <Link to={`/item/${alternative.id}`} className="btn-primary">
              View at {alternative.storeName}
            </Link>
          )}
        </section>
      )}

      {/* Another store is cheaper */}
      {bestDeal && item.inStock && bestDeal.id !== item.id && (
        <p className="mt-4 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
          Cheaper at <strong>{bestDeal.storeName}</strong>: {formatPrice(bestDeal.price)} (save{' '}
          {formatPrice(item.price - bestDeal.price)}).{' '}
          <Link to={`/item/${bestDeal.id}`} className="font-semibold underline">
            View it
          </Link>
        </p>
      )}

      {/* Left: prices at every store + price check. Right: fair range + AI advice */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <CompareTable offers={offers} />
          {/* key: opening another product starts with an empty form, so an old verdict never stays on screen */}
          <PriceCheckPanel key={item.id} listing={item} />
        </div>
        <div className="space-y-6">
          <PriceRangeCard range={range} price={item.price} offers={offers} similarRange={similarRange} />
          <AdviceCard listingId={item.id} />
        </div>
      </div>

      <section className="mt-10" aria-labelledby="nearby-heading">
        <h2 id="nearby-heading" className="text-2xl font-bold tracking-tight">
          {alternative ? 'Get it nearby' : 'Buy it in person'}
        </h2>
        <p className="mt-1 mb-4 text-sm text-slate-600 dark:text-slate-400">
          Addresses of the nearest branches of the stores that have it in stock, or shops that sell{' '}
          {category.label.toLowerCase()}.
        </p>
        <NearbyShops storeIds={storeIds} kind={item.category || undefined} limit={10} />
      </section>

      {similar.length > 0 && (
        <section className="mt-10" aria-labelledby="similar-heading">
          <h2 id="similar-heading" className="mb-4 text-2xl font-bold tracking-tight">
            Similar items
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {similar.slice(0, 8).map((s) => (
              <ListingCard key={s.id} listing={s} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
