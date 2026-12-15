import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Tone = 'success' | 'warning' | 'info' | 'danger';

const BOX: Record<Tone, string> = {
  success: 'border-success/25 bg-success/10',
  warning: 'border-warning/25 bg-warning/10',
  info: 'border-info/25 bg-info/10',
  danger: 'border-destructive/25 bg-destructive/10',
};

const ICON: Record<Tone, string> = {
  success: 'text-success',
  warning: 'text-warning',
  info: 'text-info',
  danger: 'text-destructive',
};

interface CalloutProps extends HTMLAttributes<HTMLDivElement> {
  tone: Tone;
  icon?: ReactNode;
}

/** A tinted box for something worth noticing. Give errors role="alert". */
export function Callout({ tone, icon, className, children, ...props }: CalloutProps) {
  return (
    <div className={cn('flex gap-2.5 rounded-md border px-3 py-2.5 text-sm text-foreground', BOX[tone], className)} {...props}>
      {icon && <span className={cn('flex h-5 shrink-0 items-center [&_svg]:size-4', ICON[tone])} aria-hidden>{icon}</span>}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
