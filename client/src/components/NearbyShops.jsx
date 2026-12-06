// List of real shops near the shopper (OpenStreetMap data), nearest first, with address and distance.
// Used on the "Shops near me" page and at the bottom of the product page.
import { api } from '../services/api.js';
import { useUserLocation } from '../context/LocationContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { SHOP_KIND_STYLE } from '../utils/categories.js';
import { formatDistance } from '../utils/format.js';
import { ClockIcon, MapPinIcon } from './Icons.jsx';
import { Skeleton } from './Skeleton.jsx';

/**
 * First looks for branches of the given stores (within 25 km).
 * If there are none, it shows ordinary shops of the same kind instead.
 * mode tells the page which of the two it got.
 */
async function loadShops({ location, kind, storeIds, radius }, signal) {
  const hasStores = storeIds && storeIds.length > 0;
  if (hasStores) {
    const data = await api.nearby({ ...location, stores: storeIds, radius: 25 }, { signal });
    if (data.shops.length > 0) return { ...data, mode: 'branches' };
  }
  const data = await api.nearby({ ...location, kind, radius }, { signal });
  return { ...data, mode: hasStores ? 'fallback' : 'kind' };
}

/**
 * kind:         only shops of this category
 * storeIds:     prefer branches of these stores
 * salesByStore: { storeId: biggest discount % } -> "SALE" badge on that store's branches
 * saleOnly:     show only shops with a sale
 */
export function NearbyShops({ kind, storeIds, salesByStore = {}, saleOnly = false, radius = 8, limit = 30 }) {
  const { location, status, locate, isDefault } = useUserLocation();

  // Load again when the location, kind, stores or radius change
  const { data, loading, error, retry } = useFetch(
    (signal) => loadShops({ location: { lat: location.lat, lng: location.lng }, kind, storeIds, radius }, signal),
    [location.lat, location.lng, kind, storeIds?.join(','), radius]
  );

  let shops = data ? data.shops : [];
  if (saleOnly) shops = shops.filter((shop) => salesByStore[shop.storeId]);
  shops = shops.slice(0, limit);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <MapPinIcon className="h-4 w-4 text-brand-600" />
        <span className="text-slate-600 dark:text-slate-300">
          {status === 'locating'
            ? 'Finding your location…'
            : isDefault
              ? 'Distances from central Islamabad (default location)'
              : 'Distances from your location'}
        </span>
        {isDefault && status !== 'locating' && (
          <button type="button" onClick={locate} className="font-semibold text-brand-700 underline dark:text-brand-300">
            Use my location
          </button>
        )}
        {status === 'denied' && <span className="text-xs text-slate-400">(location permission was blocked)</span>}
      </div>

      {data?.mode === 'fallback' && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
          No branch of these stores found near you, so here are other shops that sell this kind of item.
        </p>
      )}
      {data?.warning && <p className="text-xs text-slate-500">{data.warning}</p>}

      {error ? (
        <div className="card p-6 text-center text-sm">
          <p>{error.message}</p>
          <button type="button" onClick={retry} className="btn-secondary mt-3">
            Try again
          </button>
        </div>
      ) : loading && !data ? (
        <div className="grid gap-3 sm:grid-cols-2" role="status" aria-label="Loading nearby shops">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : shops.length === 0 ? (
        <p className="card p-6 text-center text-sm text-slate-500">
          {saleOnly ? 'No shop with a sale right now within range.' : 'No shops found within range.'}
        </p>
      ) : (
        <ol className="grid gap-3 sm:grid-cols-2" aria-label="Nearby shops, nearest first">
          {shops.map((shop) => {
            const style = SHOP_KIND_STYLE[shop.kind] || SHOP_KIND_STYLE.other;
            const sale = salesByStore[shop.storeId];
            return (
              <li key={shop.id} className="card flex items-start gap-3 p-4">
                <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full" style={{ background: style.color }} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 font-semibold">
                    {shop.name}
                    {sale && (
                      <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        SALE up to −{sale}%
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {style.label}
                    {shop.storeName ? ` · ${shop.storeName} branch` : ''}
                  </p>
                  <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
                    <span className="sr-only">Address: </span>
                    {shop.address || 'Address not listed'}
                  </p>
                  {(shop.phone || shop.openingHours) && (
                    <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500 dark:text-slate-400">
                      {shop.phone && <span>☎ {shop.phone}</span>}
                      {shop.openingHours && (
                        <span className="inline-flex items-center gap-1">
                          <ClockIcon className="h-3 w-3" /> {shop.openingHours}
                        </span>
                      )}
                    </p>
                  )}
                </div>
                <span className="text-sm font-semibold whitespace-nowrap tabular-nums">{formatDistance(shop.distanceKm)}</span>
              </li>
            );
          })}
        </ol>
      )}
      <p className="text-xs text-slate-400">
        Shop names and addresses: © OpenStreetMap contributors. Sale badges come from the chain’s online store today.
      </p>
    </div>
  );
}
