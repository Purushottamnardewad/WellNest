import { useState, useEffect } from "react";
import { PatientLayout } from "../layouts/PatientLayout";
import { Calendar, Clock, MapPin, Video, User, Plus } from "lucide-react";
import BookAppointmentForm from "../components/BookAppointmentForm";

interface Appointment {
  id: number;
  doctor: string;
  initials: string;
  specialty: string;
  date: string;
  time: string;
  location: string;
  type: "in-person" | "video";
  note?: string;
}

export default function AppointmentsPage() {
  const [isBookOpen, setIsBookOpen] = useState(false);
  
  // Manage appointments in state so the UI updates when a new one is added
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([
    {
      id: 1,
      doctor: "Dr. Priya Sharma",
      initials: "DPS",
      specialty: "Cardiologist",
      date: "January 2, 2025",
      time: "10:00 AM",
      location: "Building A, Room 204",
      type: "in-person",
      note: "Follow-up for blood pressure monitoring",
    },
    {
      id: 2,
      doctor: "Dr. Arun Patel",
      initials: "DAP",
      specialty: "General Physician",
      date: "January 5, 2025",
      time: "2:30 PM",
      location: "Building B, Room 105",
      type: "in-person",
    },
  ]);

  const pastAppointments = [
    {
      id: 1,
      doctor: "Dr. Priya Sharma",
      specialty: "Cardiologist",
      date: "December 20, 2024",
      status: "completed" as const,
    },
  ];

  // Logic to process form data and update the list
  const handleBookAppointment = (data: any) => {
    const newEntry: Appointment = {
      id: Date.now(),
      doctor: data.doctorName,
      // Create initials like "DPS" from "Dr. Priya Sharma"
      initials: data.doctorName
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase(),
      specialty: data.specialty,
      date: data.date,
      time: data.time,
      location: data.type === "video" ? "Video Consultation" : "Building A, Room 101",
      type: data.type === "video" ? "video" : "in-person",
      note: data.reason,
    };

    setUpcomingAppointments((prev) => [newEntry, ...prev]);
    setIsBookOpen(false); // Close modal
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
            Upcoming ({upcomingAppointments.length})
          </h2>
          <div className="space-y-4">
            {upcomingAppointments.map((appointment) => (
              <div key={appointment.id} className="bg-white rounded-xl border shadow-sm p-6">
                <div className="flex items-start gap-4">
                  <div className="bg-teal-500 rounded-xl w-16 h-16 flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-lg">{appointment.initials}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{appointment.doctor}</h3>
                        <p className="text-sm text-gray-600">{appointment.specialty}</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        {appointment.type === "video" ? <><Video className="h-3 w-3" /> Video Call</> : <><User className="h-3 w-3" /> In-Person</>}
                      </span>
                    </div>

                    <div className="space-y-2 mb-3">
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <span>{appointment.date}</span>
                        <span className="text-gray-400">•</span>
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span>{appointment.time}</span>
                        <span className="text-gray-400">•</span>
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span>{appointment.location}</span>
                      </div>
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
        </div>

        {/* Past Appointments */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Past Appointments</h2>
          <div className="space-y-3">
            {pastAppointments.map((appointment) => (
              <div key={appointment.id} className="bg-white rounded-xl border shadow-sm p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="bg-gray-100 rounded-full p-3"><User className="h-6 w-6 text-gray-600" /></div>
                  <div>
                    <h3 className="font-bold text-gray-900 mb-1">{appointment.doctor}</h3>
                    <p className="text-sm text-gray-600">{appointment.specialty} • {appointment.date}</p>
                  </div>
                </div>
                <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${appointment.status === "completed" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                  {appointment.status === "completed" ? "Completed" : "Cancelled"}
                </span>
              </div>
            ))}
          </div>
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