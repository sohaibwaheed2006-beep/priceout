// Dashboard > Activity log (/dashboard/activity), only for admins:
// which manager or admin changed what, newest first.
import { useFetch } from '../../hooks/useFetch.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { api } from '../../services/api.js';
import { RoleBadge } from '../../components/RoleBadge.jsx';
import { EmptyState, ErrorState } from '../../components/StateMessages.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { formatRelativeTime } from '../../utils/format.js';

export default function ActivityPage() {
  useDocumentTitle('Activity log');
  const { data, error, retry } = useFetch((signal) => api.manageActivity({ signal }), []);

  return (
    <section aria-labelledby="activity-title">
      <h2 id="activity-title" className="text-lg font-bold tracking-tight">
        Activity log
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        The last 50 changes made by managers and admins. Entries are kept for 90 days.
      </p>
      <div className="mt-4">
        {error ? (
          <ErrorState title="Could not load the activity log" error={error} onRetry={retry} />
        ) : !data ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : data.results.length === 0 ? (
          <EmptyState icon="🕘" title="No changes yet" message="Handled reports, hidden products and changed accounts will appear here." />
        ) : (
          <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
            {data.results.map((entry) => (
              <li key={entry.id} className="px-4 py-3 text-sm sm:px-5">
                <p className="font-medium break-words">{entry.text}</p>
                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  {entry.userName} <RoleBadge role={entry.userRole} />
                  <time dateTime={entry.date} title={new Date(entry.date).toLocaleString()}>
                    {formatRelativeTime(entry.date)}
                  </time>
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
