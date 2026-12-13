import { useEffect, useRef, useState } from 'react';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { PageLoader } from '@/components/shared/PageLoader';
import { matches, SearchInput } from '@/components/shared/SearchInput';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { updateAppointmentStatus, API_BASE } from '@/utils/api';
import { appointmentDay, byStart, clinicDay, countdown, formatDay } from '@/utils/clinicTime';
import { FileText, Play } from 'lucide-react';
import { initialsOf } from '@/utils/people';
import { toast } from 'sonner';
import { AppointmentDetailsModal } from '../components/AppointmentDetailsModal';

const AppointmentsPage = () => {
  const [detailsModalId, setDetailsModalId] = useState<string | null>(null);

  const confirm = useConfirm();
  const [search, setSearch] = useState('');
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
    notificationSoundRef.current = new Audio(`${import.meta.env.BASE_URL}notification.mp3`);
  }, []);

  const groupAppointments = (data: any[]) => {
    const today = clinicDay();
    const isClosed = (a: any) => ["completed", "rejected", "cancelled"].includes(a.status);
    const isPast = (a: any) => isClosed(a) || appointmentDay(a) < today;
    const isToday = (a: any) => !isPast(a) && a.status !== "pending" && appointmentDay(a) === today;

    const withPatient = (a: any) => {
      const name = a.bookedForName || a.patientId?.name || a.patient?.name || "Unknown Patient";
      return { ...a, patient: { name, initials: initialsOf(name) } };
    };

    // Each appointment lands in exactly one tab
    return {
      upcoming: data.filter((a) => !isPast(a) && !isToday(a)).sort(byStart).map(withPatient),
      ongoing: data.filter(isToday).sort(byStart).map(withPatient),
      completed: data.filter(isPast).sort((a, b) => byStart(b, a)).map(withPatient),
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
      const token = localStorage.getItem("wellnest.token");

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
      await updateAppointmentStatus(id, status);
      if (status === "approved") {
        toast.success("Appointment approved");
      } else if (status === "rejected") {
        toast.success("Appointment rejected");
      } else {
        toast.success("Appointment updated");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update appointment");
    } finally {
      await fetchAppointments(false);
      setLoadingId(null);
    }
  };

  const askToCancel = async (appointment: any) => {
    const sure = await confirm({
      title: `Cancel ${appointment.patient.name}'s appointment?`,
      description: "They'll be told it isn't going ahead.",
      confirmLabel: 'Cancel Appointment',
    });
    if (sure) handleStatusChange(appointment._id, 'cancelled');
  };

  const renderCard = (appointment: any) => {
    const isTodayAppointment = appointmentDay(appointment) === clinicDay();
    const when = isTodayAppointment
      ? appointment.time
      : `${formatDay(appointmentDay(appointment))}, ${appointment.time}`;
    const startsIn = ['pending', 'approved'].includes(appointment.status) ? countdown(appointment, new Date(timeTick)) : '';
    const change = (status: string) => ({
      size: 'sm' as const,
      disabled: loadingId === appointment._id,
      onClick: () => handleStatusChange(appointment._id, status),
    });

    return (
      <li key={appointment._id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4">
        <div className="flex min-w-0 items-center gap-4">
          <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground sm:flex">
            {appointment.patient.initials}
          </div>
          <div className="min-w-0 space-y-1">
            <h2 className="font-semibold">{appointment.patient.name}</h2>
            <p className="text-sm text-muted-foreground">
              <span className="capitalize">{appointment.type}</span>, {when}
              {startsIn && `. ${startsIn}`}
            </p>
            <StatusBadge status={appointment.status} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setDetailsModalId(appointment._id)}>
            <FileText className="mr-2 h-4 w-4" aria-hidden /> Details
          </Button>
          {appointment.status === 'approved' && isTodayAppointment && (
            <Button {...change('ongoing')}><Play className="mr-2 h-4 w-4" aria-hidden /> Start</Button>
          )}
          {appointment.status === 'approved' && appointmentDay(appointment) >= clinicDay() && (
            <Button {...change('cancelled')} variant="outline" onClick={() => askToCancel(appointment)}>Cancel</Button>
          )}
          {appointment.status === 'ongoing' && <Button {...change('completed')}>Complete</Button>}
          {appointment.status === 'pending' && appointmentDay(appointment) >= clinicDay() && (
            <>
              <Button {...change('approved')}>Approve</Button>
              <Button {...change('rejected')} variant="outline">Reject</Button>
            </>
          )}
        </div>
      </li>
    );
  };

  if (loading) return <PageLoader />;

  const tabs = [
    { value: 'upcoming', label: 'Upcoming', items: appointments.upcoming },
    { value: 'ongoing', label: 'Today', items: appointments.ongoing },
    { value: 'completed', label: 'Past', items: appointments.completed },
  ].map((tab) => ({ ...tab, items: tab.items.filter((item: any) => matches(search, item.patient.name)) }));

  return (
    <>
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <SearchInput label="Search by patient" value={search} onChange={setSearch} />
          <p role="status" className="text-xs text-muted-foreground">{refreshing && 'Refreshing...'}</p>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="upcoming">
            <TabsList className="grid w-full grid-cols-3">
              {tabs.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>{tab.label} ({tab.items.length})</TabsTrigger>
              ))}
            </TabsList>
            {tabs.map((tab) => (
              <TabsContent key={tab.value} value={tab.value} className="mt-4">
                {tab.items.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    {search ? `No patients match "${search}".` : 'No appointments here yet.'}
                  </p>
                ) : (
                  <ul className="space-y-3">{tab.items.map(renderCard)}</ul>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
      <AppointmentDetailsModal appointmentId={detailsModalId} onClose={() => setDetailsModalId(null)} />
    </>
  );
};

export default AppointmentsPage;
