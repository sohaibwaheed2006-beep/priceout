// Search page: which real stores answered this search and how many items each one returned.
// A store that failed is shown in red, but the other stores' results still appear.
import { CheckIcon, XIcon } from './Icons.jsx';

export function StoreStatusBar({ statuses = [] }) {
  if (!statuses.length) return null;
  const ok = statuses.filter((s) => s.ok).length;
  return (
    <details className="card px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium select-none">
        Checked {statuses.length} stores live · {ok} answered
      </summary>
      <ul className="mt-3 flex flex-wrap gap-2">
        {statuses.map((s) => (
          <li
            key={s.store}
            title={s.error || `${s.count} items returned by this store`}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
              s.ok
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300'
            }`}
          >
            {s.ok ? <CheckIcon className="h-3 w-3" /> : <XIcon className="h-3 w-3" />}
            {s.storeName}
            {s.ok ? ` · ${s.count}` : ' · unavailable'}
          </li>
        ))}
      </ul>
    </details>
  );
}
