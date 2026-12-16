import { Stethoscope } from 'lucide-react';
import { cn } from '@/lib/utils';

/** The logo. "WellNest" should be written next to it. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn('inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground', className)}
      aria-hidden
    >
      <Stethoscope className="size-4" />
    </span>
  );
}
