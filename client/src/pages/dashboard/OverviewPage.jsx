// Dashboard > Overview (/dashboard), for managers and admins:
// the numbers of the website and the products of each store. Admins also see the number of accounts.
import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { api } from '../../services/api.js';
import { ErrorState } from '../../components/StateMessages.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { formatRelativeTime } from '../../utils/format.js';

export default function OverviewPage() {
  useDocumentTitle('Overview');
  const { data, error, retry } = useFetch((signal) => api.manageStats({ signal }), []);

  if (error) return <ErrorState title="Could not load the overview" error={error} onRetry={retry} />;
  if (!data) return <OverviewSkeleton />;

  const { accounts, stores } = data; // the server sends `accounts` only to admins
  return (
    <div className="space-y-8">
      <section aria-labelledby="products-title">
        <h2 id="products-title" className="text-lg font-bold tracking-tight">
          Products
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-4 xl:grid-cols-5">
          <NumberCard label="Open reports" value={data.openReports} to="/dashboard/reports" />
          <NumberCard label="Saved products" value={data.products} to="/dashboard/products" />
          <NumberCard label="Hidden products" value={data.hiddenProducts} to="/dashboard/products?status=hidden" />
          <NumberCard label="Out of stock" value={data.outOfStock} to="/dashboard/products?status=outofstock" />
          <NumberCard label="Saved prices" value={data.savedPrices} />
        </div>
      </section>

      {accounts && (
        <section aria-labelledby="accounts-title">
          <h2 id="accounts-title" className="text-lg font-bold tracking-tight">
            Accounts
          </h2>
          <div className="mt-3 grid grid-cols-3 gap-4">
            <NumberCard label="Users" value={accounts.user} to="/dashboard/users?role=user" />
            <NumberCard label="Managers" value={accounts.manager} to="/dashboard/users?role=manager" />
            <NumberCard label="Admins" value={accounts.admin} to="/dashboard/users?role=admin" />
          </div>
        </section>
      )}

      <StoreList stores={stores} />
    </div>
  );
}

// One number. With `to` the card is a link to the list behind the number.
function NumberCard({ label, value, to }) {
  const content = (
    <>
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight">{value.toLocaleString()}</p>
    </>
  );
  if (!to) return <div className="card p-4 sm:p-5">{content}</div>;
  return (
    <Link to={to} className="card block p-4 transition hover:border-brand-300 sm:p-5 dark:hover:border-brand-700">
      {content}
    </Link>
  );
}

// The products of every store as bars. The longest bar is the store with the most products.
function StoreList({ stores }) {
  const most = Math.max(1, stores[0].products); // the server sorts the stores, most products first
  return (
    <section aria-labelledby="stores-title">
      <h2 id="stores-title" className="text-lg font-bold tracking-tight">
        Products by store
      </h2>
      <ul className="card mt-3 divide-y divide-slate-100 dark:divide-slate-800">
        {stores.map((store) => (
          <li key={store.id}>
            <Link
              to={`/dashboard/products?store=${store.id}`}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3 text-sm transition hover:bg-slate-50 sm:grid-cols-[10rem_1fr_3rem_7rem] sm:px-5 dark:hover:bg-slate-800/50"
            >
              <span className="truncate font-medium">{store.name}</span>
              <span className="order-3 col-span-2 h-2 sm:order-none sm:col-span-1" aria-hidden="true">
                <span
                  className="block h-2 rounded-r bg-brand-600 dark:bg-brand-400"
                  style={{ width: `${(store.products / most) * 100}%` }}
                />
              </span>
              <span className="text-right font-semibold tabular-nums">{store.products.toLocaleString()}</span>
              <span className="order-4 col-span-2 text-xs text-slate-500 sm:order-none sm:col-span-1 sm:text-right dark:text-slate-400">
                {store.lastSeen ? `checked ${formatRelativeTime(store.lastSeen)}` : 'not checked yet'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading the overview">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        {[1, 2, 3, 4, 5].map((n) => (
          <Skeleton key={n} className="h-24 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}
