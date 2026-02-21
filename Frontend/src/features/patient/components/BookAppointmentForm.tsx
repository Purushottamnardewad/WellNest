import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BookAppointmentFormProps {
  onClose: () => void;
  onSuccess: (newAppointmentData: any) => void;
}

export default function BookAppointmentForm({
  onClose,
  onSuccess,
}: BookAppointmentFormProps) {
  const [appointmentType, setAppointmentType] = useState("in-person");
  const [forOther, setForOther] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    const doctorRaw = formData.get("doctor")?.toString() || "";
    const [doctorName, specialty] = doctorRaw.split(" - ");
    const date = formData.get("date")?.toString() || "";
    const time = formData.get("time")?.toString() || "";
    const otherPatientName = formData.get("otherPatientName")?.toString() || "";
    const relation = formData.get("relation")?.toString() || "";

    const token = localStorage.getItem("token");

    setLoading(true);
    try {
      const response = await fetch("http://localhost:5002/api/appointments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorName: doctorName || "Unknown Doctor",
          specialty: specialty || "Specialist",
          type: appointmentType,
          date,
          time,
          relation: forOther ? relation : "Self",
          bookedForName: forOther ? otherPatientName : null,
          reason: "General Consultation",
        }),
      });

      const data = await response.json();

      if (!data.success) {
        alert(data.message || "Booking failed");
        return;
      }

      onSuccess(data.data);
      onClose();
    } catch {
      alert("Could not connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* HEADER */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Book New Appointment
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Select a patient, doctor, date, and time
          </p>
        </div>
        <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
          <X className="h-5 w-5" />
        </button>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>

        {/* ===== PATIENT SELECT ===== */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Patient
          </label>

          {/* Logged-in user display */}
          <div className="flex items-center justify-between border border-gray-300 rounded-lg px-4 py-2.5">
            <span className="text-sm text-gray-800">
              {forOther ? "Booking for Someone Else" : "My Account"}
            </span>

            <button
              type="button"
              onClick={() => setForOther(!forOther)}
              className="text-xs text-teal-600 font-medium hover:underline"
            >
              {forOther ? "Use My Account" : "For Others"}
            </button>
          </div>
        </div>

        {/* ===== CONDITIONAL FIELDS (ONLY IF FOR OTHERS) ===== */}
        {forOther && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Patient Name
              </label>
              <input
                required
                name="otherPatientName"
                type="text"
                placeholder="Enter patient name..."
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Relation
              </label>
              <select
                required
                name="relation"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg"
              >
                <option value="">Select relation...</option>
                <option>Spouse</option>
                <option>Parent</option>
                <option>Child</option>
                <option>Friend</option>
                <option>Other</option>
              </select>
            </div>
          </>
        )}

        {/* ===== SELECT DOCTOR ===== */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Doctor
          </label>
          <select
            required
            name="doctor"
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Choose a doctor...</option>
            <option value="Dr. Priya Sharma - Cardiologist">
              Dr. Priya Sharma - Cardiologist
            </option>
            <option value="Dr. Arun Patel - General Physician">
              Dr. Arun Patel - General Physician
            </option>
            <option value="Dr. Meera Iyer - Dermatologist">
              Dr. Meera Iyer - Dermatologist
            </option>
          </select>
        </div>

        {/* ===== APPOINTMENT TYPE ===== */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Appointment Type
          </label>
          <div className="grid grid-cols-3 gap-3">
            {["in-person", "video", "phone"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setAppointmentType(type)}
                className={cn(
                  "px-4 py-2.5 rounded-lg text-sm font-medium border capitalize transition",
                  appointmentType === type
                    ? "bg-teal-50 border-teal-500 text-teal-700"
                    : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                )}
              >
                {type.replace("-", " ")}
              </button>
            ))}
          </div>
        </div>

        {/* DATE */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Date
          </label>
          <input
            required
            name="date"
            type="date"
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg"
          />
        </div>

        {/* TIME */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Time
          </label>
          <select
            required
            name="time"
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg"
          >
            <option value="">Choose a time...</option>
            <option>09:00 AM</option>
            <option>11:00 AM</option>
            <option>02:00 PM</option>
          </select>
        </div>

        {/* SUBMIT */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-teal-500 text-white py-3 rounded-lg font-medium hover:bg-teal-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? "Booking..." : "Confirm Booking"}
        </button>
      </form>
    </>
  );
}