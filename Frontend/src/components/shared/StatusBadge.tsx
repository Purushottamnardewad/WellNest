import { Badge } from '@/components/ui/badge';
import type { BadgeTone } from '@/components/ui/badge';

const STATUSES: Record<string, { label: string; tone: BadgeTone }> = {
  active: { label: 'Active', tone: 'success' },
  approved: { label: 'Confirmed', tone: 'success' },
  paid: { label: 'Paid', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  unpaid: { label: 'Unpaid', tone: 'warning' },
  ongoing: { label: 'In progress', tone: 'info' },
  upcoming: { label: 'Upcoming', tone: 'info' },
  due: { label: 'Due now', tone: 'warning' },
  taken: { label: 'Taken', tone: 'success' },
  skipped: { label: 'Skipped', tone: 'neutral' },
  missed: { label: 'Missed', tone: 'danger' },
  completed: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  rejected: { label: 'Rejected', tone: 'danger' },
  suspended: { label: 'Suspended', tone: 'danger' },
};

export const statusLabel = (status: string) => STATUSES[status]?.label ?? status;

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge tone={STATUSES[status]?.tone ?? 'neutral'}>{label ?? statusLabel(status)}</Badge>;
}
