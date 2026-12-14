import { cn } from '@/lib/utils';
import { initialsOf } from '@/utils/people';

const SIZES = {
  sm: 'size-7 text-2xs',
  md: 'size-9 text-xs',
  lg: 'size-12 text-sm',
};

/** A person's initials. The name should also be written next to it. */
export function Avatar({ name, size = 'md', className }: { name: string; size?: keyof typeof SIZES; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full bg-muted font-medium text-muted-foreground ring-1 ring-border',
        SIZES[size],
        className
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
