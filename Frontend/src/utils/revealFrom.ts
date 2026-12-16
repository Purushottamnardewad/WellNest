import { flushSync } from 'react-dom';

/**
 * Makes a change that affects the whole page, such as the theme, and shows it
 * as a circle growing out of an element. Browsers that can't do this, and
 * people who prefer less motion, get the change straight away.
 */
export function revealFrom(element: HTMLElement, change: () => void) {
  const root = document.documentElement;
  // Starting again before the last one ends can crash the tab in Chrome
  const isRunning = 'revealing' in root.dataset;
  if (isRunning || !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    change();
    return;
  }

  const { left, top, width, height } = element.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  // Far enough to reach the furthest corner
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  // Also stops colours that fade on their own, which would lag behind the circle
  root.dataset.revealing = '';
  const transition = document.startViewTransition(() => flushSync(change));
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 500, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    })
    // Skipped, for example in a hidden tab. The change itself has still been made.
    .catch(() => {});
  transition.finished.finally(() => delete root.dataset.revealing);
}
