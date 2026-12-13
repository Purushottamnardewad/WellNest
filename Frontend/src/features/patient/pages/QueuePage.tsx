import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { PageLoader } from '@/components/shared/PageLoader';
import { cn } from '@/lib/utils';
import { getMyQueues } from '@/utils/api';
import type { QueuePlace } from '@/utils/api';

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

  useEffect(() => {
    load();
    const interval = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [load]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">Your place in line for today's confirmed appointments.</p>
        <button
          type="button"
          onClick={load}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 text-primary bg-primary/10 rounded-lg text-sm font-medium hover:bg-primary/20 transition"
        >
          <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-destructive" role="alert">{error}</p>}

      {queues === null && !error && (
        <PageLoader />
      )}

      {queues?.length === 0 && (
        <div className="bg-card border border-border rounded-xl p-10 text-center">
          <p className="font-medium text-foreground">You're not in a queue today</p>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            You join automatically on the day of a confirmed appointment.
          </p>
          <Link to="/patient/appointments" className="text-sm font-medium text-primary hover:underline">
            See your appointments
          </Link>
        </div>
      )}

      <div className="space-y-4" aria-live="polite">
        {queues?.map((queue) => (
          <div
            key={queue.appointmentId}
            className={cn(
              'bg-card border rounded-xl shadow-sm p-4 flex items-center gap-4 sm:p-6 sm:gap-6',
              queue.isLive ? 'border-primary' : 'border-border'
            )}
          >
            <div
              className={cn(
                'flex min-w-20 flex-col items-center rounded-2xl p-4 sm:min-w-28 sm:p-6',
                queue.isLive ? 'bg-primary text-primary-foreground' : 'bg-muted'
              )}
            >
              <span className="text-3xl font-bold">{queue.isLive ? 'Now' : `#${queue.position}`}</span>
              <span className="text-sm">of {queue.total}</span>
            </div>

            <div className="min-w-0">
              <h2 className="font-bold text-lg text-foreground">{queue.doctorName}</h2>
              {queue.specialty && <p className="text-sm text-muted-foreground">{queue.specialty}</p>}
              <p className="mt-2 font-medium text-foreground">{waitingText(queue)}</p>
              <p className="text-sm text-muted-foreground mt-1">
                Booked for {queue.time}
                {queue.bookedForName && `, for ${queue.bookedForName}`}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
