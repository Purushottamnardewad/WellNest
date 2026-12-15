import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { TEXT_LINK } from "@/components/ui/link";
import { NativeSelect } from "@/components/ui/native-select";
import { SEGMENTED_ITEM, SEGMENTED_TRACK } from "@/components/ui/segmented";
import { Textarea } from "@/components/ui/textarea";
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
    <div>
      <form className="space-y-4" onSubmit={handleSubmit}>

        <div className="space-y-1.5">
          <Label htmlFor="booking-person">Who is the visit for?</Label>
          <NativeSelect
            id="booking-person"
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
          >
            <option value={MYSELF}>{user?.name} (me)</option>
            {family.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} ({member.relation})
              </option>
            ))}
          </NativeSelect>
          <Link to="/patient/family" className={cn(TEXT_LINK, 'inline-block text-xs')}>
            Add a family member
          </Link>
        </div>

        {/* DOCTOR */}
        <div className="space-y-1.5">
          <Label htmlFor="booking-doctor">Doctor</Label>
          <NativeSelect
            required
            id="booking-doctor"
            name="doctor"
            value={doctorId}
            onChange={(e) => {
              setDoctorId(e.target.value);
              setTime("");
            }}
          >
            <option value="">Choose a doctor...</option>
            {doctors.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.name}
                {doc.specialty ? ` (${doc.specialty})` : ""}
              </option>
            ))}
          </NativeSelect>
        </div>

        {doctor && (
          <div className="rounded-md border bg-muted/50 p-4">
            <DoctorSummary doctor={doctor} />
          </div>
        )}

        {/* TYPE */}
        <div role="group" aria-label="Type of visit" className={cn(SEGMENTED_TRACK, "grid grid-cols-3")}>
          {["in-person", "video", "phone"].map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={appointmentType === type}
              onClick={() => setAppointmentType(type)}
              className={cn(SEGMENTED_ITEM, "capitalize")}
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

        <Textarea
          name="reason"
          aria-label="Reason for visit"
          value={reason}
          maxLength={500}
          rows={2}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason for visit (optional)"
        />

        <Button type="submit" size="lg" className="w-full" disabled={loading || !time}>
          {loading ? "Booking..." : "Confirm Booking"}
        </Button>
      </form>
    </div>
  );
}