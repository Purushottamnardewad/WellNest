import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data and loads it again whenever `load` changes (wrap it in useCallback).
 * The previous data stays until the new data arrives. A slow old answer never
 * replaces a newer one.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [result, setResult] = useState<{ loadedBy?: () => Promise<T>; data?: T; error: string }>({ error: '' });
  const [reloading, setReloading] = useState(false);
  const latest = useRef(0);

  // A slow old answer is dropped, so it never replaces a newer one
  const fetchData = useCallback(() => {
    const request = ++latest.current;
    return load().then(
      (data) => {
        if (request !== latest.current) return;
        setResult({ loadedBy: load, data, error: '' });
        setReloading(false);
      },
      (err) => {
        if (request !== latest.current) return;
        const error = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
        setResult((previous) => ({ loadedBy: load, data: previous.data, error }));
        setReloading(false);
      }
    );
  }, [load]);

  const reload = useCallback(() => {
    setReloading(true);
    return fetchData();
  }, [fetchData]);

  useEffect(() => {
    fetchData();
    return () => {
      latest.current += 1;
    };
  }, [fetchData]);

  // Loading until there is an answer for the current `load`
  return { data: result.data, error: result.error, loading: reloading || result.loadedBy !== load, reload };
}
