import type { ReactNode } from 'react';

/** First row of a page: a description or filters, then search and actions on the right. */
export function Toolbar({ children, actions }: { children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {children}
      {actions && <div className="flex w-full flex-wrap items-center gap-3 sm:ml-auto sm:w-auto">{actions}</div>}
    </div>
  );
}
