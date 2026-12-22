import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Calendar, CalendarPlus, CircleAlert, Clock, MapPin, Phone, Plus, Video } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/shared/Avatar";
import { Callout } from "@/components/shared/Callout";
import { useConfirm } from "@/components/shared/useConfirm";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageLoader } from "@/components/shared/PageLoader";
import { SearchInput } from "@/components/shared/SearchInput";
import { matches } from "@/utils/search";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { StarRating } from "@/components/shared/StarRating";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Toolbar } from "@/components/shared/Toolbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TEXT_LINK } from "@/components/ui/link";
import { cn } from "@/lib/utils";
import { cancelAppointment, getMyAppointments } from "@/utils/api";
import type { PatientAppointment } from "@/utils/api";
import { addToCalendar } from "@/utils/calendar";
import { appointmentDay, appointmentStart, byStart, clinicDay, countdown, formatDay } from "@/utils/clinicTime";
import { errorMessage } from "@/utils/errorMessage";
import { useLoad } from "@/utils/useLoad";
import BookAppointmentForm from "../components/BookAppointmentForm";
import { RescheduleForm } from "../components/RescheduleForm";
import { ReviewDialog } from "../components/ReviewDialog";

const CLOSED = ["completed", "rejected", "cancelled"];

const VISIT_TYPES: Record<string, { label: string; Icon: typeof Video }> = {
  video: { label: "Video call", Icon: Video },
  phone: { label: "Phone call", Icon: Phone },
  "in-person": { label: "At the clinic", Icon: MapPin },
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Waiting for confirmation",
  rejected: "Declined by doctor",
};

// Whole days: an appointment stays in the upcoming list until its day is over
const isPast = (a: PatientAppointment) => CLOSED.includes(a.status) || appointmentDay(a) < clinicDay();

// The server has the same rule
const canChange = (a: PatientAppointment) =>
  ["pending", "approved"].includes(a.status) && (appointmentStart(a)?.getTime() ?? 0) > Date.now();

const PastStatus = ({ status }: { status: string }) => {
  if (status === "pending") return <StatusBadge status="cancelled" label="Not confirmed in time" />;
  if (status === "approved") return <StatusBadge status="missed" />;
  return <StatusBadge status={status} label={STATUS_LABELS[status]} />;
};

export default function AppointmentsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { data: appointments, error, reload } = useLoad(getMyAppointments);
  // Set when arriving from "Book Appointment" on the family or doctors page
  const [start, setStart] = useState<{ bookFor?: string; doctorId?: string }>(location.state ?? {});
  const [isBookOpen, setIsBookOpen] = useState(Boolean(location.state?.bookFor || location.state?.doctorId));
  const [moving, setMoving] = useState<PatientAppointment | null>(null);
  const [reviewing, setReviewing] = useState<PatientAppointment | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Forget the request, so a refresh doesn't open the form again
  const forgetRequest = useCallback(() => {
    if (location.state) navigate(location.pathname, { replace: true });
  }, [location, navigate]);
  useEffect(forgetRequest, [forgetRequest]);

  const handleCancel = async (appointment: PatientAppointment) => {
    const sure = await confirm({
      title: "Cancel this appointment?",
      description: `${appointment.doctorName} on ${formatDay(appointmentDay(appointment))} at ${appointment.time}. Someone else will be able to book the time.`,
      confirmLabel: "Cancel Appointment",
    });
    if (!sure) return;

    setCancellingId(appointment._id);
    try {
      await cancelAppointment(appointment._id);
      toast.success("Appointment cancelled");
    } catch (err) {
      toast.error(errorMessage(err));
    }
    await reload();
    setCancellingId(null);
  };

  if (error && !appointments) return <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>;
  if (!appointments) return <PageLoader />;

  const found = appointments.filter((a) => matches(search, a.doctorName, a.specialty, a.bookedForName));
  const upcoming = found.filter((a) => !isPast(a)).sort(byStart);
  const past = found.filter(isPast).sort((a, b) => byStart(b, a));

  return (
    <div className="space-y-8">
      <Toolbar
        actions={
          <Button
            className="w-full sm:w-auto"
            onClick={() => {
              setStart({});
              setIsBookOpen(true);
            }}
          >
            <Plus aria-hidden /> Book Appointment
          </Button>
        }
      >
        <SearchInput label="Search by doctor or person" value={search} onChange={setSearch} />
      </Toolbar>

      <section>
        <SectionHeader title={<>Upcoming ({upcoming.length})</>} />
        <Card>
          {upcoming.length === 0 && (
            <EmptyState icon={<Calendar />} title={search ? "No upcoming appointments match." : "Nothing booked yet."} />
          )}
          <ul className="divide-y">
            {upcoming.map((appointment) => {
              const { label, Icon } = VISIT_TYPES[appointment.type] ?? VISIT_TYPES["in-person"];
              return (
                <li key={appointment._id} className="flex items-start gap-3 p-4 sm:p-5">
                  <Avatar name={appointment.doctorName} className="hidden sm:inline-flex" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold">{appointment.doctorName}</h3>
                        <p className="text-sm text-muted-foreground">{appointment.specialty}</p>
                      </div>
                      <StatusBadge status={appointment.status} label={STATUS_LABELS[appointment.status]} />
                    </div>

                    <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-muted-foreground">
                          <span className="flex items-center gap-1.5"><Calendar className="size-3.5" aria-hidden />{formatDay(appointmentDay(appointment))}</span>
                          <span className="flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden />{appointment.time}</span>
                          <span className="flex items-center gap-1.5"><Icon className="size-3.5" aria-hidden />{label}</span>
                        </div>
                        {appointment.bookedForName && (
                          <p className="text-sm text-muted-foreground">For: {appointment.bookedForName}</p>
                        )}
                        {appointment.status !== "ongoing" && countdown(appointment) && (
                          <p className="text-xs font-medium text-primary">{countdown(appointment)}</p>
                        )}
                      </div>

                      {canChange(appointment) && (
                        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                          {appointment.status === "approved" && (
                            <Button variant="outline" size="sm" onClick={() => addToCalendar(appointment, label)}>
                              <CalendarPlus aria-hidden /> Add to Calendar
                            </Button>
                          )}
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => setMoving(appointment)}>Reschedule</Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={cancellingId === appointment._id}
                              onClick={() => handleCancel(appointment)}
                            >
                              {cancellingId === appointment._id ? "Cancelling..." : "Cancel"}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      <section>
        <SectionHeader title="Past Appointments" />
        <Card>
          {past.length === 0 && (
            <EmptyState icon={<Clock />} title={search ? "No past appointments match." : "No past appointments."} />
          )}
          <ul className="divide-y">
            {past.map((appointment) => (
              <li key={appointment._id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={appointment.doctorName} className="hidden sm:inline-flex" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium">{appointment.doctorName}</h3>
                    <p className="text-sm tabular-nums text-muted-foreground">
                      {appointment.specialty && `${appointment.specialty}, `}
                      {formatDay(appointmentDay(appointment))} at {appointment.time}
                      {appointment.bookedForName && `, for ${appointment.bookedForName}`}
                    </p>
                    {appointment.cancelReason && (
                      <p className="mt-0.5 break-words text-sm text-muted-foreground">
                        Cancelled by the clinic: {appointment.cancelReason}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {appointment.status === "completed" &&
                    (appointment.myRating ? (
                      <StarRating rating={appointment.myRating} />
                    ) : (
                      <Button variant="link" size="sm" className={cn(TEXT_LINK, "h-auto px-0 sm:h-auto")} onClick={() => setReviewing(appointment)}>
                        Leave a review
                      </Button>
                    ))}
                  <PastStatus status={appointment.status} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {reviewing && <ReviewDialog appointment={reviewing} onClose={() => setReviewing(null)} onDone={reload} />}

      <Dialog open={moving !== null} onOpenChange={(open) => !open && setMoving(null)}>
        {moving && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reschedule Appointment</DialogTitle>
              <DialogDescription>
                {moving.doctorName}, currently {formatDay(appointmentDay(moving))} at {moving.time}
              </DialogDescription>
            </DialogHeader>
            <RescheduleForm appointment={moving} onClose={() => setMoving(null)} onDone={reload} />
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={isBookOpen} onOpenChange={setIsBookOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book New Appointment</DialogTitle>
            <DialogDescription>The doctor confirms it before it's final.</DialogDescription>
          </DialogHeader>
          <BookAppointmentForm
            onClose={() => setIsBookOpen(false)}
            onSuccess={reload}
            bookFor={start.bookFor}
            withDoctor={start.doctorId}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
