import { memo, useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { updateAppointmentStatus, API_BASE } from '@/utils/api';
import { Video, FileText, Loader2, CalendarX2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { AppointmentDetailsModal } from '../components/AppointmentDetailsModal';

const AppointmentsPage = () => {
  const [detailsModalId, setDetailsModalId] = useState<string | null>(null);

  const SkeletonCard = () => (
    <div className="animate-pulse bg-muted rounded-lg h-20 w-full"></div>
  );

  const EmptyState = () => (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
        <CalendarX2 className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="text-base font-medium text-foreground">No appointments yet</p>
      <p className="text-sm text-muted-foreground mt-1">New bookings will appear here</p>
    </div>
  );

  const [appointments, setAppointments] = useState({
    upcoming: [],
    ongoing: [],
    completed: [],
  } as any);
  const [timeTick, setTimeTick] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const prevPendingIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedOnceRef = useRef(false);
  const notificationSoundRef = useRef<HTMLAudioElement | null>(null);
  const appointmentsSignatureRef = useRef<string>("");

  useEffect(() => {
    notificationSoundRef.current = new Audio('/notification.mp3');
  }, []);

  const getAppointmentDateTime = (a: any) => {
    const rawDate = (a.date || a.appointmentDate || "").toString();
    const datePart = rawDate.includes("T") ? rawDate.split("T")[0] : rawDate;
    const dateTime = new Date(`${datePart} ${a.time || "00:00"}`);

    if (Number.isNaN(dateTime.getTime())) {
      return new Date(rawDate);
    }

    return dateTime;
  };

  const getCountdownLabel = (a: any) => {
    const diffMs = getAppointmentDateTime(a).getTime() - timeTick;
    if (diffMs <= 0) return null;

    const totalMinutes = Math.floor(diffMs / 60000);
    if (totalMinutes < 60) {
      return `Starts in ${totalMinutes} min`;
    }

    const totalHours = Math.floor(totalMinutes / 60);
    return `Starts in ${totalHours} hr${totalHours > 1 ? "s" : ""}`;
  };

  const groupAppointments = (data: any[]) => {
    const now = new Date();
    const isToday = (d: Date) => d.toDateString() === now.toDateString();
    const isFuture = (d: Date) => d > now;
    const isBeforeToday = (d: Date) => {
      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0);

      const dateStart = new Date(d);
      dateStart.setHours(0, 0, 0, 0);

      return dateStart < todayStart;
    };
    const toMinutes = (time: string) => {
      if (!time) return Number.MAX_SAFE_INTEGER;

      const [t, modifier] = time.split(" ");
      let [hours, minutes] = t.split(":").map(Number);

      if (modifier === "PM" && hours !== 12) hours += 12;
      if (modifier === "AM" && hours === 12) hours = 0;

      return hours * 60 + minutes;
    };
    const sortByTimeAsc = (a: any, b: any) => toMinutes(a.time) - toMinutes(b.time);

    const grouped = {
      upcoming: data.filter((a: any) => {
        const d = getAppointmentDateTime(a);
        if (isBeforeToday(d)) return false;

        return (
          a.status === "pending" ||
          (a.status === "approved" && isFuture(d))
        );
      }).sort(sortByTimeAsc),

      ongoing: data.filter((a: any) => {
        const d = getAppointmentDateTime(a);
        if (isBeforeToday(d)) return false;

        return (
          (a.status === "approved" && isToday(d)) ||
          (a.status === "ongoing" && isToday(d))
        );
      }).sort(sortByTimeAsc),

      completed: data.filter((a: any) => {
        const d = getAppointmentDateTime(a);
        return (
          isBeforeToday(d) ||
          a.status === "completed" ||
          a.status === "rejected"
        );
      }).sort(sortByTimeAsc),
    };

    return {
      upcoming: grouped.upcoming.map((a: any) => ({
        ...a,
        patient: {
          name: a.bookedForName || a.patientId?.name || a.patient?.name || "Self",
          initials: (a.bookedForName || a.patientId?.name || a.patient?.name || "Self").charAt(0),
        },
      })),
      ongoing: grouped.ongoing.map((a: any) => ({
        ...a,
        patient: {
          name: a.bookedForName || a.patientId?.name || a.patient?.name || "Self",
          initials: (a.bookedForName || a.patientId?.name || a.patient?.name || "Self").charAt(0),
        },
      })),
      completed: grouped.completed.map((a: any) => ({
        ...a,
        patient: {
          name: a.bookedForName || a.patientId?.name || a.patient?.name || "Self",
          initials: (a.bookedForName || a.patientId?.name || a.patient?.name || "Self").charAt(0),
        },
      })),
    };
  };

  const setAppointmentsIfChanged = (nextAppointments: any) => {
    const nextSignature = JSON.stringify(nextAppointments);
    if (nextSignature === appointmentsSignatureRef.current) {
      return false;
    }

    appointmentsSignatureRef.current = nextSignature;
    setAppointments(nextAppointments);
    return true;
  };

  const fetchAppointments = async (showLoader = false) => {
    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      const token = localStorage.getItem("token");

      const res = await fetch(`${API_BASE}/doctor/appointments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await res.json();
      const data = Array.isArray(result?.data) ? result.data : [];

      const currentPendingIds = new Set<string>(
        data
          .filter((a: any) => a.status === "pending")
          .map((a: any) => String(a._id || a.id))
      );

      if (hasLoadedOnceRef.current) {
        const hasNewPending = Array.from(currentPendingIds).some(
          (id) => !prevPendingIdsRef.current.has(id)
        );

        if (hasNewPending) {
          notificationSoundRef.current?.play().catch(() => {});
          toast.success("New appointment received");
        }
      }

      prevPendingIdsRef.current = currentPendingIds;
      hasLoadedOnceRef.current = true;

      setAppointmentsIfChanged(groupAppointments(data));
    } catch (err) {
      console.error(err);
      setAppointmentsIfChanged({ upcoming: [], ongoing: [], completed: [] });
    } finally {
      if (showLoader) {
        setLoading(false);
      } else {
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    fetchAppointments(true);

    const interval = setInterval(() => {
      fetchAppointments(false);
    }, 25000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const minuteInterval = setInterval(() => {
      setTimeTick(Date.now());
      setAppointments((prev: any) => {
        const all = [...prev.upcoming, ...prev.ongoing, ...prev.completed];
        const regrouped = groupAppointments(all);
        const nextSignature = JSON.stringify(regrouped);

        if (nextSignature === appointmentsSignatureRef.current) {
          return prev;
        }

        appointmentsSignatureRef.current = nextSignature;
        return regrouped;
      });
    }, 60000);

    return () => clearInterval(minuteInterval);
  }, []);

  const handleStatusChange = async (id: string, status: string) => {
    try {
      setLoadingId(id);
      console.log("Updating:", id, status);

      const response = await updateAppointmentStatus(id, status);

      if (!response) {
        console.error("Failed to update status: empty response");
        toast.error("Failed to update appointment");
        return;
      }

      await fetchAppointments(false);
      if (status === "approved") {
        toast.success("Appointment approved");
      } else if (status === "rejected") {
        toast.error("Appointment rejected");
      } else {
        toast.success("Appointment updated");
      }
    } catch (error) {
      console.error("Failed to update status:", error);
      toast.error("Failed to update appointment");
    } finally {
      setLoadingId(null);
    }
  };

  const AppointmentCard = memo(({ appointment }: { appointment: any }) => {
    const appointmentDateTime = getAppointmentDateTime(appointment);
    const isTodayAppointment = appointmentDateTime.toDateString() === new Date().toDateString();
    const displayTime = appointment.time || "--:--";
    const formattedAppointmentDateTime = isTodayAppointment
      ? displayTime
      : `${appointmentDateTime.toLocaleDateString([], { month: "short", day: "numeric" })}, ${displayTime}`;

    const isLive = appointment.status === "approved" && isTodayAppointment;
    const countdownLabel = getCountdownLabel(appointment);

    return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.3 }}
      className="border border-border bg-card rounded-lg p-4 hover:shadow-lg transition-all duration-200"
    >
      <div className="flex items-center justify-between">

        {/* LEFT */}
        <div className="flex items-center space-x-4">

          <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
            <span className="text-primary-foreground font-semibold">
              {appointment?.patient?.initials || 'U'}
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
            <p className="font-semibold text-foreground">
              {appointment?.patient?.name || 'Unknown Patient'}
            </p>
            {isLive && (
              <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full animate-pulse">
                Live
              </span>
            )}
            </div>
            <p className="text-sm text-muted-foreground">
              {appointment.type} • {formattedAppointmentDateTime}
            </p>
            {countdownLabel && (
              <p className="text-xs text-muted-foreground">{countdownLabel}</p>
            )}
            <span
              className={`inline-flex mt-2 px-2 py-1 text-xs font-medium rounded-full ${
                appointment.status === "pending"
                  ? "bg-yellow-100 text-yellow-700"
                  : appointment.status === "approved"
                  ? "bg-green-100 text-green-700"
                  : appointment.status === "rejected"
                  ? "bg-red-100 text-red-700"
                  : appointment.status === "completed"
                  ? "bg-gray-100 text-gray-700"
                  : "bg-blue-100 text-blue-700"
              }`}
            >
              {appointment.status}
            </span>
          </div>

        </div>

        {/* RIGHT */}
        <div className="flex space-x-2">

          <motion.div whileTap={{ scale: 0.95 }}>
            <Button variant="outline" size="sm" onClick={() => setDetailsModalId(appointment._id || appointment.id)}>
              <FileText className="w-4 h-4 mr-2" />
              Details
            </Button>
          </motion.div>

          {appointment.status === "approved" && (
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button
                size="sm"
                onClick={() => handleStatusChange(appointment._id || appointment.id, "ongoing")}
              >
                <Video className="w-4 h-4 mr-2" />
                Start Call
              </Button>
            </motion.div>
          )}

          {appointment.status === "pending" && (
            <>
              <motion.div whileTap={{ scale: 0.95 }}>
                <Button
                  size="sm"
                  className="bg-green-600 hover:bg-green-700"
                  disabled={loadingId === (appointment._id || appointment.id)}
                  onClick={() => handleStatusChange(appointment._id || appointment.id, "approved")}
                >
                  {loadingId === (appointment._id || appointment.id) ? "Updating..." : "Approve"}
                </Button>
              </motion.div>
              <motion.div whileTap={{ scale: 0.95 }}>
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={loadingId === (appointment._id || appointment.id)}
                  onClick={() => handleStatusChange(appointment._id || appointment.id, "rejected")}
                >
                  {loadingId === (appointment._id || appointment.id) ? "Updating..." : "Reject"}
                </Button>
              </motion.div>
            </>
          )}

          {appointment.status === "rejected" && (
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button size="sm" disabled>
                Rejected
              </Button>
            </motion.div>
          )}

        </div>

      </div>
    </motion.div>
  );
  });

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
      <div className="p-6 bg-background text-foreground min-h-screen">

        <Card className="bg-card text-card-foreground border-border">

          <CardHeader>
            <CardTitle>Manage Appointments</CardTitle>
            {refreshing && (
              <p className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                <Loader2 className="animate-spin w-4 h-4" />
                Refreshing...
              </p>
            )}
          </CardHeader>

          <CardContent>

            <Tabs defaultValue="upcoming">

              <TabsList className="grid w-full grid-cols-3 bg-muted">

                <TabsTrigger value="upcoming">
                  Upcoming ({appointments.upcoming.length})
                </TabsTrigger>

                <TabsTrigger value="ongoing">
                  Ongoing ({appointments.ongoing.length})
                </TabsTrigger>

                <TabsTrigger value="completed">
                  Completed ({appointments.completed.length})
                </TabsTrigger>

              </TabsList>

              <TabsContent value="upcoming" className="mt-4 space-y-4">
                {appointments.upcoming.length === 0 ? (
                  <EmptyState />
                ) : (
                  appointments.upcoming.map((apt: any) => (
                    <AppointmentCard key={apt._id} appointment={apt} />
                  ))
                )}
              </TabsContent>

              <TabsContent value="ongoing" className="mt-4 space-y-4">
                {appointments.ongoing.length === 0 ? (
                  <EmptyState />
                ) : (
                  appointments.ongoing.map((apt: any) => (
                    <AppointmentCard key={apt._id} appointment={apt} />
                  ))
                )}
              </TabsContent>

              <TabsContent value="completed" className="mt-4 space-y-4">
                {appointments.completed.length === 0 ? (
                  <EmptyState />
                ) : (
                  appointments.completed.map((apt: any) => (
                    <AppointmentCard key={apt._id} appointment={apt} />
                  ))
                )}
              </TabsContent>

            </Tabs>

          </CardContent>

        </Card>

      </div>
      <AppointmentDetailsModal 
        isOpen={!!detailsModalId}
        appointmentId={detailsModalId!}
        onClose={() => setDetailsModalId(null)}
      />
    </>
  );
};

export default AppointmentsPage;