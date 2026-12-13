import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getPatientQueue, callNextPatient } from '@/utils/api';
import type { QueueEntry } from '@/utils/api';
import { cn } from '@/lib/utils';
import { Loader2, PhoneCall } from 'lucide-react';
import { toast } from 'sonner';

const REFRESH_MS = 15000;

const QueuePage = () => {
  const [queue, setQueue] = useState<QueueEntry[] | null>(null);
  const [error, setError] = useState('');
  const [calling, setCalling] = useState(false);

  const load = useCallback(async () => {
    try {
      setQueue(await getPatientQueue());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the queue');
    }
  }, []);

  useEffect(() => {
    load();
    const interval = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [load]);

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
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 bg-background text-foreground min-h-screen">
      <Card className="bg-card text-card-foreground border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Today's Patient Queue</CardTitle>
          <Button onClick={handleCallNext} disabled={calling || (!current && !next)}>
            {calling ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <PhoneCall className="w-4 h-4 mr-2" />
            )}
            {current && !next ? 'Complete Last Patient' : 'Call Next Patient'}
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}

          {queue?.length === 0 && (
            <div className="py-8 text-center border-2 border-dashed border-border rounded-lg">
              <p className="text-muted-foreground font-medium">No patients in the queue.</p>
              <p className="text-sm text-muted-foreground mt-1">
                Approved appointments for today appear here in time order.
              </p>
            </div>
          )}

          {queue?.map((item) => {
            const isCurrent = item === current;
            const isNext = item === next;

            return (
              <div
                key={item.id}
                className={cn(
                  'flex items-center justify-between p-4 rounded-lg border-l-4 bg-muted',
                  isCurrent ? 'border-green-600' : isNext ? 'border-orange-500' : 'border-border'
                )}
              >
                <div className="flex items-center space-x-4">
                  <div
                    className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm',
                      isCurrent ? 'bg-green-600 text-white' : isNext ? 'bg-orange-500 text-white' : 'bg-background text-foreground'
                    )}
                  >
                    {item.position}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{item.patient.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.time} • {item.type}
                    </p>
                  </div>
                </div>

                <span
                  className={cn(
                    'px-3 py-1 rounded-full text-sm font-medium',
                    isCurrent
                      ? 'bg-green-100 text-green-700'
                      : isNext
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-background text-muted-foreground'
                  )}
                >
                  {isCurrent ? 'With you now' : isNext ? 'Next' : 'Waiting'}
                </span>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
};

export default QueuePage;
