import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { SELECT_CLASS } from "@/components/ui/nativeSelect";
import { useAuth } from "@/context/AuthContext";
import { bookAppointment, getDoctors, getFamily } from "@/utils/api";
import type { Doctor, FamilyMember } from "@/utils/api";
import { DoctorSummary } from "./DoctorSummary";
import { SlotPicker } from "./SlotPicker";

export interface BookAppointmentFormProps {
  onClose: () => void;
  onSuccess: (newAppointmentData: any) => void;
  /** Family member to choose first. Without it, the account holder. */
  bookFor?: string;
  /** Doctor to choose first. */
  withDoctor?: string;
}

const MYSELF = "";

export default function BookAppointmentForm({
  onClose,
  onSuccess,
  bookFor,
  withDoctor,
}: BookAppointmentFormProps) {

  const { user } = useAuth();
  const [appointmentType, setAppointmentType] = useState("in-person");
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [memberId, setMemberId] = useState(bookFor ?? MYSELF);
  const [loading, setLoading] = useState(false);
  const [doctorId, setDoctorId] = useState(withDoctor ?? "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const doctor = doctors.find((option) => option._id === doctorId);

  useEffect(() => {
    getDoctors()
      .then(setDoctors)
      .catch(() => toast.error("Could not load the list of doctors"));
    getFamily().then(setFamily).catch(() => setFamily([]));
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
        familyMemberId: memberId || null,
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
      <form className="space-y-4" onSubmit={handleSubmit}>

        <div>
          <label htmlFor="booking-person" className="block text-sm font-medium text-foreground mb-2">
            Who is the visit for?
          </label>
          <select
            id="booking-person"
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            className={SELECT_CLASS}
          >
            <option value={MYSELF}>{user?.name} (me)</option>
            {family.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} ({member.relation})
              </option>
            ))}
          </select>
          <Link to="/patient/family" className="inline-block mt-1 text-xs text-primary hover:underline">
            Add a family member
          </Link>
        </div>

        {/* DOCTOR */}
        <div>
        <label htmlFor="booking-doctor" className="block text-sm font-medium text-foreground mb-2">Doctor</label>
        <select
          required
          id="booking-doctor"
          name="doctor"
          value={doctorId}
          onChange={(e) => {
            setDoctorId(e.target.value);
            setTime("");
          }}
          className={SELECT_CLASS}
        >
          <option value="">Choose a doctor...</option>
          {doctors.map((doc) => (
            <option key={doc._id} value={doc._id}>
              {doc.name}
              {doc.specialty ? ` (${doc.specialty})` : ""}
            </option>
          ))}
        </select>
        </div>

        {doctor && (
          <div className="rounded-lg bg-muted p-4">
            <DoctorSummary doctor={doctor} />
          </div>
        )}

        {/* TYPE */}
        <div role="group" aria-label="Type of visit" className="grid grid-cols-3 gap-2 sm:gap-3">
          {["in-person", "video", "phone"].map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={appointmentType === type}
              onClick={() => setAppointmentType(type)}
              className={cn(
                "px-2 py-2.5 rounded-lg text-sm font-medium border capitalize transition sm:px-4",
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
          className={cn(SELECT_CLASS, "h-auto")}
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