import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** 'wide' gives a long value the full row. */
export type Fact = [label: string, value: ReactNode, width?: 'wide'];

/** Labels with their values. `className` sets the columns, two by default. */
export function FactList({ facts, className }: { facts: Fact[]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-2 gap-x-6 gap-y-4', className)}>
      {facts.map(([label, value, width]) => (
        <div key={label} className={cn('min-w-0', width === 'wide' && 'col-span-full')}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-medium">{value || 'Not provided'}</dd>
        </div>
      ))}
    </dl>
  );
}
