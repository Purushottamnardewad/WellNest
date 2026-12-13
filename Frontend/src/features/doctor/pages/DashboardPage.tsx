import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLoader } from '@/components/shared/PageLoader';
import { StatsCard } from '@/components/shared/StatsCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { API_BASE, callNextPatient, getDashboardStats, updateAppointmentStatus } from '@/utils/api';
import { appointmentDay, byStart, clinicDay } from '@/utils/clinicTime';
import { toast } from 'sonner';
import { Calendar, CheckCircle, IndianRupee, Search, Star, Users } from 'lucide-react';

const ICONS: Record<string, typeof Calendar> = { Calendar, Users, CheckCircle, IndianRupee };

const DashboardPage = () => {
  const navigate = useNavigate();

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

  const currentPatientId = schedule.find((item: any) => item.status === "ongoing")?._id;

  if (loading) return <PageLoader />;

  return (
    <>
      <div className="space-y-6">

        {/* STATS */}
        {stats.length === 0 ? (
          <div className="w-full p-6 bg-card border border-border rounded-lg text-center">
            <p className="text-muted-foreground">We couldn't load today's numbers. Please refresh the page.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = ICONS[stat.icon];
              return <StatsCard key={stat.title} title={stat.title} value={stat.value} icon={<Icon className="h-5 w-5" />} />;
            })}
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
                      ? "border-l-4 border-primary bg-primary/10"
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
                    </p>
                    <p className="text-sm text-muted-foreground">{item.type}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-medium">{item.time}</p>
                    <StatusBadge status={item.status} />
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
                <Search className="w-7 h-7 text-primary mb-2" aria-hidden />
                <p>Find Patient</p>
              </Button>

              <Button variant="outline" onClick={() => navigate('/doctor/reviews')} className="h-24 flex flex-col items-center justify-center">
                <Star className="w-7 h-7 text-primary mb-2" aria-hidden />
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