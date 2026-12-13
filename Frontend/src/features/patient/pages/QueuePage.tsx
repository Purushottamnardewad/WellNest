import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, RefreshCw } from 'lucide-react';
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
    <div className="max-w-7xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Queue Status</h1>
          <p className="text-muted-foreground mt-1">Your place in line for today's confirmed appointments</p>
        </div>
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
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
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
              'bg-card border rounded-xl shadow-sm p-6 flex items-center gap-6',
              queue.isLive ? 'border-primary' : 'border-border'
            )}
          >
            <div
              className={cn(
                'rounded-2xl p-6 min-w-[110px] flex flex-col items-center text-white',
                queue.isLive ? 'bg-green-600' : queue.position === 1 ? 'bg-orange-500' : 'bg-teal-600'
              )}
            >
              <span className="text-3xl font-bold">{queue.isLive ? 'Now' : `#${queue.position}`}</span>
              <span className="text-sm text-white/90">of {queue.total}</span>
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
