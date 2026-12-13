import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StatCard from '@/components/shared/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { API_BASE, callNextPatient, getDashboardStats, updateAppointmentStatus } from '@/utils/api';
import { appointmentDay, byStart, clinicDay } from '@/utils/clinicTime';
import { toast } from 'sonner';
import { Search, Star } from 'lucide-react';

const DashboardPage = () => {
  const navigate = useNavigate();

  const SkeletonCard = () => (
    <div className="animate-pulse bg-muted rounded-lg h-20 w-full"></div>
  );

  const [stats, setStats] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async (showLoader = false) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      const statsData = await getDashboardStats();

      const token = localStorage.getItem("wellnest.token");
      const res = await fetch(`${API_BASE}/doctor/appointments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      const allAppointments = data.success ? data.data : [];
      const today = clinicDay();

      const scheduleData = allAppointments
        .filter((item: any) =>
          appointmentDay(item) === today && !["rejected", "cancelled"].includes(item.status)
        )
        .sort((a: any, b: any) =>
          Number(b.status === "ongoing") - Number(a.status === "ongoing") || byStart(a, b)
        );

      setStats(statsData);
      setSchedule(scheduleData);

    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchData(true);

    const interval = setInterval(() => {
      fetchData(false);
    }, 25000);

    return () => clearInterval(interval);
  }, []);

  const callNext = async () => {
    try {
      const { nextAppointmentId } = await callNextPatient();
      toast.success(nextAppointmentId ? "Next patient called" : "No more patients waiting");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to call the next patient");
    }
    fetchData();
  };

  const completeCurrentPatient = async () => {
    const current = schedule.find((a: any) => a.status === "ongoing");
    if (!current) {
      toast.info("No patient is with you right now");
      return;
    }

    try {
      await updateAppointmentStatus(current._id, "completed");
      toast.success("Appointment completed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update appointment");
    }
    fetchData();
  };

  const getStatusIndicator = (status: string) => {
    if (status === 'approved') return <span className="inline-block w-2 h-2 bg-green-500 rounded-full"></span>;
    if (status === 'pending') return <span className="inline-block w-2 h-2 bg-yellow-500 rounded-full"></span>;
    if (status === 'rejected') return <span className="inline-block w-2 h-2 bg-red-500 rounded-full"></span>;
    return <span className="inline-block w-2 h-2 bg-primary rounded-full"></span>;
  };

  const currentPatientId = schedule.find((item: any) => item.status === "ongoing")?._id;

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  return (
    <>
      <div className="p-6 space-y-6 bg-background text-foreground min-h-screen">

        {/* STATS */}
        {stats.length === 0 ? (
          <div className="w-full p-6 bg-card border border-border rounded-lg text-center">
            <p className="text-muted-foreground">We couldn't load today's numbers. Please refresh the page.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat) => (
              <StatCard key={stat.title} {...stat} iconName={stat.icon as any} />
            ))}
          </div>
        )}

        {/* MAIN CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* SCHEDULE */}
          <Card className="bg-card text-card-foreground border-border">
            <CardHeader>
              <CardTitle>Today's Schedule</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {schedule.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center">No appointments for today</p>
              ) : schedule.map((item) => (
                <div
                  key={item._id}
                  className={`flex items-center space-x-4 p-3 rounded-lg transition-all duration-200 ${
                    item._id === currentPatientId
                      ? "bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 scale-[1.02] shadow-[0_0_0_1px_rgba(34,197,94,0.2),0_8px_24px_-12px_rgba(34,197,94,0.65)]"
                      : "bg-muted"
                  }`}
                >

                  <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shrink-0">
                    <span className="text-primary-foreground font-semibold text-sm">
                      {(item.bookedForName || item.patientId?.name || item.patient?.name || "Self").charAt(0)}
                    </span>
                  </div>

                  <div className="flex-1">
                    <p className="font-medium">
                      {item.bookedForName || item.patientId?.name || item.patient?.name || "Self"}
                      {item.status === "ongoing" && (
                        <span className="text-xs bg-red-500 text-white px-2 py-1 rounded-full ml-2">
                          Live
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">{item.type}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-medium">{item.time}</p>
                    {getStatusIndicator(item.status)}
                  </div>

                </div>
              ))}
            </CardContent>
          </Card>

          {/* QUICK ACTIONS */}
          <Card className="bg-card text-card-foreground border-border">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>

            <CardContent className="grid grid-cols-2 gap-4">

              <div className="flex gap-2 col-span-2">
                <Button onClick={callNext}>Call Next</Button>
                <Button variant="outline" onClick={completeCurrentPatient}>
                  Mark Completed
                </Button>
              </div>

              <Button variant="outline" onClick={() => navigate('/doctor/records')} className="h-24 flex flex-col items-center justify-center">
                <Search className="w-8 h-8 text-blue-500 mb-2"/>
                <p>Find Patient</p>
              </Button>

              <Button variant="outline" onClick={() => navigate('/doctor/reviews')} className="h-24 flex flex-col items-center justify-center">
                <Star className="w-8 h-8 text-purple-500 mb-2"/>
                <p>View Reviews</p>
              </Button>

            </CardContent>
          </Card>

        </div>

      </div>
    </>
  );
};

export default DashboardPage;