import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { BrandMark } from '@/components/shared/BrandMark';
import { Callout } from '@/components/shared/Callout';
import { cn } from '@/lib/utils';
import { AuthShowcase } from './AuthShowcase';

const TILE = {
  neutral: 'bg-muted text-muted-foreground',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
};

interface AuthCardProps {
  title: string;
  description?: string;
  /** Shown above the title on pages that report a result instead of asking for something. */
  icon?: ReactNode;
  tone?: keyof typeof TILE;
  children: ReactNode;
}

/** The frame around every page that works without a login. */
export function AuthCard({ title, description, icon, tone = 'neutral', children }: AuthCardProps) {
  useEffect(() => {
    document.title = `${title} | WellNest`;
  }, [title]);

  return (
    <main className="grid min-h-dvh bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="w-full max-w-sm duration-200 animate-in fade-in-0">
          <div className="mb-6 flex items-center gap-2.5 lg:mb-10">
            <BrandMark />
            <p className="text-md font-semibold">WellNest</p>
          </div>
          <div className="rounded-xl border bg-card p-6 text-card-foreground shadow-sm lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            <div className="mb-6">
              {icon && (
                <span className={cn('mb-4 flex size-10 items-center justify-center rounded-lg [&_svg]:size-5', TILE[tone])} aria-hidden>
                  {icon}
                </span>
              )}
              <h1 className="text-xl font-semibold">{title}</h1>
              {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
            </div>
            {children}
          </div>
        </div>
      </div>
      <AuthShowcase />
    </main>
  );
}

export const FormError = ({ children }: { children: string }) =>
  children ? (
    <Callout role="alert" tone="danger" icon={<CircleAlert />}>{children}</Callout>
  ) : null;
