import { Badge } from '@/components/ui/badge';
import { STATUSES, statusLabel } from '@/utils/status';

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge tone={STATUSES[status]?.tone ?? 'neutral'}>{label ?? statusLabel(status)}</Badge>;
}
