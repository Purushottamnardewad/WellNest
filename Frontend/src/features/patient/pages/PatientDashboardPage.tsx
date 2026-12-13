import { Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PatientLayout } from "../layouts/PatientLayout";
import { StatsCard } from "@/components/shared/StatsCard";
import { AppointmentCard } from "../components/AppointmentCard";
import { QueueStatus } from "../components/QueueStatus";
import { ReminderItem } from "../components/ReminderItem";
import { FamilyMemberCard } from "../components/FamilyMemberCard";
import { Calendar, Pill, ReceiptIndianRupee, Clock, Bell } from "lucide-react";
import { toast } from "sonner";
import AppointmentsPage from "./AppointmentsPage";
import PrescriptionsPage from "./PrescriptionsPage";
import BillsPage from "./BillsPage";
import QueuePage from "./QueuePage";
import RemindersPage from "./RemindersPage";
import FamilyPage from "./FamilyPage";
import RecordsPage from "./RecordsPage";
import ProfilePage from "./ProfilePage";
import { useAuth } from "@/context/AuthContext";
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

// Dashboard content component
function DashboardContent() {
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
    <>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Greeting Header */}
        <div>
          <h1 className="text-3xl font-bold">
            {greeting(now.getHours())}, {user?.name} 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Here's your health overview for today
          </p>
        </div>

        {/* Stats Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Unpaid Bills"
            value={unpaidTotal === undefined ? "-" : formatMoney(unpaidTotal)}
            icon={<ReceiptIndianRupee className="h-5 w-5" />}
            variant="warning"
          />
          <StatsCard
            title="Active Prescriptions"
            value={activeCount ?? "-"}
            icon={<Pill className="h-5 w-5" />}
            variant="success"
          />
          <StatsCard
            title="Upcoming Appointments"
            value={upcomingAppointments.length}
            icon={<Calendar className="h-5 w-5" />}
            variant="primary"
          />
          <StatsCard
            title="Queue Position"
            value={queue ? (queue.isLive ? "Now" : `#${queue.position}`) : "-"}
            icon={<Clock className="h-5 w-5" />}
            variant="primary"
          />
        </div>

        {/* Appointments and Queue Status */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">
                Upcoming Appointments
              </h2>
              <Link
                to="/patient/appointments"
                className="text-sm text-primary hover:underline"
              >
                View all →
              </Link>
            </div>

            {appointmentsLoading ? (
              <div className="p-4 rounded-xl bg-card border shadow-card text-sm text-muted-foreground">
                Loading upcoming appointments...
              </div>
            ) : upcomingAppointments.length === 0 ? (
              <div className="p-4 rounded-xl bg-card border shadow-card text-sm text-muted-foreground">
                No upcoming appointments.
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingAppointments.map((appointment, index) => (
                  <div
                    key={appointment.id}
                    className={`p-4 rounded-lg border ${
                      index === 0
                        ? "border-green-500 bg-green-50 dark:bg-green-900/20 shadow-md"
                        : "border-border"
                    }`}
                  >
                    {index === 0 ? (
                      <span className="inline-flex mb-2 text-xs px-2 py-1 rounded-full bg-green-100 text-green-700 font-medium">
                        Next Appointment
                      </span>
                    ) : null}

                    <AppointmentCard
                      doctor={appointment.doctor}
                      specialty={appointment.specialty}
                      date={appointment.date}
                      time={appointment.time}
                      location={appointment.location}
                      status={appointment.status}
                      countdownText={appointment.countdown}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4">
              Queue Status
            </h2>
            <QueueStatus queue={queue} />
          </div>
        </div>

        {/* Reminders and Family Members */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Today's Reminders
              </h2>

              <Link
                to="/patient/reminders"
                className="text-sm text-primary hover:underline"
              >
                View all →
              </Link>
            </div>

            <div className="p-4 rounded-xl bg-card border shadow-card">
              {reminders.length === 0 && (
                <p className="text-sm text-muted-foreground">No medicine reminders for today.</p>
              )}
              {reminders.map((reminder) => (
                <ReminderItem
                  key={reminder._id}
                  title={`${reminder.medicineName} ${reminder.dosage}`}
                  description={[reminder.familyMemberName && `For ${reminder.familyMemberName}`, reminder.instructions]
                    .filter(Boolean)
                    .join(", ")}
                  time={formatTime(reminder.scheduledFor)}
                  completed={reminder.status === "Taken"}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">
                Family Members
              </h2>

              <Link
                to="/patient/family"
                className="text-sm text-primary hover:underline"
              >
                Manage →
              </Link>
            </div>

            <div className="space-y-3">
              {family.length === 0 && (
                <p className="p-4 rounded-xl bg-card border shadow-card text-sm text-muted-foreground">
                  No family members added yet.
                </p>
              )}
              {family.map((member) => (
                <FamilyMemberCard key={member.id} member={member} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// Main router wrapper component
export default function PatientDashboardPage() {
  const location = useLocation();
  return (
    <PatientLayout>
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25 }}
        >
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Navigate to="/patient/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardContent />} />
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/prescriptions" element={<PrescriptionsPage />} />
            <Route path="/bills" element={<BillsPage />} />
            <Route path="/queue" element={<QueuePage />} />
            <Route path="/reminders" element={<RemindersPage />} />
            <Route path="/family" element={<FamilyPage />} />
            <Route path="/records" element={<RecordsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/patient/dashboard" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </PatientLayout>
  );
}