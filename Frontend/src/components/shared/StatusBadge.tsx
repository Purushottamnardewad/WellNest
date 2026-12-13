import { cn } from '@/lib/utils';

const GOOD = 'bg-success/10 text-success';
const WAITING = 'bg-warning/10 text-warning';
const BUSY = 'bg-info/10 text-info';
const BAD = 'bg-destructive/10 text-red-700 dark:text-red-300';
const DONE = 'bg-muted text-muted-foreground';

const STATUSES: Record<string, { label: string; style: string }> = {
  active: { label: 'Active', style: GOOD },
  approved: { label: 'Confirmed', style: GOOD },
  paid: { label: 'Paid', style: GOOD },
  pending: { label: 'Pending', style: WAITING },
  unpaid: { label: 'Unpaid', style: WAITING },
  ongoing: { label: 'In progress', style: BUSY },
  completed: { label: 'Completed', style: DONE },
  cancelled: { label: 'Cancelled', style: BAD },
  rejected: { label: 'Rejected', style: BAD },
  suspended: { label: 'Suspended', style: BAD },
};

export const statusLabel = (status: string) => STATUSES[status]?.label ?? status;

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span
      className={cn(
        'inline-block px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap',
        STATUSES[status]?.style ?? DONE
      )}
    >
      {label ?? statusLabel(status)}
    </span>
  );
}
