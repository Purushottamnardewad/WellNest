import { Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PatientLayout } from "../layouts/PatientLayout";
import { StatsCard } from "../components/StatsCard";
import { AppointmentCard } from "../components/AppointmentCard";
import { QueueStatus } from "../components/QueueStatus";
import { ReminderItem } from "../components/ReminderItem";
import { FamilyMemberCard } from "../components/FamilyMemberCard";
import { Calendar, Pill, Receipt, Clock, Bell } from "lucide-react";
import { toast } from "sonner";
import AppointmentsPage from "./AppointmentsPage";
import PrescriptionsPage from "./PrescriptionsPage";
import BillsPage from "./BillsPage";
import QueuePage from "./QueuePage";
import RemindersPage from "./RemindersPage";
import FamilyPage from "./FamilyPage";
import { API_BASE, getMyQueues } from "@/utils/api";
import type { QueuePlace } from "@/utils/api";
import { appointmentDay, appointmentStart, byStart, countdown, formatDay } from "@/utils/clinicTime";

interface DashboardAppointment {
  _id: string;
  doctor?: {
    name?: string;
  };
  doctorName?: string;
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

const todayReminders = [
  {
    title: "Take morning medication",
    description: "Lisinopril 10mg, Metformin 500mg",
    time: "8:00 AM",
    completed: true,
  },
  {
    title: "Blood pressure check",
    description: "Record and log your readings",
    time: "12:00 PM",
    completed: false,
  },
  {
    title: "Evening walk",
    description: "30 minutes of light exercise",
    time: "6:00 PM",
    completed: false,
  },
];

const familyMembers = [
  {
    name: "Sunita Sharma",
    relation: "Spouse",
    age: 42,
    healthStatus: "healthy" as const,
    lastCheckup: "Dec 10, 2024",
  },
  {
    name: "Rohan Sharma",
    relation: "Son",
    age: 16,
    healthStatus: "healthy" as const,
    lastCheckup: "Nov 20, 2024",
  },
];

// Dashboard content component
function DashboardContent() {
  const [userName, setUserName] = useState("User");
  const [now, setNow] = useState(new Date());
  const [appointments, setAppointments] = useState<DashboardAppointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [queue, setQueue] = useState<QueuePlace>();
  const prevAppointmentsRef = useRef<DashboardAppointment[]>([]);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        if (parsedUser?.name) {
          setUserName(parsedUser.name);
        }
      } catch (error) {
        console.error("Invalid user data in localStorage");
      }
    }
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
      const token = localStorage.getItem("token");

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
      specialty: appointment.specialty || "General Consultation",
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
            Good Morning, {userName} 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Here's your health overview for today
          </p>
        </div>

        {/* Stats Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Pending Bills"
            value="₹7,800"
            icon={<Receipt className="h-5 w-5" />}
            variant="warning"
          />
          <StatsCard
            title="Active Prescriptions"
            value={4}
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
            variant="accent"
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
                        ? "border-green-500 bg-green-50 shadow-md"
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
              {todayReminders.map((reminder, index) => (
                <ReminderItem
                  key={index}
                  title={reminder.title}
                  description={reminder.description}
                  time={reminder.time}
                  completed={reminder.completed}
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
              {familyMembers.map((member, index) => (
                <FamilyMemberCard
                  key={index}
                  name={member.name}
                  relation={member.relation}
                  age={member.age}
                  healthStatus={member.healthStatus}
                  lastCheckup={member.lastCheckup}
                />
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
            <Route path="*" element={<Navigate to="/patient/dashboard" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </PatientLayout>
  );
}