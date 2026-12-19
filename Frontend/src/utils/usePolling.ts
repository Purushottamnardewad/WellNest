import { useEffect, useRef } from 'react';

/**
 * Calls `refresh` straight away, then every `everyMs` while the tab is in
 * view. It stops while the tab is hidden and refreshes at once when it comes back.
 */
export function usePolling(refresh: () => unknown, everyMs: number) {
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
    const onVisibilityChange = () => {
      if (document.hidden) {
        window.clearInterval(timer);
      } else {
        run();
        start();
      }
    };

    run();
    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [everyMs]);
}
