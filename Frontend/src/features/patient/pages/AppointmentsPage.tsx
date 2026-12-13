import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Calendar, Clock, MapPin, Phone, Plus, User, Video } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { PageLoader } from "@/components/shared/PageLoader";
import { matches, SearchInput } from "@/components/shared/SearchInput";
import { StarRating } from "@/components/shared/StarRating";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cancelAppointment, getMyAppointments } from "@/utils/api";
import type { PatientAppointment } from "@/utils/api";
import { appointmentDay, appointmentStart, byStart, clinicDay, countdown, formatDay } from "@/utils/clinicTime";
import { errorMessage } from "@/utils/errorMessage";
import { initialsOf } from "@/utils/people";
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

  if (error && !appointments) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!appointments) return <PageLoader />;

  const found = appointments.filter((a) => matches(search, a.doctorName, a.specialty, a.bookedForName));
  const upcoming = found.filter((a) => !isPast(a)).sort(byStart);
  const past = found.filter(isPast).sort((a, b) => byStart(b, a));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput label="Search by doctor or person" value={search} onChange={setSearch} />
        <Button
          className="w-full sm:w-auto"
          onClick={() => {
            setStart({});
            setIsBookOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" aria-hidden /> Book Appointment
        </Button>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-semibold">Upcoming ({upcoming.length})</h2>
        {upcoming.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {search ? "No upcoming appointments match." : "Nothing booked yet."}
          </p>
        )}
        <ul className="space-y-4">
          {upcoming.map((appointment) => {
            const { label, Icon } = VISIT_TYPES[appointment.type] ?? VISIT_TYPES["in-person"];
            return (
              <li key={appointment._id}>
                <Card className="flex items-start gap-4 p-4 sm:p-6">
                  <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground sm:flex">
                    {initialsOf(appointment.doctorName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-lg font-semibold">{appointment.doctorName}</h3>
                        <p className="text-sm text-muted-foreground">{appointment.specialty}</p>
                      </div>
                      <StatusBadge status={appointment.status} label={STATUS_LABELS[appointment.status]} />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5"><Calendar className="h-4 w-4" aria-hidden />{formatDay(appointmentDay(appointment))}</span>
                      <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden />{appointment.time}</span>
                      <span className="flex items-center gap-1.5"><Icon className="h-4 w-4" aria-hidden />{label}</span>
                    </div>
                    {appointment.bookedForName && (
                      <p className="mt-2 text-sm text-muted-foreground">For: {appointment.bookedForName}</p>
                    )}
                    {appointment.status !== "ongoing" && countdown(appointment) && (
                      <p className="mt-2 text-sm font-medium text-primary">{countdown(appointment)}</p>
                    )}

                    {canChange(appointment) && (
                      <div className="mt-4 flex gap-3 border-t border-border pt-4">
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
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">Past Appointments</h2>
        {past.length === 0 && (
          <p className="text-sm text-muted-foreground">{search ? "No past appointments match." : "No past appointments."}</p>
        )}
        <ul className="space-y-3">
          {past.map((appointment) => (
            <li key={appointment._id}>
              <Card className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="hidden rounded-full bg-muted p-3 sm:block">
                    <User className="h-5 w-5 text-muted-foreground" aria-hidden />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold">{appointment.doctorName}</h3>
                    <p className="text-sm text-muted-foreground">
                      {appointment.specialty && `${appointment.specialty}, `}
                      {formatDay(appointmentDay(appointment))} at {appointment.time}
                      {appointment.bookedForName && `, for ${appointment.bookedForName}`}
                    </p>
                    {appointment.cancelReason && (
                      <p className="mt-1 break-words text-sm text-muted-foreground">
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
                      <Button variant="link" size="sm" className="px-0" onClick={() => setReviewing(appointment)}>
                        Leave a review
                      </Button>
                    ))}
                  <PastStatus status={appointment.status} />
                </div>
              </Card>
            </li>
          ))}
        </ul>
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
