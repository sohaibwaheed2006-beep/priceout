// Dashboard page (/dashboard). What it shows depends on the role:
// managers see the statistics and the products, admins also see the user accounts.
// Hiding things here is only for looks: the server checks the role again on every request.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { EmptyState, ErrorState } from '../components/StateMessages.jsx';
import { PageSkeleton, Skeleton } from '../components/Skeleton.jsx';
import { formatPrice, formatRelativeTime } from '../utils/format.js';
import { ROLES, hasRole } from '../utils/roles.js';

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user, ready, logout } = useAuth();

  if (!ready) return <PageSkeleton />;

  // Visitors and normal users may not see this page
  if (!user || !hasRole(user.role, 'manager')) {
    return (
      <div className="container-page py-8">
        <EmptyState
          icon="🔒"
          title={user ? 'You do not have access' : 'Please log in'}
          message={user ? 'Your account cannot open this page.' : 'You need to log in to open this page.'}
          action={
            <Link to={user ? '/' : '/login'} state={{ from: '/dashboard' }} className="btn-primary">
              {user ? 'Back to home' : 'Log in'}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-page space-y-10 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {user.role === 'admin' ? 'Admin dashboard' : 'Manager dashboard'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Logged in as {user.name} ({user.email})</p>
        </div>
        <button type="button" onClick={() => logout().catch((err) => window.alert(err.message))} className="btn-secondary">
          Log out
        </button>
      </div>
      <Statistics />
      <Products />
      {hasRole(user.role, 'admin') && <Users />}
    </div>
  );
}

function Statistics() {
  const { data, error, retry } = useFetch((signal) => api.manageStats({ signal }), []);
  if (error) return <ErrorState title="Could not load the statistics" error={error} onRetry={retry} />;

  const boxes = [
    { label: 'Products saved', value: data?.products },
    { label: 'Products hidden', value: data?.hiddenProducts },
    { label: 'Prices saved', value: data?.savedPrices },
    { label: 'User accounts', value: data?.users },
  ];
  return (
    <section aria-label="Statistics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {boxes.map((box) => (
        <div key={box.label} className="card p-5">
          <p className="text-sm text-slate-500 dark:text-slate-400">{box.label}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{box.value === undefined ? '…' : box.value.toLocaleString()}</p>
        </div>
      ))}
    </section>
  );
}

// Runs a change on the server, then loads the list again. The message is shown when it fails.
function useAction(reload) {
  const [problem, setProblem] = useState('');
  const run = async (action) => {
    setProblem('');
    try {
      await action();
    } catch (err) {
      setProblem(err.message);
    }
    reload();
  };
  return { problem, run };
}

function Problem({ message }) {
  if (!message) return null;
  return (
    <p className="mb-3 text-sm text-rose-600 dark:text-rose-400" role="alert">
      {message}
    </p>
  );
}

function Products() {
  const [text, setText] = useState(''); // what is typed in the box
  const [search, setSearch] = useState(''); // what was searched last
  const { data, error, retry } = useFetch((signal) => api.manageProducts(search, { signal }), [search]);
  const { problem, run } = useAction(retry);

  const submit = (e) => {
    e.preventDefault();
    setSearch(text.trim());
  };

  return (
    <section aria-labelledby="products-heading">
      <h2 id="products-heading" className="text-xl font-bold tracking-tight">
        Products
      </h2>
      <p className="mt-1 mb-4 text-sm text-slate-500 dark:text-slate-400">
        Search the saved products and hide the wrong ones from the website. Leave the box empty to list the hidden products.
      </p>
      <form onSubmit={submit} className="mb-4 flex max-w-xl gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Product title"
          aria-label="Search saved products"
          maxLength={80}
          className="input"
        />
        <button type="submit" className="btn-primary">
          Search
        </button>
      </form>
      <Problem message={problem} />

      {error ? (
        <ErrorState title="Could not load the products" error={error} onRetry={retry} />
      ) : !data ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : data.results.length === 0 ? (
        <p className="card p-5 text-sm text-slate-500 dark:text-slate-400">
          {search ? 'No saved product found.' : 'No products are hidden.'}
        </p>
      ) : (
        <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
          {data.results.map((product) => (
            <li key={product.id} className="flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{product.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {product.storeName} · {formatPrice(product.price)}
                  {product.hidden && ' · hidden'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => run(() => api.setProductHidden(product.id, !product.hidden))}
                aria-label={`${product.hidden ? 'Show' : 'Hide'} ${product.title}`}
                className="btn-secondary"
              >
                {product.hidden ? 'Show again' : 'Hide'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Users() {
  const { user: me } = useAuth();
  const { data, error, retry } = useFetch((signal) => api.manageUsers({ signal }), []);
  const { problem, run } = useAction(retry);

  const remove = (user) => {
    if (!window.confirm(`Delete the account of ${user.name} (${user.email}) and its history?`)) return;
    run(() => api.deleteUser(user.id));
  };

  return (
    <section aria-labelledby="users-heading">
      <h2 id="users-heading" className="text-xl font-bold tracking-tight">
        Users
      </h2>
      <p className="mt-1 mb-4 text-sm text-slate-500 dark:text-slate-400">
        Manage the accounts and their roles.
      </p>
      <Problem message={problem} />

      {error ? (
        <ErrorState title="Could not load the users" error={error} onRetry={retry} />
      ) : !data ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : (
        <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
          {data.results.map((user) => {
            const isMe = user.id === me.id;
            const locked = isMe || (me.demo && !user.demo); // the server refuses these changes too
            return (
              <li key={user.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate text-sm font-semibold">
                    {user.name}
                    {isMe && ' (you)'}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {user.email} · joined {formatRelativeTime(user.createdAt)}
                  </p>
                </div>
                <select
                  value={user.role}
                  disabled={locked}
                  onChange={(e) => run(() => api.setUserRole(user.id, e.target.value))}
                  aria-label={`Role of ${user.name}`}
                  className="input w-auto disabled:opacity-60"
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => remove(user)}
                  aria-label={`Delete ${user.name}`}
                  className="btn-secondary"
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
