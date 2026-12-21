import { useEffect, useRef } from 'react';

/**
 * Calls `refresh` straight away, then every `everyMs` while the tab is in
 * view. It stops while the tab is hidden and refreshes at once when it comes back.
 * `subscribe` can add a live signal that also refreshes at once, such as
 * onQueueChange. The timer stays, in case the live connection is down.
 */
export function usePolling(
  refresh: () => unknown,
  everyMs: number,
  subscribe?: (listener: () => void) => () => void
) {
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });

  useEffect(() => {
    let timer: number | undefined;
    const run = () => void latest.current();
    const start = () => {
      window.clearInterval(timer);
      timer = window.setInterval(run, everyMs);
    };
    const refreshNow = () => {
      // A hidden tab catches up when it comes back
      if (document.hidden) return;
      run();
      start();
    };
    const onVisibilityChange = () => {
      if (document.hidden) window.clearInterval(timer);
      else refreshNow();
    };

    run();
    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibilityChange);
    const unsubscribe = subscribe?.(refreshNow);
    return () => {
      unsubscribe?.();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [everyMs, subscribe]);
}
