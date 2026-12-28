// Dashboard > Reports (/dashboard/reports), for managers and admins:
// products that users reported. Hide the product, or reject the report when the product is fine.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAction } from '../../hooks/useAction.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { api } from '../../services/api.js';
import { ActionMessage } from '../../components/ActionMessage.jsx';
import { EmptyState, ErrorState } from '../../components/StateMessages.jsx';
import { ProductImage } from '../../components/ProductImage.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { formatPrice, formatRelativeTime } from '../../utils/format.js';
import { getReasonLabel } from '../../utils/reports.js';

const TABS = [
  { status: 'open', label: 'Open', empty: 'No open reports. New reports from users will appear here.' },
  { status: 'accepted', label: 'Accepted', empty: 'No reports were accepted yet.' },
  { status: 'rejected', label: 'Rejected', empty: 'No reports were rejected yet.' },
];

export default function ReportsPage() {
  useDocumentTitle('Reports');
  const [tab, setTab] = useState(TABS[0]);

  return (
    <section aria-labelledby="reports-title">
      <h2 id="reports-title" className="text-lg font-bold tracking-tight">
        Reports
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Problems with products that users told us about.</p>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Status of the reports">
        {TABS.map((t) => (
          <button
            key={t.status}
            type="button"
            aria-pressed={t === tab}
            onClick={() => setTab(t)}
            className={t === tab ? 'chip-active' : 'chip'}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* key: every tab starts with an empty list, so reports of another tab are never shown */}
      <ReportList key={tab.status} tab={tab} />
    </section>
  );
}

function ReportList({ tab }) {
  const { data, error, retry } = useFetch((signal) => api.manageReports(tab.status, { signal }), []);
  const { message, busy, run } = useAction(retry);

  const accept = (report) =>
    run(() => api.handleReport(report.id, 'accepted'), `"${report.product.title}" is now hidden from the website.`);
  const reject = (report) =>
    run(() => api.handleReport(report.id, 'rejected'), `The report was rejected. "${report.product.title}" stays on the website.`);

  return (
    <>
      <ActionMessage message={message} />
      <div className="mt-4">
        {error ? (
          <ErrorState title="Could not load the reports" error={error} onRetry={retry} />
        ) : !data ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : data.results.length === 0 ? (
          <EmptyState icon="📭" title="Nothing here" message={tab.empty} />
        ) : (
          <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
            {data.results.map((report) => (
              <ReportRow key={report.id} report={report} busy={busy} onAccept={accept} onReject={reject} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function ReportRow({ report, busy, onAccept, onReject }) {
  const { product } = report;
  return (
    <li className="flex flex-wrap items-start gap-4 p-4 sm:p-5">
      <ProductImage src={product.image} category={product.category} name="" size="sm" />
      <div className="min-w-0 flex-1 basis-56 text-sm">
        <p className="font-semibold">{getReasonLabel(report.reason)}</p>
        {report.comment && <p className="mt-1 break-words text-slate-600 dark:text-slate-300">“{report.comment}”</p>}
        <p className="mt-2">
          {/* A hidden product has no page on the website */}
          {product.hidden ? (
            product.title
          ) : (
            <Link to={`/item/${product.id}`} className="font-medium text-brand-600 hover:underline dark:text-brand-400">
              {product.title}
            </Link>
          )}
        </p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {product.storeName} · {formatPrice(product.price)}
          {product.hidden && ' · hidden'}
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Reported by {report.userName} {formatRelativeTime(report.date)}
          {report.handledBy && ` · ${report.status} by ${report.handledBy} ${formatRelativeTime(report.handledAt)}`}
        </p>
      </div>
      {report.status === 'open' && (
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => onAccept(report)} className="btn-primary px-3 py-1.5">
            Hide product
          </button>
          <button type="button" disabled={busy} onClick={() => onReject(report)} className="btn-secondary px-3 py-1.5">
            Reject
          </button>
        </div>
      )}
    </li>
  );
}
