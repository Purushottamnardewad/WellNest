import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getPatientQueue, callNextPatient } from '@/utils/api';
import { Loader2, PhoneCall } from 'lucide-react';

const QueuePage = () => {
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [calling, setCalling] = useState(false);

  useEffect(() => {
    const fetchQueue = async () => {
      setLoading(true);
      const data = await getPatientQueue();
      setQueue(data);
      setLoading(false);
    };
    fetchQueue();
  }, []);

  const handleCallNext = async () => {
    setCalling(true);
    const updatedQueue = await callNextPatient();
    setQueue(updatedQueue);
    setCalling(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <div className="p-6 bg-background text-foreground min-h-screen">

        <Card className="bg-card text-card-foreground border-border">

          {/* HEADER */}
          <CardHeader className="flex flex-row items-center justify-between">

            <CardTitle>Live Patient Queue</CardTitle>

            <div className="flex items-center space-x-4">

              <span className="text-sm text-muted-foreground">
                Est. wait time:
                <span className="font-semibold text-primary ml-1">
                  5 mins
                </span>
              </span>

              <Button onClick={handleCallNext} disabled={calling}>
                {calling ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <PhoneCall className="w-4 h-4 mr-2" />
                )}
                Call Next Patient
              </Button>

            </div>
          </CardHeader>

          {/* CONTENT */}
          <CardContent className="space-y-4">

            {queue.length === 0 ? (
              <div className="py-8 text-center border-2 border-dashed border-border rounded-lg">
                <p className="text-muted-foreground font-medium">No patients currently in queue.</p>
                <p className="text-sm text-muted-foreground mt-1">Check back later or refresh.</p>
              </div>
            ) : queue.map((item, index) => {

              const isNext = index === 0;

              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between p-4 rounded-lg border-l-4 ${
                    isNext
                      ? 'bg-muted border-orange-500'
                      : 'bg-muted border-border'
                  }`}
                >

                  {/* LEFT */}
                  <div className="flex items-center space-x-4">

                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        isNext ? 'bg-orange-500' : 'bg-muted'
                      }`}
                    >
                      <span
                        className={`font-semibold text-sm ${
                          isNext
                            ? 'text-white'
                            : 'text-foreground'
                        }`}
                      >
                        {item.position}
                      </span>
                    </div>

                    <div>
                      <p className="font-medium text-foreground">
                        {item?.patient?.name || 'Unknown Patient'}
                      </p>

                      <p className="text-sm text-muted-foreground">
                        {item.type} • Waiting: {item.waitingTime} mins
                      </p>
                    </div>

                  </div>

                  {/* STATUS */}
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      isNext
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {item.status}
                  </span>

                </div>
              );
            })}

            {queue.length === 0 && (
              <p className="text-center text-muted-foreground py-8">
                The queue is empty.
              </p>
            )}

          </CardContent>

        </Card>

      </div>
    </>
  );
};

export default QueuePage;