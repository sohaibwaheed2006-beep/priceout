// "AI price advice" box on the product page.
// It is loaded separately from the rest of the page, because the AI takes a few seconds.
import { useFetch } from '../hooks/useFetch.js';
import { api } from '../services/api.js';
import { SparkIcon } from './Icons.jsx';
import { Skeleton } from './Skeleton.jsx';

export function AdviceCard({ listingId }) {
  const { data, loading, error, retry } = useFetch((signal) => api.getAdvice(listingId, { signal }), [listingId]);

  return (
    <section
      className="card border-brand-200 bg-linear-to-br from-brand-50 to-white p-5 dark:border-brand-900 dark:from-brand-950/40 dark:to-slate-900"
      aria-labelledby="advice-heading"
      aria-busy={loading}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="advice-heading" className="flex items-center gap-2 text-lg font-semibold">
          <SparkIcon className="h-5 w-5 text-brand-600 dark:text-brand-400" />
          AI price advice
        </h2>
        {/* Shows whether the text came from Gemini or from our rule-based backup */}
        {data && (
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
            {data.source === 'gemini' ? 'Gemini AI' : 'Rule-based'}
          </span>
        )}
      </div>

      {loading ? (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : error ? (
        <p className="mt-3 text-sm text-slate-500">
          Advice is not available right now.{' '}
          <button type="button" onClick={retry} className="font-semibold text-brand-700 underline dark:text-brand-300">
            Try again
          </button>
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm leading-relaxed">{data.text}</p>
          {data.tip && (
            <p className="mt-3 rounded-xl bg-white/80 p-3 text-sm dark:bg-slate-800/60">
              <strong>Tip:</strong> {data.tip}
            </p>
          )}
        </>
      )}
    </section>
  );
}
