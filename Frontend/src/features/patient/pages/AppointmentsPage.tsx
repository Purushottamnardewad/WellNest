import { useState, useEffect } from "react";
import { PatientLayout } from "../layouts/PatientLayout";
import { Calendar, Clock, MapPin, Video, User, Plus } from "lucide-react";
import BookAppointmentForm from "../components/BookAppointmentForm";
import { API_BASE } from "@/utils/api";

interface Appointment {
  _id: string;
  bookedForName?: string;
  doctorName: string;
  specialty?: string;
  type: string;
  date: string;
  time: string;
  status: string;
  reason?: string;
}

export default function AppointmentsPage() {
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async () => {
    const token = localStorage.getItem("token");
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
  }, []);

  const upcoming = appointments.filter((a) => !["completed", "rejected"].includes(a.status));
  const past = appointments.filter((a) => ["completed", "rejected"].includes(a.status));

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase();

  const handleBookAppointment = () => {
    fetchAppointments();
  };

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsBookOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isBookOpen ? "hidden" : "auto";
    return () => { document.body.style.overflow = "auto"; };
  }, [isBookOpen]);

  return (
    <PatientLayout>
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
            onClick={() => setIsBookOpen(true)}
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
              {upcoming.map((appointment) => (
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
                          {appointment.type === "video"
                            ? <> <Video className="h-3 w-3" /> Video Call </>
                            : <> <User className="h-3 w-3" /> In-Person </>}
                        </span>
                      </div>

                      <div className="space-y-2 mb-3">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>{new Date(appointment.date).toLocaleDateString()}</span>
                          <span>•</span>
                          <Clock className="h-4 w-4" />
                          <span>{appointment.time}</span>
                          <span>•</span>
                          <MapPin className="h-4 w-4" />
                          <span>
                            {appointment.type === "video"
                              ? "Video Consultation"
                              : "In-Person Visit"}
                          </span>
                        </div>

                        {appointment.bookedForName && (
                          <p className="text-xs text-muted-foreground">
                            For: {appointment.bookedForName}
                          </p>
                        )}
                      </div>

                      <div className="flex gap-3 pt-3 border-t border-border">
                        <button className="px-4 py-2 text-primary bg-primary/10 rounded-lg text-sm font-medium hover:bg-primary/20 transition">
                          Reschedule
                        </button>

                        <button className="px-4 py-2 text-foreground border border-border rounded-lg text-sm font-medium hover:bg-muted transition">
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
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
                  className="bg-card text-card-foreground rounded-xl border border-border shadow-sm p-6 flex items-center justify-between"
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
                        {appointment.specialty} •{" "}
                        {new Date(appointment.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                    appointment.status === "completed"
                      ? "bg-success/10 text-success"
                      : "bg-destructive/10 text-destructive"
                  }`}>
                    {appointment.status === "completed"
                      ? "Completed"
                      : "Cancelled"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MODAL */}
      {isBookOpen && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          onClick={() => setIsBookOpen(false)}
        >
          <div
            className="bg-card text-card-foreground rounded-2xl shadow-xl w-full max-w-lg p-6 relative mx-4 border border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <BookAppointmentForm
              onClose={() => setIsBookOpen(false)}
              onSuccess={handleBookAppointment}
            />
          </div>
        </div>
      )}
    </PatientLayout>
  );
}