// Search results page: asks every store for the search words (GET /api/search)
// and lets the shopper filter and sort the results.
// The search is kept in the address: /search?q=kurta&category=fashion&max=3000
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SearchBar } from '../components/SearchBar.jsx';
import { ListingCard } from '../components/ListingCard.jsx';
import { ListingGridSkeleton } from '../components/Skeleton.jsx';
import { EmptyState, ErrorState } from '../components/StateMessages.jsx';
import { StoreStatusBar } from '../components/StoreStatusBar.jsx';
import { PriceRangeCard } from '../components/PriceRangeCard.jsx';
import { DescribeDialog } from '../components/DescribeDialog.jsx';
import { ChatIcon, RefreshIcon } from '../components/Icons.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { CATEGORIES } from '../utils/categories.js';
import { formatPrice, formatRelativeTime } from '../utils/format.js';

// Sort options. In-stock items stay before out-of-stock ones when sorting by price.
const SORTS = {
  'price-asc': { label: 'Price: low to high', fn: (a, b) => b.inStock - a.inStock || a.price - b.price },
  'price-desc': { label: 'Price: high to low', fn: (a, b) => b.inStock - a.inStock || b.price - a.price },
  discount: { label: 'Biggest sale', fn: (a, b) => b.discountPct - a.discountPct },
};

export default function SearchPage() {
  // Values from the address bar
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') || '').trim();
  const category = params.get('category') || '';
  const [describeOpen, setDescribeOpen] = useState(false);

  useDocumentTitle(query ? `Prices for “${query}”` : 'Search');

  // Changes the category in the address (which starts a new search)
  const setCategory = (id) => {
    const next = new URLSearchParams(params);
    if (id) next.set('category', id);
    else next.delete('category');
    setParams(next);
  };

  return (
    <div className="container-page py-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-2 sm:flex-row">
        <SearchBar initialQuery={query} className="flex-1" />
        <button type="button" onClick={() => setDescribeOpen(true)} className="btn-secondary">
          <ChatIcon className="h-4 w-4" /> Describe it
        </button>
      </div>

      <div className="mt-5 flex flex-wrap justify-center gap-2" role="group" aria-label="Category">
        <button type="button" onClick={() => setCategory('')} aria-pressed={!category} className={!category ? 'chip-active' : 'chip'}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            aria-pressed={category === c.id}
            className={category === c.id ? 'chip-active' : 'chip'}
          >
            <span className="mr-1" aria-hidden="true">
              {c.icon}
            </span>
            {c.label}
          </button>
        ))}
      </div>

      {/* key: a new search starts with an empty results area, so the products of the
          previous search never stay on screen while the stores are being checked */}
      {query ? (
        <SearchResults key={`${query}|${category}`} query={query} category={category} />
      ) : (
        <div className="mt-10">
          <EmptyState title="What are you looking for?" message="Type a product name, or describe it in your own words." />
        </div>
      )}

      <DescribeDialog open={describeOpen} onClose={() => setDescribeOpen(false)} />
    </div>
  );
}

// The results of one search: the listings with the filters beside them
function SearchResults({ query, category }) {
  const [params, setParams] = useSearchParams();
  const max = Number(params.get('max')) || null; // budget from "Describe it"
  const min = Number(params.get('min')) || null;

  const [refresh, setRefresh] = useState(0); // how many times "Check stores again" was clicked
  // Filters in the side panel (only change what is shown, no new request)
  const [store, setStore] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState('price-asc');

  // Ask the server when the results open, and again after each "Check stores again"
  const { data, loading, error, retry } = useFetch(
    (signal) =>
      query.length >= 2
        ? api.search(query, { category: category || undefined, refresh: refresh > 0, signal })
        : Promise.resolve(null),
    [refresh]
  );

  const results = data ? data.results : [];

  // The stores that appear in the results, for the "Store" drop-down: [[id, name], ...]
  const stores = [];
  for (const r of results) {
    if (!stores.some(([id]) => id === r.store)) stores.push([r.store, r.storeName]);
  }

  // Apply the side panel filters and the chosen sort order
  const shown = results
    .filter(
      (r) =>
        (store === 'all' || r.store === store) &&
        (!inStockOnly || r.inStock) &&
        (!max || r.price <= max) &&
        (!min || r.price >= min)
    )
    .sort(SORTS[sort].fn);

  return (
    <>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Prices for “{query}”</h1>
          {data && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
              {shown.length} of {results.length} listings
              {max ? ` · under ${formatPrice(max)}` : ''}
              {min ? ` · over ${formatPrice(min)}` : ''} · checked {formatRelativeTime(data.fetchedAt)}
              {data.source === 'cache' ? ' (saved)' : ''}
            </p>
          )}
        </div>
        {data && (
          <button type="button" onClick={() => setRefresh((n) => n + 1)} disabled={loading} className="btn-ghost text-sm">
            <RefreshIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Check stores again
          </button>
        )}
      </div>

      {/* Every store failed, so the server sent the last saved prices */}
      {data?.source === 'stale' && (
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200" role="alert">
          The stores could not be reached right now, so these are the last saved prices.
        </p>
      )}

      {/* One of: error, loading, nothing found, or the results with the side panel */}
      <div className="mt-6">
        {error ? (
          <ErrorState title="Search failed" error={error} onRetry={retry} />
        ) : loading && !data ? (
          <>
            <p className="mb-4 text-sm text-slate-500" role="status">
              Checking stores live… this takes a few seconds the first time.
            </p>
            <ListingGridSkeleton count={8} />
          </>
        ) : results.length === 0 ? (
          <>
            <StoreStatusBar statuses={data?.statuses} />
            <div className="mt-4">
              <EmptyState
                title={`No store has “${query}” right now`}
                message="Try a shorter name, a brand, or a different category. You can also describe it in your own words."
                action={
                  <Link to="/" className="btn-primary">
                    Back to home
                  </Link>
                }
              />
            </div>
          </>
        ) : (
          <div className={`grid grid-cols-1 gap-6 lg:grid-cols-4 ${loading ? 'opacity-60' : ''}`}>
            <aside className="space-y-4 lg:col-span-1">
              <PriceRangeCard
                range={data.range}
                title="Typical price of these results"
                note="Results can mix models and sizes. Open an item for its exact fair price range."
                compact
              />
              <div className="card space-y-3 p-4 text-sm">
                <div>
                  <label htmlFor="store-filter" className="font-medium">
                    Store
                  </label>
                  <select id="store-filter" value={store} onChange={(e) => setStore(e.target.value)} className="input mt-1">
                    <option value="all">All stores ({stores.length})</option>
                    {stores.map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="sort" className="font-medium">
                    Sort
                  </label>
                  <select id="sort" value={sort} onChange={(e) => setSort(e.target.value)} className="input mt-1">
                    {Object.entries(SORTS).map(([value, { label }]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="accent-brand-600" />
                  In stock only
                </label>
                {(max || min) && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.delete('max');
                      next.delete('min');
                      setParams(next);
                    }}
                    className="text-xs font-semibold text-brand-700 underline dark:text-brand-300"
                  >
                    Remove budget filter
                  </button>
                )}
              </div>
              <StoreStatusBar statuses={data.statuses} />
            </aside>
            <div className="lg:col-span-3">
              {shown.length === 0 ? (
                <EmptyState title="Nothing matches these filters" message="Remove a filter to see more listings." />
              ) : (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                  {shown.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
