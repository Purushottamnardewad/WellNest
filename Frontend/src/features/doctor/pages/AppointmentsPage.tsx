import { useEffect, useRef, useState } from 'react';
import PageTransition from '@/components/shared/PageTransition';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { updateAppointmentStatus } from '@/utils/api';
import { Loader2, Video, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const AppointmentsPage = () => {
  const [appointments, setAppointments] = useState({
    upcoming: [],
    ongoing: [],
    completed: [],
  } as any);
  const [loading, setLoading] = useState(true);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const prevPendingIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedOnceRef = useRef(false);
  const notificationSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    notificationSoundRef.current = new Audio('/notification.mp3');
  }, []);

  const groupAppointments = (data: any[]) => {
    const getAppointmentDate = (a: any) => {
      const rawDate = (a.date || a.appointmentDate || "").toString();
      const datePart = rawDate.includes("T") ? rawDate.split("T")[0] : rawDate;
      const dateTime = new Date(`${datePart} ${a.time || "00:00"}`);

      if (Number.isNaN(dateTime.getTime())) {
        return new Date(rawDate);
      }

      return dateTime;
    };

    const isToday = (d: Date) => {
      const today = new Date();
      return d.toDateString() === today.toDateString();
    };

    const isFuture = (d: Date) => d > new Date();

    const isPast = (d: Date) => d < new Date();

    const grouped = {
      upcoming: data.filter((a: any) => {
        const d = getAppointmentDate(a);
        return (
          a.status === "pending" ||
          (a.status === "approved" && isFuture(d))
        );
      }),

      ongoing: data.filter((a: any) => {
        const d = getAppointmentDate(a);
        return (
          (a.status === "approved" && isToday(d)) ||
          a.status === "ongoing"
        );
      }),

      completed: data.filter((a: any) => {
        const d = getAppointmentDate(a);
        return (
          a.status === "completed" ||
          a.status === "rejected" ||
          (a.status === "approved" && isPast(d))
        );
      }),
    };

    return {
      upcoming: grouped.upcoming.map((a: any) => ({
        ...a,
        patient: {
          name: a.bookedForName || a.patient?.name || "Self",
          initials: (a.bookedForName || a.patient?.name || "Self").charAt(0),
        },
      })),
      ongoing: grouped.ongoing.map((a: any) => ({
        ...a,
        patient: {
          name: a.bookedForName || a.patient?.name || "Self",
          initials: (a.bookedForName || a.patient?.name || "Self").charAt(0),
        },
      })),
      completed: grouped.completed.map((a: any) => ({
        ...a,
        patient: {
          name: a.bookedForName || a.patient?.name || "Self",
          initials: (a.bookedForName || a.patient?.name || "Self").charAt(0),
        },
      })),
    };
  };

  const fetchAppointments = async (showLoader = false) => {
    try {
      if (showLoader) {
        setLoading(true);
      }
      const token = localStorage.getItem("token");

      const res = await fetch("http://localhost:5002/api/doctor/appointments", {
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
        }
      }

      prevPendingIdsRef.current = currentPendingIds;
      hasLoadedOnceRef.current = true;

      setAppointments(groupAppointments(data));
    } catch (err) {
      console.error(err);
      setAppointments({ upcoming: [], ongoing: [], completed: [] });
    } finally {
      if (showLoader) {
        setLoading(false);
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

  const handleStatusChange = async (id: string, status: string) => {
    try {
      setLoadingId(id);
      console.log("Updating:", id, status);

      const response = await updateAppointmentStatus(id, status);

      if (!response?.success) {
        console.error("Failed to update status:", response);
        toast.error("Failed to update appointment");
        return;
      }

      await fetchAppointments(false);
      toast.success(`Appointment ${status === "approved" ? "Approved" : status === "rejected" ? "Rejected" : "Updated"}`);
    } catch (error) {
      console.error("Failed to update status:", error);
      toast.error("Failed to update appointment");
    } finally {
      setLoadingId(null);
    }
  };

  const AppointmentCard = ({ appointment }: { appointment: any }) => (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="border border-border bg-card rounded-lg p-4 hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between">

        {/* LEFT */}
        <div className="flex items-center space-x-4">

          <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
            <span className="text-primary-foreground font-semibold">
              {appointment.patient.initials}
            </span>
          </div>

          <div>
            <p className="font-semibold text-foreground">
              {appointment.patient.name}
            </p>
            <p className="text-sm text-muted-foreground">
              {appointment.type} • {appointment.time}
            </p>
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

          <Button variant="outline" size="sm">
            <FileText className="w-4 h-4 mr-2" />
            Details
          </Button>

          {appointment.status === "approved" && (
            <Button
              size="sm"
              onClick={() => handleStatusChange(appointment._id || appointment.id, "ongoing")}
            >
              <Video className="w-4 h-4 mr-2" />
              Start Call
            </Button>
          )}

          {appointment.status === "pending" && (
            <>
              <Button
                size="sm"
                className="bg-green-600 hover:bg-green-700"
                disabled={loadingId === (appointment._id || appointment.id)}
                onClick={() => handleStatusChange(appointment._id || appointment.id, "approved")}
              >
                {loadingId === (appointment._id || appointment.id) ? "Updating..." : "Approve"}
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={loadingId === (appointment._id || appointment.id)}
                onClick={() => handleStatusChange(appointment._id || appointment.id, "rejected")}
              >
                {loadingId === (appointment._id || appointment.id) ? "Updating..." : "Reject"}
              </Button>
            </>
          )}

          {appointment.status === "rejected" && (
            <Button size="sm" disabled>
              Rejected
            </Button>
          )}

        </div>

      </div>
    </motion.div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="p-6 bg-background text-foreground min-h-screen">

        <Card className="bg-card text-card-foreground border-border">

          <CardHeader>
            <CardTitle>Manage Appointments</CardTitle>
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
                {appointments.upcoming.map((apt: any) => (
                  <AppointmentCard key={apt._id} appointment={apt} />
                ))}
              </TabsContent>

              <TabsContent value="ongoing" className="mt-4 space-y-4">
                {appointments.ongoing.map((apt: any) => (
                  <AppointmentCard key={apt._id} appointment={apt} />
                ))}
              </TabsContent>

              <TabsContent value="completed" className="mt-4 space-y-4">
                {appointments.completed.map((apt: any) => (
                  <AppointmentCard key={apt._id} appointment={apt} />
                ))}
              </TabsContent>

            </Tabs>

          </CardContent>

        </Card>

      </div>
    </PageTransition>
  );
};

export default AppointmentsPage;