// A custom React hook that loads data from the API and tracks loading and error state.
// Example: const { data, loading, error, retry } = useFetch((signal) => api.deals({ signal }), []);
import { useEffect, useState } from 'react';

export function useFetch(fetcher, deps) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0); // increased by retry() to load again

  useEffect(() => {
    // If the page changes before the answer arrives, the old request is cancelled (aborted),
    // so an old slow answer can never replace a newer one.
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetcher(controller.signal)
      .then((result) => {
        setData(result);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return; // we cancelled it ourselves
        setData(null);
        setError(err);
        setLoading(false);
      });

    return () => controller.abort();
    // Load again when `deps` change or retry() is called.
    // The old data stays on screen while the new data loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const retry = () => setAttempt((n) => n + 1);
  return { data, loading, error, retry };
}
