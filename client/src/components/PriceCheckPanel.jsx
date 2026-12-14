// "I'm about to buy this" form.
// The shopper enters the price a shop is asking. The server compares it with every store
// and returns a verdict, plus cheaper stores with the address of their nearest branch.
// With `listing` it checks that product (product page); without it the shopper types the product name.
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useUserLocation } from '../context/LocationContext.jsx';
import { formatDistance, formatPrice } from '../utils/format.js';
import { AlertIcon, CheckIcon, MapPinIcon, ScaleIcon, TagIcon } from './Icons.jsx';

// Text, colour and icon for each verdict the server can return
const VERDICT_STYLE = {
  BEST: { label: 'Best price, buy it', panel: 'from-emerald-500 to-teal-600', icon: CheckIcon },
  GOOD: { label: 'Good price', panel: 'from-emerald-500 to-sky-600', icon: CheckIcon },
  FAIR: { label: 'Fair, but cheaper exists', panel: 'from-sky-500 to-brand-600', icon: ScaleIcon },
  OVERPRICED: { label: 'Too expensive', panel: 'from-rose-500 to-orange-600', icon: AlertIcon },
  UNKNOWN: { label: 'Cannot judge yet', panel: 'from-slate-500 to-slate-700', icon: TagIcon },
};

export function PriceCheckPanel({ listing, initialQuery = '' }) {
  const id = useId();
  const { location, isDefault } = useUserLocation();
  const [query, setQuery] = useState(initialQuery);
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    // Check the form before sending it ("45,000" -> 45000)
    const amount = Number(String(price).replace(/[,\s]/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter the price the shop is asking.');
      return;
    }
    if (!listing && query.trim().length < 2) {
      setError('Enter the product name.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      // Send the product (its id, or the typed name), the price and our location
      const data = await api.priceCheck({
        ...(listing ? { listingId: listing.id } : { query: query.trim() }),
        price: amount,
        lat: location.lat,
        lng: location.lng,
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const style = result ? VERDICT_STYLE[result.verdict] : null;
  const Icon = style?.icon;

  return (
    <section className="card p-5" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className="flex items-center gap-2 text-lg font-semibold">
        <TagIcon className="h-5 w-5 text-brand-600" /> “I’m about to buy this”
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Standing in a shop? Enter their price. We check every store for a cheaper one.
      </p>

      <form onSubmit={submit} className="mt-4 space-y-3">
        <div className={listing ? '' : 'grid gap-3 sm:grid-cols-3'}>
          {!listing && (
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-q`} className="block text-sm font-medium">
                Product
              </label>
              <input
                id={`${id}-q`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Samsung Galaxy A16 128GB"
                className="input mt-1"
              />
            </div>
          )}
          <div className={listing ? 'max-w-xs' : ''}>
            <label htmlFor={`${id}-price`} className="block text-sm font-medium">
              Their price
            </label>
            <div className="relative mt-1">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-slate-400">Rs</span>
              <input
                id={`${id}-price`}
                inputMode="numeric"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={listing ? String(listing.price) : '45000'}
                className="input pl-10 tabular-nums"
              />
            </div>
          </div>
        </div>
        {error && (
          <p className="text-sm text-rose-600" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? 'Checking all stores…' : 'Check this price'}
          </button>
          <span className="text-xs text-slate-500">
            Nearest branches from {isDefault ? 'Islamabad (allow location for your area)' : 'your location'}
          </span>
        </div>
      </form>

      {result && (
        <div className="mt-5 overflow-hidden rounded-2xl ring-1 ring-slate-200 dark:ring-slate-800" role="status">
          <div className={`bg-linear-to-br p-4 text-white ${style.panel}`}>
            <p className="flex items-center gap-2 text-lg font-bold">
              <Icon className="h-5 w-5" /> {style.label}
            </p>
            <p className="mt-1 text-sm text-white/95">{result.message}</p>
            {result.range && (
              <p className="mt-2 text-xs text-white/85">
                Fair range: {formatPrice(result.range.low)} – {formatPrice(result.range.high)} · from {result.range.sampleSize}{' '}
                prices
              </p>
            )}
            {result.note && <p className="mt-2 text-xs text-white/95">{result.note}</p>}
          </div>

          {result.cheaperOptions.length > 0 && (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {result.cheaperOptions.map((o, i) => (
                <li key={o.id || `${o.storeName}-${i}`} className="flex flex-wrap items-start gap-3 p-4 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {o.storeName}{' '}
                      <span className="font-normal text-emerald-600 dark:text-emerald-400">
                        save {formatPrice(result.yourPrice - o.price)}
                      </span>
                    </p>
                    {o.title &&
                      (o.id ? (
                        <Link to={`/item/${o.id}`} className="block truncate text-xs text-slate-500 hover:text-brand-600">
                          {o.title}
                        </Link>
                      ) : (
                        <p className="truncate text-xs text-slate-500">{o.title}</p>
                      ))}
                    {o.nearestBranch ? (
                      <p className="mt-1.5 flex items-start gap-1 text-xs text-slate-600 dark:text-slate-300">
                        <MapPinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                        <span>
                          Nearest branch: <strong>{o.nearestBranch.name}</strong>
                          {o.nearestBranch.address ? `, ${o.nearestBranch.address}` : ''} ·{' '}
                          {formatDistance(o.nearestBranch.distanceKm)} away
                        </span>
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-slate-400">Online order (no branch found nearby)</p>
                    )}
                  </div>
                  <p className="font-bold tabular-nums">{formatPrice(o.price)}</p>
                  {o.url && (
                    <a href={o.url} target="_blank" rel="noopener noreferrer" className="btn-secondary px-3 py-2 text-xs">
                      Store website
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
