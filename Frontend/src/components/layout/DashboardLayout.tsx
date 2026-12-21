import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { PageLoader } from '@/components/shared/PageLoader';
import { DemoBar } from './DemoBar';
import Header from './Header';
import Sidebar from './Sidebar';
import type { NavItem } from './navigation';

/** Menu, header and page area, the same for patients, doctors and moderators. */
const DashboardLayout = ({ portal, nav }: { portal: string; nav: NavItem[] }) => {
  const { pathname } = useLocation();
  const page = nav.find((item) => item.to === pathname);
  const title = page?.title ?? page?.label ?? 'WellNest';

  useEffect(() => {
    document.title = page ? `${title} | WellNest` : 'WellNest';
  }, [page, title]);

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
        className="focus-ring sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <aside aria-label="Side menu" className="hidden w-60 shrink-0 border-r lg:block">
        <Sidebar portal={portal} nav={nav} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Header portal={portal} nav={nav} title={title} />
        <DemoBar />
        {/* Focusable, so the keyboard can scroll pages that have no buttons */}
        <main id="main" tabIndex={0} className="flex-1 overflow-y-auto overflow-x-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
          <div key={pathname} className="mx-auto w-full max-w-6xl px-4 py-6 duration-200 animate-in fade-in-0 slide-in-from-bottom-1 sm:px-6 lg:px-8 lg:py-8">
            {/* The menu keeps working, and opening another page clears the message */}
            <ErrorBoundary>
              <Suspense fallback={<PageLoader />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
