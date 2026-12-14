// "My history" page (/history): what the logged-in user searched, opened and checked, newest first.
// The log out button is here too.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { EmptyState, ErrorState } from '../components/StateMessages.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { ScaleIcon, SearchIcon, TagIcon, XIcon } from '../components/Icons.jsx';
import { getCategory } from '../utils/categories.js';
import { formatPrice, formatRelativeTime } from '../utils/format.js';

const VERDICT_LABEL = {
  BEST: 'best price',
  GOOD: 'good price',
  FAIR: 'fair price',
  OVERPRICED: 'too expensive',
  UNKNOWN: 'could not be judged',
};

// Icon, second line and link for each type of entry
function describeEntry(entry) {
  if (entry.type === 'search') {
    return {
      icon: SearchIcon,
      detail: entry.category ? `Search in ${getCategory(entry.category).label}` : 'Search',
      link: `/search?q=${encodeURIComponent(entry.title)}${entry.category ? `&category=${entry.category}` : ''}`,
    };
  }
  if (entry.type === 'product') {
    return {
      icon: TagIcon,
      detail: `Product at ${entry.storeName}, ${formatPrice(entry.price)}`,
      link: `/item/${entry.listingId}`,
    };
  }
  return {
    icon: ScaleIcon,
    detail: `Price check, ${formatPrice(entry.price)}: ${VERDICT_LABEL[entry.verdict]}`,
    link: entry.listingId ? `/item/${entry.listingId}` : `/check?q=${encodeURIComponent(entry.title)}`,
  };
}

export default function HistoryPage() {
  useDocumentTitle('My history');
  const { user, ready } = useAuth();

  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-3xl">
        {!ready ? (
          <HistorySkeleton />
        ) : user ? (
          <HistoryList />
        ) : (
          <EmptyState
            icon="🔒"
            title="Log in to see your history"
            message="You can use the whole website without an account. Your history is only saved when you are logged in."
            action={
              <Link to="/login" state={{ from: '/history' }} className="btn-primary">
                Log in
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading history">
      {[1, 2, 3, 4].map((n) => (
        <Skeleton key={n} className="h-16 rounded-2xl" />
      ))}
    </div>
  );
}

function HistoryList() {
  const { user, logout } = useAuth();
  const { data, loading, error, retry } = useFetch((signal) => api.history({ signal }), []);
  const [problem, setProblem] = useState(''); // message when deleting or logging out fails

  // Runs a delete or log out request and shows a message if it fails
  const run = async (action) => {
    setProblem('');
    try {
      await action();
    } catch (err) {
      setProblem(err.message);
    }
  };

  const removeOne = (id) =>
    run(async () => {
      await api.deleteHistory(id);
      retry(); // load the list again
    });

  const removeAll = () => {
    if (!window.confirm('Delete your whole history?')) return;
    run(async () => {
      await api.clearHistory();
      retry();
    });
  };

  const entries = data ? data.results : [];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My history</h1>
          <p className="mt-1 text-sm break-words text-slate-500 dark:text-slate-400">
            Logged in as {user.name} ({user.email})
          </p>
        </div>
        <div className="flex gap-2">
          {entries.length > 0 && (
            <button type="button" onClick={removeAll} className="btn-ghost">
              Clear history
            </button>
          )}
          <button type="button" onClick={() => run(logout)} className="btn-secondary">
            Log out
          </button>
        </div>
      </div>

      {problem && (
        <p className="mb-4 text-sm text-rose-600 dark:text-rose-400" role="alert">
          {problem}
        </p>
      )}

      {error ? (
        <ErrorState title="Could not load your history" error={error} onRetry={retry} />
      ) : loading && !data ? (
        <HistorySkeleton />
      ) : entries.length === 0 ? (
        <EmptyState
          icon="🕘"
          title="Nothing here yet"
          message="Search for a product, open one, or check a price, and it will appear here."
          action={
            <Link to="/" className="btn-primary">
              Start searching
            </Link>
          }
        />
      ) : (
        <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
          {entries.map((entry) => {
            const { icon: Icon, detail, link } = describeEntry(entry);
            return (
              <li key={entry.id} className="flex items-center gap-3 p-4">
                <Icon className="h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400" />
                <Link to={link} className="group min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold group-hover:text-brand-600">{entry.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {detail} · {formatRelativeTime(entry.date)}
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={() => removeOne(entry.id)}
                  className="btn-ghost p-2"
                  aria-label={`Remove ${entry.title} from history`}
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
