import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Stethoscope } from 'lucide-react';

/** The frame around every page that works without a login. */
export function AuthCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} | WellNest`;
  }, [title]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted p-4 text-foreground">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 text-card-foreground shadow-card duration-300 animate-in fade-in-0">
        <div className="mb-6 text-center">
          <Stethoscope className="mx-auto mb-2 h-12 w-12 text-primary" aria-hidden />
          <h1 className="text-2xl font-semibold">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}

export const FormError = ({ children }: { children: string }) =>
  children ? (
    <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{children}</p>
  ) : null;
