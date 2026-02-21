import { useState, useEffect } from "react";
import { PatientLayout } from "../layouts/PatientLayout";
import { Calendar, Clock, MapPin, Video, User, Plus } from "lucide-react";
import BookAppointmentForm from "../components/BookAppointmentForm";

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
      const res = await fetch("http://localhost:5002/api/appointments", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setAppointments(data.data);
      }
    } catch {
      // silently fail — user will see empty state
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
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Appointments</h1>
            <p className="text-gray-500 mt-1">Schedule and manage your medical appointments</p>
          </div>
          <button 
            onClick={() => setIsBookOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg text-sm font-medium hover:bg-teal-600 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Book Appointment
          </button>
        </div>

        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Upcoming ({upcoming.length})
          </h2>
          {loading ? (
            <p className="text-gray-500 text-sm">Loading appointments...</p>
          ) : upcoming.length === 0 ? (
            <p className="text-gray-500 text-sm">No appointments yet.</p>
          ) : (
            <div className="space-y-4">
              {upcoming.map((appointment) => (
                <div key={appointment._id} className="bg-white rounded-xl border shadow-sm p-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-teal-500 rounded-xl w-16 h-16 flex items-center justify-center flex-shrink-0">
                      <span className="text-white font-bold text-lg">{getInitials(appointment.doctorName)}</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900 mb-1">{appointment.doctorName}</h3>
                          <p className="text-sm text-gray-600">{appointment.specialty}</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                          {appointment.type === "video" ? <><Video className="h-3 w-3" /> Video Call</> : <><User className="h-3 w-3" /> In-Person</>}
                        </span>
                      </div>

                      <div className="space-y-2 mb-3">
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span>{new Date(appointment.date).toLocaleDateString()}</span>
                          <span className="text-gray-400">•</span>
                          <Clock className="h-4 w-4 text-gray-400" />
                          <span>{appointment.time}</span>
                          <span className="text-gray-400">•</span>
                          <MapPin className="h-4 w-4 text-gray-400" />
                          <span>{appointment.type === "video" ? "Video Consultation" : "In-Person Visit"}</span>
                        </div>
                        {appointment.bookedForName && (
                          <p className="text-xs text-gray-500">For: {appointment.bookedForName}</p>
                        )}
                      </div>

                      <div className="flex gap-3 pt-3 border-t">
                        <button className="px-4 py-2 text-teal-600 bg-teal-50 rounded-lg text-sm font-medium hover:bg-teal-100 transition-colors">Reschedule</button>
                        <button className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">Cancel</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Past Appointments */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Past Appointments</h2>
          {past.length === 0 ? (
            <p className="text-gray-500 text-sm">No past appointments.</p>
          ) : (
            <div className="space-y-3">
              {past.map((appointment) => (
                <div key={appointment._id} className="bg-white rounded-xl border shadow-sm p-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="bg-gray-100 rounded-full p-3"><User className="h-6 w-6 text-gray-600" /></div>
                    <div>
                      <h3 className="font-bold text-gray-900 mb-1">{appointment.doctorName}</h3>
                      <p className="text-sm text-gray-600">{appointment.specialty} • {new Date(appointment.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${appointment.status === "completed" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {appointment.status === "completed" ? "Completed" : "Cancelled"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {isBookOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setIsBookOpen(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 relative mx-4" onClick={(e) => e.stopPropagation()}>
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