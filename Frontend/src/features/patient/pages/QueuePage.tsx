import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleAlert, Clock, RefreshCw } from 'lucide-react';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { QueueRing } from '@/components/shared/QueueRing';
import { Toolbar } from '@/components/shared/Toolbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TEXT_LINK } from '@/components/ui/link';
import { useNotifications } from '@/context/NotificationContext';
import { cn } from '@/lib/utils';
import { getMyQueues } from '@/utils/api';
import type { QueuePlace } from '@/utils/api';
import { usePolling } from '@/utils/usePolling';

const REFRESH_MS = 10000;

const waitingText = ({ isLive, position }: QueuePlace) => {
  if (isLive) return "It's your turn. Please go in.";
  const ahead = position - 1;
  if (ahead === 0) return "You're next.";
  return `${ahead} ${ahead === 1 ? 'person' : 'people'} ahead of you.`;
};

export default function QueuePage() {
  const [queues, setQueues] = useState<QueuePlace[] | null>(null);
  const [error, setError] = useState('');
  const { onQueueChange } = useNotifications();
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setQueues(await getMyQueues());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load your queue');
    } finally {
      setRefreshing(false);
    }
  }, []);

  usePolling(load, REFRESH_MS, onQueueChange);

  return (
    <div className="space-y-6">
      <Toolbar
        actions={
          <Button type="button" variant="outline" size="sm" onClick={load} disabled={refreshing}>
            <RefreshCw className={cn(refreshing && 'animate-spin')} />
            Refresh
          </Button>
        }
      >
        <p className="text-sm text-muted-foreground">Your place in line for today's confirmed appointments.</p>
      </Toolbar>

      {error && <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>}

      {queues === null && !error && (
        <PageLoader />
      )}

      {queues?.length === 0 && (
        <Card>
          <EmptyState
            icon={<Clock />}
            title="You're not in a queue today"
            description="You join automatically on the day of a confirmed appointment."
            action={<Link to="/patient/appointments" className={cn(TEXT_LINK, 'text-sm')}>See your appointments</Link>}
          />
        </Card>
      )}

      <div className="space-y-4" aria-live="polite">
        {queues?.map((queue) => (
          <Card
            key={queue.appointmentId}
            className={cn('flex items-center gap-4 p-4 sm:gap-6 sm:p-5', queue.isLive && 'border-primary/40')}
          >
            <div className="flex flex-col items-center gap-1.5">
              <QueueRing position={queue.position} total={queue.total} isLive={queue.isLive} />
              <span className="text-xs tabular-nums text-muted-foreground">of {queue.total}</span>
            </div>

            <div className="min-w-0">
              <h2 className="text-md font-semibold">{queue.doctorName}</h2>
              {queue.specialty && <p className="text-sm text-muted-foreground">{queue.specialty}</p>}
              <p className="mt-3 text-sm font-medium">
                {queue.isLive ? <Badge variant="soft" tone="success">{waitingText(queue)}</Badge> : waitingText(queue)}
              </p>
              <p className="mt-1 text-sm tabular-nums text-muted-foreground">
                Booked for {queue.time}
                {queue.bookedForName && `, for ${queue.bookedForName}`}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
