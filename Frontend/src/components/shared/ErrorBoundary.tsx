import { Component } from 'react';
import type { ReactNode } from 'react';
import { RotateCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from './EmptyState';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** For the one around the whole app, where there is no menu or header left. */
  fullPage?: boolean;
}

/** Shows a message in place of whatever crashed inside it. React only offers this as a class. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    const { children, fullPage } = this.props;
    if (!this.state.failed) return children;

    const message = (
      <div role="alert">
        <EmptyState
          titleAs={fullPage ? 'h1' : 'h2'}
          icon={<TriangleAlert />}
          title="Something went wrong"
          description="Reload the page to try again. If it keeps happening, check your internet connection."
          action={
            <Button onClick={() => window.location.reload()}>
              <RotateCw />
              Reload Page
            </Button>
          }
        />
      </div>
    );
    return fullPage ? (
      <main className="grid min-h-dvh place-items-center bg-background text-foreground">{message}</main>
    ) : message;
  }
}
