import { useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/shared/EmptyState";
import { SectionHeader, SectionLink } from "@/components/shared/SectionHeader";
import { StatsCard, StatsGrid } from "@/components/shared/StatsCard";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AppointmentCard } from "../components/AppointmentCard";
import { QueueStatus } from "../components/QueueStatus";
import { ReminderItem } from "../components/ReminderItem";
import { FamilyMemberCard } from "../components/FamilyMemberCard";
import { Calendar, Pill, ReceiptIndianRupee, Clock, Bell, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { API_BASE, getFamily, getMyQueues, getPatientBills, getPrescriptions } from "@/utils/api";
import type { FamilyMember, QueuePlace } from "@/utils/api";
import { appointmentDay, appointmentStart, byStart, clinicDay, countdown, formatDay, formatTime } from "@/utils/clinicTime";
import { formatMoney } from "@/utils/money";
import { isActive } from "@/utils/prescriptions";
import { getPatientReminders } from "@/utils/reminderApi";
import type { MedicationReminder } from "@/utils/reminderApi";

interface DashboardAppointment {
  _id: string;
  doctor?: {
    name?: string;
  };
  doctorName?: string;
  bookedForName?: string;
  specialty?: string;
  date?: string;
  appointmentDate?: string;
  time?: string;
  location?: string;
  type?: string;
  status?: string;
}

interface UpcomingAppointmentCardData {
  id: string;
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  location: string;
  status: "pending" | "approved" | "upcoming";
  countdown: string;
}

const VISIT_LOCATIONS: Record<string, string> = { video: "Video call", phone: "Phone call" };

const greeting = (hour: number) =>
  hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

export default function DashboardPage() {
  const { user } = useAuth();
  const [unpaidTotal, setUnpaidTotal] = useState<number>();
  const [activeCount, setActiveCount] = useState<number>();
  const [reminders, setReminders] = useState<MedicationReminder[]>([]);
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [now, setNow] = useState(new Date());
  const [appointments, setAppointments] = useState<DashboardAppointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [queue, setQueue] = useState<QueuePlace>();
  const prevAppointmentsRef = useRef<DashboardAppointment[]>([]);

  useEffect(() => {
    // Each part loads on its own, so one failure doesn't blank the others
    getPatientBills()
      .then((bills) => setUnpaidTotal(
        bills.filter((bill) => bill.status !== "paid").reduce((sum, bill) => sum + bill.amount, 0)
      ))
      .catch(console.error);
    getPrescriptions()
      .then((list) => setActiveCount(list.filter(isActive).length))
      .catch(console.error);
    getPatientReminders().then((list) =>
      setReminders(list.filter((reminder) => clinicDay(new Date(reminder.scheduledFor)) === clinicDay()))
    );
    getFamily().then(setFamily).catch(console.error);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60 * 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const fetchAppointments = async () => {
      const token = localStorage.getItem("wellnest.token");

      if (!token) {
        setAppointments([]);
        setAppointmentsLoading(false);
        return;
      }

      try {
        setAppointmentsLoading(true);

        const headers = { Authorization: `Bearer ${token}` };
        const response = await fetch(`${API_BASE}/patient/appointments`, {
          headers,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch patient appointments");
        }

        const payload = await response.json();
        const apiAppointments: DashboardAppointment[] = payload?.data ?? [];
        setAppointments(apiAppointments);
      } catch (error) {
        console.error("Failed to fetch patient appointments", error);
        setAppointments([]);
      } finally {
        setAppointmentsLoading(false);
      }
    };

    fetchAppointments();
    const intervalId = window.setInterval(fetchAppointments, 15000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    const fetchQueue = async () => {
      try {
        const [first] = await getMyQueues();
        setQueue(first);
      } catch (error) {
        console.error("Failed to fetch queue", error);
      }
    };

    fetchQueue();
    const interval = window.setInterval(fetchQueue, 5000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!prevAppointmentsRef.current.length) {
      prevAppointmentsRef.current = appointments;
      return;
    }

    const previousAppointments = prevAppointmentsRef.current;

    appointments.forEach((currentAppointment) => {
      const oldAppointment = previousAppointments.find(
        (appointment) => appointment._id === currentAppointment._id
      );

      if (
        oldAppointment &&
        oldAppointment.status?.toLowerCase() === "pending" &&
        currentAppointment.status?.toLowerCase() === "approved"
      ) {
        toast.success("Your appointment has been approved");
      }
    });

    prevAppointmentsRef.current = appointments;
  }, [appointments]);

  const upcomingAppointments: UpcomingAppointmentCardData[] = appointments
    .filter(
      (appointment) =>
        ["approved", "pending"].includes(appointment.status ?? "") &&
        (appointmentStart(appointment)?.getTime() ?? 0) >= now.getTime()
    )
    .sort(byStart)
    .map((appointment) => ({
      id: appointment._id,
      doctor: appointment.doctor?.name ?? appointment.doctorName ?? "Doctor",
      specialty: [
        appointment.specialty || "General Consultation",
        appointment.bookedForName && `for ${appointment.bookedForName}`,
      ]
        .filter(Boolean)
        .join(", "),
      date: formatDay(appointmentDay(appointment)),
      time: appointment.time ?? "Time TBD",
      location: VISIT_LOCATIONS[appointment.type ?? ""] ?? "Clinic",
      status: appointment.status === "approved" ? "approved" : "pending",
      countdown: countdown(appointment, now),
    }));

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xl font-semibold">{greeting(now.getHours())}, {user?.name}.</p>
        <p className="mt-0.5 text-sm text-muted-foreground">Here's your health overview for today.</p>
      </div>

      <StatsGrid className="grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Unpaid Bills"
          value={unpaidTotal === undefined ? "-" : formatMoney(unpaidTotal)}
          icon={<ReceiptIndianRupee />}
          variant="warning"
        />
        <StatsCard
          title="Active Prescriptions"
          value={activeCount ?? "-"}
          icon={<Pill />}
          variant="success"
        />
        <StatsCard
          title="Upcoming Appointments"
          value={upcomingAppointments.length}
          icon={<Calendar />}
          variant="primary"
        />
        <StatsCard
          title="Queue Position"
          value={queue ? (queue.isLive ? "Now" : `#${queue.position}`) : "-"}
          icon={<Clock />}
          variant="primary"
        />
      </StatsGrid>

      {/* Appointments and Queue Status */}
      <div className="grid grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-3">
        <section className="min-w-0 lg:col-span-2">
          <SectionHeader
            title="Upcoming Appointments"
            action={<SectionLink to="/patient/appointments">View all</SectionLink>}
          />

          <Card className="overflow-hidden">
            {appointmentsLoading ? (
              <p className="p-4 text-sm text-muted-foreground sm:p-5">Loading upcoming appointments...</p>
            ) : upcomingAppointments.length === 0 ? (
              <EmptyState icon={<Calendar />} title="No upcoming appointments." />
            ) : (
              <ul className="divide-y">
                {upcomingAppointments.map((appointment, index) => (
                  <li
                    key={appointment.id}
                    className={cn(
                      "relative p-4 sm:p-5",
                      index === 0 && "before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primary"
                    )}
                  >
                    <AppointmentCard
                      doctor={appointment.doctor}
                      specialty={appointment.specialty}
                      date={appointment.date}
                      time={appointment.time}
                      location={appointment.location}
                      status={appointment.status}
                      countdownText={appointment.countdown}
                      chip={index === 0 ? <Badge variant="soft" tone="success">Next Appointment</Badge> : null}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section className="min-w-0">
          <SectionHeader title="Queue Status" />
          <QueueStatus queue={queue} />
        </section>
      </div>

      {/* Reminders and Family Members */}
      <div className="grid grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-2">
        <section className="min-w-0">
          <SectionHeader
            title="Today's Reminders"
            action={<SectionLink to="/patient/reminders">View all</SectionLink>}
          />

          <Card className="overflow-hidden">
            {reminders.length === 0 && (
              <EmptyState icon={<Bell />} title="No medicine reminders for today." />
            )}
            <ul className="divide-y">
              {reminders.map((reminder) => (
                <li key={reminder._id}>
                  <ReminderItem
                    title={`${reminder.medicineName} ${reminder.dosage}`}
                    description={[reminder.familyMemberName && `For ${reminder.familyMemberName}`, reminder.instructions]
                      .filter(Boolean)
                      .join(", ")}
                    time={formatTime(reminder.scheduledFor)}
                    completed={reminder.status === "Taken"}
                  />
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section className="min-w-0">
          <SectionHeader
            title="Family Members"
            action={<SectionLink to="/patient/family">Manage</SectionLink>}
          />

          <Card className="overflow-hidden">
            {family.length === 0 && (
              <EmptyState icon={<Users />} title="No family members added yet." />
            )}
            <ul className="divide-y">
              {family.map((member) => (
                <li key={member.id}>
                  <FamilyMemberCard member={member} />
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </div>
    </div>
  );
}
