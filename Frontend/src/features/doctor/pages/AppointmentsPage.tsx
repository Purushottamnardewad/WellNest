import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/shared/Avatar';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { matches, SearchInput } from '@/components/shared/SearchInput';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { updateAppointmentStatus, API_BASE } from '@/utils/api';
import { appointmentDay, byStart, clinicDay, countdown, formatDay } from '@/utils/clinicTime';
import { Calendar, FileText, Play } from 'lucide-react';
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
      <li key={appointment._id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={appointment.patient.name} className="hidden sm:inline-flex" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="text-sm font-semibold">{appointment.patient.name}</h2>
              <StatusBadge status={appointment.status} />
            </div>
            <p className="mt-0.5 text-sm tabular-nums text-muted-foreground">
              <span className="capitalize">{appointment.type}</span>, {when}
              {startsIn && `. ${startsIn}`}
            </p>
          </div>
        </div>

        <div className="-ml-3 flex flex-wrap gap-2 sm:ml-0">
          <Button variant="ghost" size="sm" onClick={() => setDetailsModalId(appointment._id)}>
            <FileText aria-hidden /> Details
          </Button>
          {appointment.status === 'approved' && isTodayAppointment && (
            <Button {...change('ongoing')}><Play aria-hidden /> Start</Button>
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
      <Card className="overflow-hidden">
        <Tabs defaultValue="upcoming">
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <SearchInput label="Search by patient" value={search} onChange={setSearch} />
              <p role="status" className="text-xs text-subtle-foreground">{refreshing && 'Refreshing...'}</p>
            </div>
            <TabsList className="flex w-full sm:w-[26rem]">
              {tabs.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value} className="flex-auto px-0.5 tabular-nums sm:flex-1 sm:px-1">{tab.label} ({tab.items.length})</TabsTrigger>
              ))}
            </TabsList>
          </div>
          {tabs.map((tab) => (
            <TabsContent key={tab.value} value={tab.value} className="mt-0 rounded-none border-t focus-visible:ring-inset focus-visible:ring-offset-0">
              {tab.items.length === 0 ? (
                <EmptyState icon={<Calendar />} title={search ? `No patients match "${search}".` : 'No appointments here yet.'} />
              ) : (
                <ul className="divide-y">{tab.items.map(renderCard)}</ul>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </Card>
      <AppointmentDetailsModal appointmentId={detailsModalId} onClose={() => setDetailsModalId(null)} />
    </>
  );
};

export default AppointmentsPage;
