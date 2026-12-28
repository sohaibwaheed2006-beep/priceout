// Dashboard > Products (/dashboard/products), for managers and admins:
// find saved products and hide the wrong ones from the website, or show them again.
// The filters are in the address (?q=iphone&status=hidden&page=2), so the back button works.
import { Link, useSearchParams } from 'react-router-dom';
import { useAction } from '../../hooks/useAction.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { api } from '../../services/api.js';
import { ActionMessage } from '../../components/ActionMessage.jsx';
import { EmptyState, ErrorState } from '../../components/StateMessages.jsx';
import { ProductImage } from '../../components/ProductImage.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { formatPrice, formatRelativeTime } from '../../utils/format.js';

export default function ProductsPage() {
  useDocumentTitle('Manage products');
  const [params, setParams] = useSearchParams();
  const filters = {
    q: params.get('q') || '',
    status: params.get('status') || 'all',
    store: params.get('store') || '',
    page: params.get('page') || '1',
  };

  const { data, error, retry } = useFetch((signal) => api.manageProducts(filters, { signal }), Object.values(filters));
  const { data: storeData } = useFetch((signal) => api.stores({ signal }), []);
  const { message, busy, run } = useAction(retry);

  // Changes one filter in the address. A new filter starts at page 1 again.
  const setFilter = (name, value) => {
    const next = new URLSearchParams(params);
    if (name !== 'page') next.delete('page');
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  };

  const search = (e) => {
    e.preventDefault();
    setFilter('q', new FormData(e.target).get('q').trim());
  };

  const toggle = (product) =>
    run(
      () => api.setProductHidden(product.id, !product.hidden),
      product.hidden ? `"${product.title}" is on the website again.` : `"${product.title}" is now hidden from the website.`
    );

  return (
    <section aria-labelledby="products-title">
      <h2 id="products-title" className="text-lg font-bold tracking-tight">
        Products
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Hide products with a wrong title or price, so shoppers do not see them.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_11rem_12rem]">
        <form onSubmit={search} className="flex gap-2 sm:col-span-2 xl:col-span-1">
          {/* key: the box shows the right words after the back button or a link */}
          <input
            key={filters.q}
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="Search by title"
            aria-label="Search by title"
            maxLength={80}
            className="input"
          />
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>
        <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Status" className="input">
          <option value="all">All products</option>
          <option value="visible">On the website</option>
          <option value="hidden">Hidden</option>
          <option value="outofstock">Out of stock</option>
        </select>
        <select value={filters.store} onChange={(e) => setFilter('store', e.target.value)} aria-label="Store" className="input">
          <option value="">All stores</option>
          {storeData?.stores.map((store) => (
            <option key={store.id} value={store.id}>
              {store.name}
            </option>
          ))}
        </select>
      </div>

      <ActionMessage message={message} />

      <div className="mt-4">
        {error ? (
          <ErrorState title="Could not load the products" error={error} onRetry={retry} />
        ) : !data ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : data.results.length === 0 ? (
          <EmptyState title="No products found" message="Try other words or another filter." />
        ) : (
          <>
            <ProductTable products={data.results} busy={busy} onToggle={toggle} />
            <Pages data={data} onChange={(page) => setFilter('page', String(page))} />
          </>
        )}
      </div>
    </section>
  );
}

function ProductTable({ products, busy, onToggle }) {
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <tr>
            <th className="px-4 py-3 font-medium">Product</th>
            <th className="hidden px-4 py-3 text-right font-medium sm:table-cell">Price</th>
            <th className="hidden px-4 py-3 font-medium md:table-cell">Checked</th>
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Status</th>
            <th className="px-4 py-3">
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {products.map((product) => (
            <tr key={product.id}>
              <td className="w-full max-w-0 px-4 py-3">
                <div className="flex items-center gap-3">
                  <ProductImage src={product.image} category={product.category} name="" size="sm" />
                  <div className="min-w-0">
                    <ProductTitle product={product} />
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {product.storeName}
                      <span className="sm:hidden"> · {formatPrice(product.price)}</span>
                    </p>
                    <div className="mt-1 sm:hidden">
                      <Status product={product} />
                    </div>
                  </div>
                </div>
              </td>
              <td className="hidden px-4 py-3 text-right whitespace-nowrap tabular-nums sm:table-cell">{formatPrice(product.price)}</td>
              <td className="hidden px-4 py-3 whitespace-nowrap text-slate-500 md:table-cell dark:text-slate-400">
                {formatRelativeTime(product.lastSeen)}
              </td>
              <td className="hidden px-4 py-3 whitespace-nowrap sm:table-cell">
                <Status product={product} />
              </td>
              <td className="px-4 py-3 text-right">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onToggle(product)}
                  aria-label={`${product.hidden ? 'Show' : 'Hide'} ${product.title}`}
                  className="btn-secondary px-3 py-1.5"
                >
                  {product.hidden ? 'Show' : 'Hide'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// A hidden product has no page on the website, so its title is not a link
function ProductTitle({ product }) {
  if (product.hidden) return <p className="truncate font-medium">{product.title}</p>;
  return (
    <Link to={`/item/${product.id}`} className="block truncate font-medium hover:text-brand-600 dark:hover:text-brand-400">
      {product.title}
    </Link>
  );
}

function Status({ product }) {
  let text = 'On the website';
  let color = 'bg-emerald-500';
  if (!product.inStock) {
    text = 'Out of stock';
    color = 'bg-amber-500';
  }
  if (product.hidden) {
    text = 'Hidden';
    color = 'bg-slate-400';
  }
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <span className={`h-2 w-2 rounded-full ${color}`} aria-hidden="true" />
      {text}
    </span>
  );
}

function Pages({ data, onChange }) {
  return (
    <div className="mt-4 flex items-center justify-between gap-4 text-sm">
      <p className="text-slate-500 dark:text-slate-400">
        {data.total.toLocaleString()} {data.total === 1 ? 'product' : 'products'} · page {data.page} of {data.pages}
      </p>
      <div className="flex gap-2">
        <button type="button" disabled={data.page <= 1} onClick={() => onChange(data.page - 1)} className="btn-secondary py-2">
          Previous
        </button>
        <button type="button" disabled={data.page >= data.pages} onClick={() => onChange(data.page + 1)} className="btn-secondary py-2">
          Next
        </button>
      </div>
    </div>
  );
}
