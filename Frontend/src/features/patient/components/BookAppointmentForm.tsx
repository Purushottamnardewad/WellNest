import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { StarRating } from "@/components/shared/StarRating";
import { useAuth } from "@/context/AuthContext";
import { bookAppointment, getDoctors, getFamily } from "@/utils/api";
import type { Doctor, FamilyMember } from "@/utils/api";
import { formatMoney } from "@/utils/money";
import { SlotPicker } from "./SlotPicker";

export interface BookAppointmentFormProps {
  onClose: () => void;
  onSuccess: (newAppointmentData: any) => void;
  /** Family member to choose first. Without it, the account holder. */
  bookFor?: string;
}

const MYSELF = "";

export default function BookAppointmentForm({
  onClose,
  onSuccess,
  bookFor,
}: BookAppointmentFormProps) {

  const { user } = useAuth();
  const [appointmentType, setAppointmentType] = useState("in-person");
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [memberId, setMemberId] = useState(bookFor ?? MYSELF);
  const [loading, setLoading] = useState(false);
  const [doctorId, setDoctorId] = useState("");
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

        <div>
          <label htmlFor="booking-person" className="block text-sm font-medium text-foreground mb-2">
            Who is the visit for?
          </label>
          <select
            id="booking-person"
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            className="w-full px-4 py-2.5 border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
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

        {doctor && (
          <div className="rounded-lg bg-muted p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <StarRating rating={doctor.rating.average} />
                <span className="text-muted-foreground">
                  {doctor.rating.total > 0
                    ? `${doctor.rating.average.toFixed(1)} (${doctor.rating.total})`
                    : "No reviews yet"}
                </span>
              </span>
              {doctor.consultationFee != null && (
                <span className="font-medium text-foreground">Fee: {formatMoney(doctor.consultationFee)}</span>
              )}
            </div>
            {(doctor.qualifications || doctor.experienceYears != null) && (
              <p className="mt-2 text-muted-foreground">
                {[
                  doctor.qualifications,
                  doctor.experienceYears != null && `${doctor.experienceYears} years of experience`,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            )}
            {doctor.bio && <p className="mt-2 text-foreground">{doctor.bio}</p>}
          </div>
        )}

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