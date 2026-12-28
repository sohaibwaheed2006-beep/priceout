// "Wishlist" page (/wishlist): the products a user saved, and if they became cheaper since then.
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { AccountHeader } from '../components/AccountHeader.jsx';
import { ActionMessage } from '../components/ActionMessage.jsx';
import { EmptyState, ErrorState } from '../components/StateMessages.jsx';
import { XIcon } from '../components/Icons.jsx';
import { ProductImage } from '../components/ProductImage.jsx';
import { PageSkeleton, Skeleton } from '../components/Skeleton.jsx';
import { formatPrice, formatRelativeTime } from '../utils/format.js';

export default function WishlistPage() {
  useDocumentTitle('Wishlist');
  const { user, ready } = useAuth();
  if (!ready) return <PageSkeleton />;

  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-3xl">
        {user ? (
          <>
            <AccountHeader />
            <Wishlist />
          </>
        ) : (
          <EmptyState
            icon="🔒"
            title="Log in to see your wishlist"
            message="Save products and see when they become cheaper."
            action={
              <Link to="/login" state={{ from: '/wishlist' }} className="btn-primary">
                Log in
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}

function Wishlist() {
  const { data, error, retry } = useFetch((signal) => api.wishlist({ signal }), []);
  const { message, busy, run } = useAction(retry);

  if (error) return <ErrorState title="Could not load your wishlist" error={error} onRetry={retry} />;
  if (!data) return <Skeleton className="h-64 rounded-2xl" />;

  return (
    <>
      <ActionMessage message={message} />
      <div className={message ? 'mt-4' : ''}>
        {data.results.length === 0 ? (
          <EmptyState
            icon="🤍"
            title="Your wishlist is empty"
            message={'Open a product and press "Save to wishlist".'}
            action={
              <Link to="/" className="btn-primary">
                Start searching
              </Link>
            }
          />
        ) : (
          <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
            {data.results.map((product) => (
              <li key={product.id} className="flex items-center gap-4 p-4">
                <ProductImage src={product.image} category={product.category} name="" size="md" />
                <div className="min-w-0 flex-1">
                  <Link to={`/item/${product.id}`} className="line-clamp-2 text-sm font-semibold hover:text-brand-600 dark:hover:text-brand-400">
                    {product.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {product.storeName} · checked {formatRelativeTime(product.lastSeen)}
                    {!product.inStock && ' · out of stock'}
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                    <span className="font-bold tabular-nums">{formatPrice(product.price)}</span>
                    <PriceChange now={product.price} before={product.priceWhenSaved} />
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => api.removeFromWishlist(product.id), `"${product.title}" was removed.`)}
                  className="btn-ghost p-2"
                  aria-label={`Remove ${product.title} from the wishlist`}
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

// Compares today's price with the price on the day the product was saved
function PriceChange({ now, before }) {
  if (now < before) {
    return <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{formatPrice(before - now)} cheaper than when you saved it</span>;
  }
  if (now > before) {
    return <span className="text-xs text-rose-600 dark:text-rose-400">{formatPrice(now - before)} more than when you saved it</span>;
  }
  return <span className="text-xs text-slate-500 dark:text-slate-400">same price as when you saved it</span>;
}
