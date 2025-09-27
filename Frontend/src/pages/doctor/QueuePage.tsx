import { useEffect, useState } from 'react';
import PageTransition from '@/components/shared/PageTransition';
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
    return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }

  return (
    <PageTransition>
      <div className="p-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Live Patient Queue</CardTitle>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">Est. wait time: <span className="font-semibold text-teal-600">5 mins</span></span>
              <Button onClick={handleCallNext} disabled={calling}>
                {calling ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <PhoneCall className="w-4 h-4 mr-2" />}
                Call Next Patient
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {queue.map((item, index) => (
              <div key={item.id} className={`flex items-center justify-between p-4 rounded-lg border-l-4 ${index === 0 ? 'bg-orange-50 border-orange-500' : 'bg-gray-50 border-gray-300'}`}>
                <div className="flex items-center space-x-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${index === 0 ? 'bg-orange-600' : 'bg-gray-600'}`}>
                    <span className="text-white font-semibold text-sm">{item.position}</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">{item.patient.name}</p>
                    <p className="text-sm text-gray-600">{item.type} • Waiting: {item.waitingTime} mins</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${index === 0 ? 'bg-orange-100 text-orange-700' : 'bg-gray-200 text-gray-700'}`}>
                  {item.status}
                </span>
              </div>
            ))}
            {queue.length === 0 && <p className="text-center text-gray-500 py-8">The queue is empty.</p>}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
};

export default QueuePage;
