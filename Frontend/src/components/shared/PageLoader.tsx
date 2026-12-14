import { Loader2 } from 'lucide-react';

/** Waits a moment before showing, so a fast page doesn't flash. */
export const PageLoader = () => (
  <div role="status" className="flex justify-center py-16 delay-150 duration-200 animate-in fade-in-0 fill-mode-backwards">
    <Loader2 className="size-4 animate-spin text-subtle-foreground" aria-hidden />
    <span className="sr-only">Loading...</span>
  </div>
);
