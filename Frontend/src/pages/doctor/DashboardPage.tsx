import { useEffect, useState } from 'react';
import PageTransition from "@/components/shared/PageTransition";
import StatCard from '@/components/shared/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getDashboardStats, getTodaysSchedule, getNotifications } from '@/utils/api';
import { Loader2, Clock, FilePlus, Search, Star } from 'lucide-react';
import { useNavigate } from "react-router-dom";

const DashboardPage = () => {
  const [stats, setStats] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [statsData, scheduleData, notificationsData] = await Promise.all([ getDashboardStats(), getTodaysSchedule(), getNotifications() ]);
      setStats(statsData); setSchedule(scheduleData); setNotifications(notificationsData);
      setLoading(false);
    };
    fetchData();
  }, []);

  const getStatusIndicator = (status: string) => {
    if (status === 'Ongoing') return <span className="inline-block w-2 h-2 bg-orange-500 rounded-full animate-pulse"></span>;
    if (status === 'Completed') return <span className="inline-block w-2 h-2 bg-gray-400 rounded-full"></span>;
    return <span className="inline-block w-2 h-2 bg-blue-500 rounded-full"></span>;
  };

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;

  return (
    <PageTransition>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => <StatCard key={stat.title} {...stat} iconName={stat.icon as any} />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
                <CardHeader><CardTitle>Today's Schedule</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {schedule.map((item) => (
                    <div key={item.id} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                      <div className="w-10 h-10 bg-teal-600 rounded-full flex items-center justify-center shrink-0"><span className="text-white font-semibold text-sm">{item.patient.initials}</span></div>
                      <div className="flex-1"><p className="font-medium">{item.patient.name}</p><p className="text-sm text-gray-600">{item.type}</p></div>
                      <div className="text-right"><p className="text-sm font-medium">{item.time}</p>{getStatusIndicator(item.status)}</div>
                    </div>
                  ))}
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                    <Button variant="outline" className="h-24 flex flex-col items-center justify-center" onClick={() => navigate('/doctor/prescriptions')}><FilePlus className="w-8 h-8 text-teal-600 mb-2"/><p>New Prescription</p></Button>
                    <Button variant="outline" className="h-24 flex flex-col items-center justify-center" onClick={() => navigate('/doctor/queue')}><Clock className="w-8 h-8 text-orange-600 mb-2"/><p>View Queue</p></Button>
                    <Button variant="outline" className="h-24 flex flex-col items-center justify-center" onClick={() => navigate('/doctor/records')}><Search className="w-8 h-8 text-blue-600 mb-2"/><p>Find Patient</p></Button>
                    <Button variant="outline" className="h-24 flex flex-col items-center justify-center" onClick={() => navigate('/doctor/reviews')}><Star className="w-8 h-8 text-purple-600 mb-2"/><p>View Reviews</p></Button>
                </CardContent>
            </Card>
        </div>
      </div>
    </PageTransition>
  );
};
export default DashboardPage;