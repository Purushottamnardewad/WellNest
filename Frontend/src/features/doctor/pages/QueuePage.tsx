import { useCallback, useState } from 'react';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getPatientQueue, callNextPatient } from '@/utils/api';
import type { QueueEntry } from '@/utils/api';
import { usePolling } from '@/utils/usePolling';
import { PageLoader } from '@/components/shared/PageLoader';
import { useNotifications } from '@/context/NotificationContext';
import { cn } from '@/lib/utils';
import { CircleAlert, Loader2, PhoneCall, Users } from 'lucide-react';
import { toast } from 'sonner';

const REFRESH_MS = 15000;

const QueuePage = () => {
  const [queue, setQueue] = useState<QueueEntry[] | null>(null);
  const [error, setError] = useState('');
  const { onQueueChange } = useNotifications();
  const [calling, setCalling] = useState(false);

  const load = useCallback(async () => {
    try {
      setQueue(await getPatientQueue());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the queue');
    }
  }, []);

  usePolling(load, REFRESH_MS, onQueueChange);

  const current = queue?.find((item) => item.status === 'ongoing');
  const next = queue?.find((item) => item.status === 'approved');

  const handleCallNext = async () => {
    setCalling(true);
    try {
      await callNextPatient();
      toast.success(next ? `${next.patient.name} has been called` : 'Last patient completed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to call the next patient');
    } finally {
      await load();
      setCalling(false);
    }
  };

  if (queue === null && !error) {
    return <PageLoader />;
  }

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle>Today's Patient Queue</CardTitle>
        <Button onClick={handleCallNext} disabled={calling || (!current && !next)}>
          {calling ? (
            <Loader2 className="animate-spin" />
          ) : (
            <PhoneCall />
          )}
          {current && !next ? 'Complete Last Patient' : 'Call Next Patient'}
        </Button>
      </CardHeader>

      {error && <Callout tone="danger" role="alert" icon={<CircleAlert />} className="mx-4 mb-4 sm:mx-5 sm:mb-5">{error}</Callout>}

      {queue?.length === 0 && (
        <EmptyState
          icon={<Users />}
          title="No patients in the queue."
          description="Approved appointments for today appear here in time order."
          className="border-t"
        />
      )}

      {queue !== null && queue.length > 0 && (
        <ul className="divide-y border-t">
          {queue.map((item) => {
            const isCurrent = item === current;
            const isNext = item === next;

            return (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums',
                    isCurrent ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  )}
                >
                  {item.position}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-medium">{item.patient.name}</p>
                  <p className="text-sm tabular-nums text-muted-foreground">
                    {item.time}<span aria-hidden> · </span><span className="capitalize">{item.type}</span>
                  </p>
                </div>
                <Badge tone={isCurrent ? 'success' : isNext ? 'warning' : 'neutral'}>
                  {isCurrent ? 'With you now' : isNext ? 'Next' : 'Waiting'}
                </Badge>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};

export default QueuePage;
