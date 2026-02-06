import { useState } from "react";
import { PatientLayout } from "../layouts/PatientLayout";
import { Calendar, Clock, MapPin, User, Plus, Video, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Appointment {
  id: string;
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  location: string;
  type: "in-person" | "video" | "phone";
  status: "upcoming" | "completed" | "cancelled";
}

const initialAppointments: Appointment[] = [
  {
    id: "APT-001",
    doctor: "Dr. Priya Sharma",
    specialty: "Cardiologist",
    date: "Jan 2, 2025",
    time: "10:00 AM",
    location: "Building A",
    type: "in-person",
    status: "upcoming",
  },
];

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState(initialAppointments);

  return (
    <PatientLayout>
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Appointments</h1>

        <div className="space-y-4">
          {appointments.map((a) => (
            <div
              key={a.id}
              className="p-4 rounded-xl bg-card border shadow-card"
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-semibold">{a.doctor}</p>
                  <p className="text-sm text-muted-foreground">
                    {a.specialty}
                  </p>
                </div>
                <span className="text-sm text-primary">{a.status}</span>
              </div>

              <div className="flex gap-4 text-sm mt-3 text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" /> {a.date}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" /> {a.time}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> {a.location}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PatientLayout>
  );
}