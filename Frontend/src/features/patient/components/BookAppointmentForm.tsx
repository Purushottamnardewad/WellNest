import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocation } from "react-router-dom";
import { API_BASE } from "@/utils/api";

export interface BookAppointmentFormProps {
  onClose: () => void;
  onSuccess: (newAppointmentData: any) => void;
}

type DoctorOption = {
  _id: string;
  name: string;
};

export default function BookAppointmentForm({
  onClose,
  onSuccess,
}: BookAppointmentFormProps) {

  const location = useLocation();
  const prefillPatient = location.state?.prefillPatient || "";
  const prefillRelation = location.state?.relation || "";

  const [appointmentType, setAppointmentType] = useState("in-person");
  const [forOther, setForOther] = useState(!!prefillPatient);
  const [otherPatientName, setOtherPatientName] = useState(prefillPatient);
  const [relationValue, setRelationValue] = useState(prefillRelation);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);

  useEffect(() => {
    fetch(`${API_BASE}/doctor/all`)
      .then((res) => res.json())
      .then((data) => {
        console.log("DOCTORS API:", data);
        if (data.success) {
          setDoctors(data.data);
        }
      })
      .catch(() => {
        // silently fail
      });
  }, []);

  const today = new Date().toISOString().split("T")[0];

  const ALL_TIME_SLOTS = [
    "09:00 AM","09:30 AM","10:00 AM","10:30 AM","11:00 AM","11:30 AM",
    "12:00 PM","01:00 PM","02:00 PM","02:30 PM","03:00 PM","03:30 PM",
    "04:00 PM","04:30 PM","05:00 PM","05:30 PM","06:00 PM",
  ];

  const getAvailableSlots = () => {
    if (selectedDate !== today) return ALL_TIME_SLOTS;
    const now = new Date();

    return ALL_TIME_SLOTS.filter((slot) => {
      const [time, meridiem] = slot.split(" ");
      let [hours, minutes] = time.split(":").map(Number);
      if (meridiem === "PM" && hours !== 12) hours += 12;
      if (meridiem === "AM" && hours === 12) hours = 0;

      const slotDate = new Date();
      slotDate.setHours(hours, minutes, 0, 0);

      return slotDate > now;
    });
  };

  const availableSlots = getAvailableSlots();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    console.log("FORM SUBMIT TRIGGERED");
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    console.log("START SUBMIT");

    const doctorId = formData.get("doctor")?.toString();
    const doctor = doctors.find((d) => d._id === doctorId);
    const doctorName = doctor?.name || "Unknown Doctor";
    const date = formData.get("date")?.toString() || "";
    const time = formData.get("time")?.toString() || "";

    if (date < today) {
      console.log("DATE VALIDATION BLOCKED (temporarily non-blocking):", {
        date,
        today,
      });
      alert("Past dates are not allowed.");
    }

    if (!doctorId) {
      console.log("MISSING doctorId");
      alert("Please choose a doctor.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      console.log("MISSING token");
      alert("Please log in again.");
      return;
    }

    setLoading(true);

    try {
      console.log("BOOKING DATA:", {
        doctorId,
        doctorName,
        date,
        time,
      });
      console.log("BEFORE FETCH");

      const response = await fetch(`${API_BASE}/appointments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId: doctorId,
          doctorName: doctorName,
          specialty: "",
          type: appointmentType,
          date,
          time,
          relation: forOther ? relationValue : "Self",
          bookedForName: forOther ? otherPatientName : null,
          reason: "General Consultation",
        }),
      });

      console.log("AFTER FETCH");

      const text = await response.text();
      console.log("RAW RESPONSE:", text);

      let data;
      try {
        data = JSON.parse(text);
      } catch {
        alert("Invalid server response.");
        return;
      }

      if (!data.success) {
        alert(data.message || "Booking failed");
        return;
      }

      onSuccess(data.data);
      onClose();
    } catch {
      alert("Could not connect to server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card text-card-foreground">
      {/* HEADER */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            Book New Appointment
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Select a patient, doctor, date, and time
          </p>
        </div>

        <button
          onClick={onClose}
          className="p-1 text-muted-foreground hover:text-foreground transition"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>

        {/* PATIENT */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Patient
          </label>

          <div className="flex items-center justify-between border border-border bg-background rounded-lg px-4 py-2.5">
            <span className="text-sm text-foreground">
              {forOther ? otherPatientName || "Booking for Someone Else" : "My Account"}
            </span>

            <button
              type="button"
              onClick={() => setForOther(!forOther)}
              className="text-xs text-primary font-medium hover:underline"
            >
              {forOther ? "Use My Account" : "For Others"}
            </button>
          </div>
        </div>

        {/* OTHER PATIENT */}
        {forOther && (
          <>
            <input
              required
              name="otherPatientName"
              value={otherPatientName}
              onChange={(e) => setOtherPatientName(e.target.value)}
              placeholder="Patient Name"
              className="w-full px-4 py-2.5 border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
            />

            <select
              required
              name="relation"
              value={relationValue}
              onChange={(e) => setRelationValue(e.target.value)}
              className="w-full px-4 py-2.5 border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Relation...</option>
              <option>Spouse</option>
              <option>Parent</option>
              <option>Child</option>
              <option>Friend</option>
              <option>Other</option>
            </select>
          </>
        )}

        {/* DOCTOR */}
        <select
          required
          name="doctor"
          className="w-full px-4 py-2.5 border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Choose a doctor...</option>
          {doctors.map((doc) => (
            <option key={doc._id} value={doc._id}>
              {doc.name}
            </option>
          ))}
        </select>

        {/* TYPE */}
        <div className="grid grid-cols-3 gap-3">
          {["in-person", "video", "phone"].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setAppointmentType(type)}
              className={cn(
                "px-4 py-2.5 rounded-lg text-sm font-medium border capitalize transition",
                appointmentType === type
                  ? "bg-primary/10 border-primary text-primary"
                  : "bg-background border-border text-foreground hover:bg-muted"
              )}
            >
              {type.replace("-", " ")}
            </button>
          ))}
        </div>

        {/* DATE */}
        <input
          required
          name="date"
          type="date"
          min={today}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="w-full px-4 py-2.5 border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
        />

        {/* TIME */}
        <select
          required
          name="time"
          className="w-full px-4 py-2.5 border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Choose a time...</option>
          {availableSlots.map((slot) => (
            <option key={slot}>{slot}</option>
          ))}
        </select>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary text-primary-foreground py-3 rounded-lg font-medium hover:opacity-90 transition disabled:opacity-60"
        >
          {loading ? "Booking..." : "Confirm Booking"}
        </button>
      </form>
    </div>
  );
}