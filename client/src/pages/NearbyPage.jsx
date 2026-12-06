// "Shops near me" page: real shops around the shopper, filtered by category or "has a sale".
// The filters are kept in the address (?kind=fashion&sale=1), so the page can be shared or bookmarked.
import { useSearchParams } from 'react-router-dom';
import { NearbyShops } from '../components/NearbyShops.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { CATEGORIES } from '../utils/categories.js';

export default function NearbyPage() {
  useDocumentTitle('Shops near me');
  const [params, setParams] = useSearchParams();
  const kind = params.get('kind') || '';
  const saleOnly = params.get('sale') === '1';

  // Current online sales. For each store we keep its biggest discount,
  // so its physical branches can show a "SALE up to -X%" badge.
  const { data: deals } = useFetch((signal) => api.deals({ limit: 40, signal }), []);
  const salesByStore = {};
  for (const deal of deals ? deals.results : []) {
    salesByStore[deal.store] = Math.max(salesByStore[deal.store] || 0, deal.discountPct);
  }

  // Changes one filter in the address (empty value removes it)
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Shops near me</h1>
      <p className="mt-1 text-slate-600 dark:text-slate-400">
        Real shops with their addresses, nearest first. Branches of stores with a sale today are marked.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Shop type">
        <button type="button" onClick={() => update('kind', '')} aria-pressed={!kind} className={!kind ? 'chip-active' : 'chip'}>
          All shops
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => update('kind', c.id)}
            aria-pressed={kind === c.id}
            className={kind === c.id ? 'chip-active' : 'chip'}
          >
            <span className="mr-1" aria-hidden="true">
              {c.icon}
            </span>
            {c.label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={saleOnly} onChange={(e) => update('sale', e.target.checked ? '1' : '')} className="accent-rose-500" />
          Only shops with a sale
        </label>
      </div>

      <div className="mt-5">
        <NearbyShops
          kind={kind || undefined}
          storeIds={saleOnly ? Object.keys(salesByStore) : undefined}
          salesByStore={salesByStore}
          saleOnly={saleOnly}
          radius={10}
          limit={40}
        />
      </div>
    </div>
  );
}
