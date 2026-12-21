import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/shared/Avatar';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { StatsCard, StatsGrid } from '@/components/shared/StatsCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNotifications } from '@/context/NotificationContext';
import { cn } from '@/lib/utils';
import { API_BASE, callNextPatient, getDashboardStats, updateAppointmentStatus } from '@/utils/api';
import { appointmentDay, byStart, clinicDay } from '@/utils/clinicTime';
import { usePolling } from '@/utils/usePolling';
import { toast } from 'sonner';
import { Calendar, CheckCircle, ChevronRight, CircleAlert, IndianRupee, Search, Star, Users } from 'lucide-react';

const ICONS: Record<string, typeof Calendar> = { Calendar, Users, CheckCircle, IndianRupee };

const ACTION_ROW =
  'group flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5';
const ACTION_ICON = 'flex size-8 items-center justify-center rounded-md bg-foreground/[0.06] text-muted-foreground [&_svg]:size-4';
const ACTION_ARROW = 'size-4 text-subtle-foreground transition-transform group-hover:translate-x-0.5';

const DashboardPage = () => {
  const navigate = useNavigate();
  const { onQueueChange } = useNotifications();

  const [stats, setStats] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // A failed refresh keeps what is on screen
  const fetchData = async () => {
    try {
      const statsData = await getDashboardStats();

      const token = localStorage.getItem("wellnest.token");
      const res = await fetch(`${API_BASE}/doctor/appointments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to load appointments");
      const allAppointments = data.data;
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

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  usePolling(fetchData, 25000, onQueueChange);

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
    <div className="space-y-8">
      {/* STATS */}
      {stats.length === 0 ? (
        <Callout tone="danger" icon={<CircleAlert />}>We couldn't load today's numbers. Please refresh the page.</Callout>
      ) : (
        <StatsGrid className="grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = ICONS[stat.icon];
            return <StatsCard key={stat.title} title={stat.title} value={stat.value} icon={<Icon />} />;
          })}
        </StatsGrid>
      )}

      <div className="grid grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-3">
        {/* SCHEDULE */}
        <section className="min-w-0 lg:col-span-2">
          <SectionHeader title="Today's Schedule" />
          <Card className="overflow-hidden">
            {schedule.length === 0 ? (
              <EmptyState icon={<Calendar />} title="No appointments for today" />
            ) : (
              <ul>
                {schedule.map((item) => {
                  const isCurrent = item._id === currentPatientId;
                  const name = item.bookedForName || item.patientId?.name || item.patient?.name || "Self";
                  return (
                    <li
                      key={item._id}
                      className={cn(
                        "group relative flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5",
                        isCurrent && "bg-accent before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primary"
                      )}
                    >
                      <p className="w-[4.25rem] shrink-0 text-sm tabular-nums text-muted-foreground">{item.time}</p>

                      {/* The rail, from the first dot to the last */}
                      <span className="relative -my-3 w-px self-stretch" aria-hidden>
                        <span className="absolute inset-0 bg-border group-first:top-1/2 group-last:bottom-1/2" />
                        <span
                          className={cn(
                            "absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4",
                            isCurrent ? "bg-primary ring-accent" : "bg-subtle-foreground ring-card"
                          )}
                        />
                      </span>

                      <Avatar name={name} size="sm" className="hidden sm:inline-flex" />

                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium">{name}</p>
                        <p className="text-sm capitalize text-muted-foreground">{item.type}</p>
                      </div>

                      <StatusBadge status={item.status} />
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </section>

        {/* QUICK ACTIONS */}
        <section className="min-w-0">
          <SectionHeader title="Quick Actions" />
          <Card className="overflow-hidden">
            <div className="flex gap-2 p-4 sm:p-5">
              <Button className="flex-1" onClick={callNext}>Call Next</Button>
              <Button variant="outline" className="flex-1" onClick={completeCurrentPatient}>
                Mark Completed
              </Button>
            </div>

            <div className="divide-y border-t">
              <button type="button" onClick={() => navigate('/doctor/records')} className={ACTION_ROW}>
                <span className={ACTION_ICON} aria-hidden><Search /></span>
                <span className="flex-1">Find Patient</span>
                <ChevronRight className={ACTION_ARROW} aria-hidden />
              </button>

              <button type="button" onClick={() => navigate('/doctor/reviews')} className={ACTION_ROW}>
                <span className={ACTION_ICON} aria-hidden><Star /></span>
                <span className="flex-1">View Reviews</span>
                <ChevronRight className={ACTION_ARROW} aria-hidden />
              </button>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
};

export default DashboardPage;
