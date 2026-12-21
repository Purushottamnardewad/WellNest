import { lazy } from 'react';
import type { ComponentType } from 'react';

const LAST_RELOAD = 'wellnest.lastReload';
const ONE_MINUTE = 60_000;

/**
 * A page that is downloaded the first time it's opened. A release renames the page
 * files, so a tab left open can ask for one that is gone. Reloading gets the new names.
 * It happens once a minute at most, so a file that is really missing can't cause a loop.
 */
export const lazyPage = (load: () => Promise<{ default: ComponentType }>) =>
  lazy(() =>
    load().catch((err) => {
      const last = Number(sessionStorage.getItem(LAST_RELOAD));
      if (!navigator.onLine || Date.now() - last < ONE_MINUTE) throw err;

      sessionStorage.setItem(LAST_RELOAD, String(Date.now()));
      window.location.reload();
      // Keeps the loading sign up until the browser has reloaded
      return new Promise<never>(() => {});
    })
  );
