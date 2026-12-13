import { useState, useEffect } from "react";
import { Calendar, Clock, MapPin, Phone, Video, User, Plus } from "lucide-react";
import { toast } from "sonner";
import { useLocation, useNavigate } from "react-router-dom";
import { ReviewDialog } from "../components/ReviewDialog";
import { StarRating } from "@/components/shared/StarRating";
import BookAppointmentForm from "../components/BookAppointmentForm";
import { RescheduleForm } from "../components/RescheduleForm";
import { API_BASE, cancelAppointment } from "@/utils/api";
import { appointmentDay, appointmentStart, byStart, clinicDay, countdown, formatDay } from "@/utils/clinicTime";
import { cn } from "@/lib/utils";

interface Appointment {
  _id: string;
  doctorId: string;
  bookedForName?: string;
  doctorName: string;
  specialty?: string;
  type: string;
  date: string;
  time: string;
  status: string;
  reason?: string;
  cancelReason?: string;
  myRating?: number | null;
}

const CLOSED = ["completed", "rejected", "cancelled"];

const VISIT_TYPES: Record<string, { label: string; Icon: typeof Video }> = {
  video: { label: "Video Call", Icon: Video },
  phone: { label: "Phone Call", Icon: Phone },
  "in-person": { label: "In-Person", Icon: User },
};

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  approved: "bg-green-100 text-green-700",
  ongoing: "bg-blue-100 text-blue-700",
  completed: "bg-gray-100 text-gray-700",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Waiting for confirmation",
  approved: "Confirmed",
  ongoing: "In progress",
  completed: "Completed",
  rejected: "Declined by doctor",
  cancelled: "Cancelled",
};

const StatusBadge = ({ status, label }: { status: string; label?: string }) => (
  <span
    className={cn(
      "inline-block px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap",
      STATUS_STYLES[status] ?? "bg-destructive/10 text-destructive"
    )}
  >
    {label ?? STATUS_LABELS[status] ?? status}
  </span>
);

export default function AppointmentsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  // Set when arriving from "Book Appointment" on the family page
  const [bookFor, setBookFor] = useState<string | undefined>(location.state?.bookFor);
  const [isBookOpen, setIsBookOpen] = useState(Boolean(location.state?.bookFor));
  const [reviewing, setReviewing] = useState<Appointment | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [moving, setMoving] = useState<Appointment | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const fetchAppointments = async () => {
    const token = localStorage.getItem("wellnest.token");
    try {
      const res = await fetch(`${API_BASE}/appointments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setAppointments(data.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
    // Forget the request, so a refresh doesn't open the form again
    if (location.state?.bookFor) navigate(location.pathname, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Whole days: an appointment stays here until its day is over
  const isPast = (a: Appointment) => CLOSED.includes(a.status) || appointmentDay(a) < clinicDay();
  const upcoming = appointments.filter((a) => !isPast(a)).sort(byStart);
  const past = appointments.filter(isPast).sort((a, b) => byStart(b, a));

  // The server has the same rule
  const canChange = (a: Appointment) =>
    ["pending", "approved"].includes(a.status) && (appointmentStart(a)?.getTime() ?? 0) > Date.now();

  const handleCancel = async (appointment: Appointment) => {
    const when = `${formatDay(appointmentDay(appointment))} at ${appointment.time}`;
    if (!confirm(`Cancel your appointment with ${appointment.doctorName} on ${when}?`)) return;

    setCancellingId(appointment._id);
    try {
      await cancelAppointment(appointment._id);
      toast.success("Appointment cancelled");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel");
    } finally {
      await fetchAppointments();
      setCancellingId(null);
    }
  };

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase();

  const handleBookAppointment = () => {
    fetchAppointments();
  };

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsBookOpen(false);
        setMoving(null);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isBookOpen || moving ? "hidden" : "auto";
    return () => { document.body.style.overflow = "auto"; };
  }, [isBookOpen, moving]);

  return (
    <>
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Appointments
            </h1>
            <p className="text-muted-foreground mt-1">
              Schedule and manage your medical appointments
            </p>
          </div>

          <button 
            onClick={() => {
              setBookFor(undefined);
              setIsBookOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition"
          >
            <Plus className="h-4 w-4" />
            Book Appointment
          </button>
        </div>

        {/* UPCOMING */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-foreground mb-4">
            Upcoming ({upcoming.length})
          </h2>

          {loading ? (
            <p className="text-muted-foreground text-sm">
              Loading appointments...
            </p>
          ) : upcoming.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No appointments yet.
            </p>
          ) : (
            <div className="space-y-4">
              {upcoming.map((appointment) => {
                const { label, Icon } = VISIT_TYPES[appointment.type] ?? VISIT_TYPES["in-person"];
                return (
                <div
                  key={appointment._id}
                  className="bg-card text-card-foreground rounded-xl border border-border shadow-sm p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="bg-primary rounded-xl w-16 h-16 flex items-center justify-center flex-shrink-0">
                      <span className="text-primary-foreground font-bold text-lg">
                        {getInitials(appointment.doctorName)}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <h3 className="text-lg font-bold text-foreground mb-1">
                            {appointment.doctorName}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {appointment.specialty}
                          </p>
                        </div>

                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-accent text-accent-foreground">
                          <Icon className="h-3 w-3" /> {label}
                        </span>
                      </div>

                      <div className="space-y-2 mb-3">
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>{formatDay(appointmentDay(appointment))}</span>
                          <span>•</span>
                          <Clock className="h-4 w-4" />
                          <span>{appointment.time}</span>
                          <span>•</span>
                          {appointment.type === "in-person" && (
                            <>
                              <MapPin className="h-4 w-4" />
                              <span>At the clinic</span>
                              <span>•</span>
                            </>
                          )}
                          <StatusBadge status={appointment.status} />
                        </div>

                        {countdown(appointment) && (
                          <p className="text-sm font-medium text-primary">{countdown(appointment)}</p>
                        )}

                        {appointment.bookedForName && (
                          <p className="text-xs text-muted-foreground">
                            For: {appointment.bookedForName}
                          </p>
                        )}
                      </div>

                      {canChange(appointment) && (
                      <div className="flex gap-3 pt-3 border-t border-border">
                        <button type="button" onClick={() => setMoving(appointment)} className="px-4 py-2 text-primary bg-primary/10 rounded-lg text-sm font-medium hover:bg-primary/20 transition">
                          Reschedule
                        </button>

                        <button
                          type="button"
                          disabled={cancellingId === appointment._id}
                          onClick={() => handleCancel(appointment)}
                          className="px-4 py-2 text-foreground border border-border rounded-lg text-sm font-medium hover:bg-muted transition disabled:opacity-60"
                        >
                          {cancellingId === appointment._id ? "Cancelling..." : "Cancel"}
                        </button>
                      </div>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* PAST */}
        <div>
          <h2 className="text-xl font-bold text-foreground mb-4">
            Past Appointments
          </h2>

          {past.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No past appointments.
            </p>
          ) : (
            <div className="space-y-3">
              {past.map((appointment) => (
                <div
                  key={appointment._id}
                  className="bg-card text-card-foreground rounded-xl border border-border shadow-sm p-6 flex flex-wrap gap-4 items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-muted rounded-full p-3">
                      <User className="h-6 w-6 text-muted-foreground" />
                    </div>

                    <div>
                      <h3 className="font-bold text-foreground mb-1">
                        {appointment.doctorName}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {appointment.specialty && `${appointment.specialty} • `}
                        {formatDay(appointmentDay(appointment))} at {appointment.time}
                        {appointment.bookedForName && ` • For ${appointment.bookedForName}`}
                      </p>
                      {appointment.cancelReason && (
                        <p className="text-sm text-muted-foreground mt-1 break-words">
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
                      <button
                        type="button"
                        onClick={() => setReviewing(appointment)}
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        Leave a review
                      </button>
                    ))}
                  <StatusBadge
                    status={CLOSED.includes(appointment.status) ? appointment.status : "expired"}
                    label={
                      appointment.status === "pending"
                        ? "Not confirmed in time"
                        : appointment.status === "approved"
                          ? "Missed"
                          : undefined
                    }
                  />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {reviewing && (
        <ReviewDialog
          appointment={reviewing}
          onClose={() => setReviewing(null)}
          onDone={fetchAppointments}
        />
      )}

      {moving && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          onClick={() => setMoving(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Reschedule appointment"
            className="bg-card text-card-foreground rounded-2xl shadow-xl w-full max-w-lg p-6 relative mx-4 border border-border max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <RescheduleForm appointment={moving} onClose={() => setMoving(null)} onDone={fetchAppointments} />
          </div>
        </div>
      )}

      {/* MODAL */}
      {isBookOpen && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          onClick={() => setIsBookOpen(false)}
        >
          <div
            className="bg-card text-card-foreground rounded-2xl shadow-xl w-full max-w-lg p-6 relative mx-4 border border-border max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <BookAppointmentForm
              onClose={() => setIsBookOpen(false)}
              onSuccess={handleBookAppointment}
              bookFor={bookFor}
            />
          </div>
        </div>
      )}
    </>
  );
}