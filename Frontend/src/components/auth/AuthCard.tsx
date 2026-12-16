import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { BrandMark } from '@/components/shared/BrandMark';
import { Callout } from '@/components/shared/Callout';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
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
      <div className="flex min-w-0 flex-col">
        {/* A green band that the card overlaps on phones, a plain bar next to the green panel on large screens */}
        <div className="flex items-center justify-between gap-4 bg-brand px-4 pb-16 pt-4 text-brand-foreground sm:px-6 lg:bg-transparent lg:px-8 lg:pb-0 lg:pt-6 lg:text-foreground">
          <div className="flex items-center gap-2.5">
            <BrandMark className="max-lg:bg-brand-foreground max-lg:text-brand dark:max-lg:bg-primary dark:max-lg:text-primary-foreground" />
            <p className="text-md font-semibold">WellNest</p>
          </div>
          <ThemeToggle />
        </div>
        <div className="mx-auto -mt-10 w-full max-w-md px-4 pb-8 duration-200 animate-in fade-in-0 lg:my-auto lg:max-w-sm lg:px-0 lg:py-8">
          <div className="rounded-xl border bg-card p-5 text-card-foreground shadow-md sm:p-6 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none [&_:is(input,select)]:h-11 sm:[&_:is(input,select)]:h-10">
            <div className="mb-6">
              {icon && (
                <span className={cn('mb-4 flex size-10 items-center justify-center rounded-lg [&_svg]:size-5', TILE[tone])} aria-hidden>
                  {icon}
                </span>
              )}
              <h1 className="text-2xl font-semibold">{title}</h1>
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
