import { useCallback, useState } from 'react';

/** Filters for a paged list. Changing one goes back to the first page. */
export function useFilters<T extends object>(initial: T) {
  const [filters, setFilters] = useState({ ...initial, page: 1 });

  const change = useCallback((changes: Partial<T>) => setFilters((prev) => ({ ...prev, ...changes, page: 1 })), []);
  const setPage = useCallback((page: number) => setFilters((prev) => ({ ...prev, page })), []);

  return { filters, change, setPage };
}
