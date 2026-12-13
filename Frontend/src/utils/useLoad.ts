import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data and loads it again whenever `load` changes (wrap it in useCallback).
 * The previous data stays until the new data arrives. A slow old answer never
 * replaces a newer one.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const result = await load();
      if (request !== latest.current) return;
      setData(result);
      setError('');
    } catch (err) {
      if (request !== latest.current) return;
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
    setLoading(false);
  }, [load]);

  useEffect(() => {
    reload();
    return () => {
      latest.current += 1;
    };
  }, [reload]);

  return { data, error, loading, reload };
}
