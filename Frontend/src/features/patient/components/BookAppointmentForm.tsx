import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { API_BASE, bookAppointment } from "@/utils/api";
import { SlotPicker } from "./SlotPicker";

export interface BookAppointmentFormProps {
  onClose: () => void;
  onSuccess: (newAppointmentData: any) => void;
}

type DoctorOption = {
  _id: string;
  name: string;
  specialty?: string;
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
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);

  useEffect(() => {
    fetch(`${API_BASE}/doctor/all`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setDoctors(data.data);
        }
      })
      .catch(() => {
        // silently fail
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!time) return;

    setLoading(true);
    try {
      const appointment = await bookAppointment({
        doctorId,
        type: appointmentType,
        date,
        time,
        relation: forOther ? relationValue : "Self",
        bookedForName: forOther ? otherPatientName : null,
        reason: reason.trim() || "General Consultation",
      });
      toast.success("Appointment requested. The doctor will confirm it.");
      onSuccess(appointment);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Booking failed");
      // Someone else may have taken the slot, so show what is left
      setTime("");
      setRefreshKey((key) => key + 1);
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
          aria-label="Doctor"
          value={doctorId}
          onChange={(e) => {
            setDoctorId(e.target.value);
            setTime("");
          }}
          className="w-full px-4 py-2.5 border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Choose a doctor...</option>
          {doctors.map((doc) => (
            <option key={doc._id} value={doc._id}>
              {doc.name}
              {doc.specialty ? ` (${doc.specialty})` : ""}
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

        <SlotPicker
          doctorId={doctorId}
          date={date}
          time={time}
          onDateChange={setDate}
          onTimeChange={setTime}
          refreshKey={refreshKey}
        />

        <textarea
          name="reason"
          aria-label="Reason for visit"
          value={reason}
          maxLength={500}
          rows={2}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason for visit (optional)"
          className="w-full px-4 py-2.5 border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
        />

        <button
          type="submit"
          disabled={loading || !time}
          className="w-full bg-primary text-primary-foreground py-3 rounded-lg font-medium hover:opacity-90 transition disabled:opacity-60"
        >
          {loading ? "Booking..." : "Confirm Booking"}
        </button>
      </form>
    </div>
  );
}