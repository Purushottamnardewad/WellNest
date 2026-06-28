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
import { API_BASE } from "@/utils/api";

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
  countdownDate: string;
  countdownTime: string;
}

interface QueueState {
  position: number | null;
  total: number | null;
  isLive: boolean;
}

const getAppointmentDateTimeFromAppointment = (appointment: DashboardAppointment) => {
  const rawDate = appointment.date || appointment.appointmentDate;

  if (!rawDate) return new Date();

  const dateObj = new Date(rawDate);

  if (appointment.time) {
    const time = appointment.time.trim();
    const amPmMatch = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);

    if (amPmMatch) {
      let hours = Number(amPmMatch[1]);
      const minutes = Number(amPmMatch[2]);
      const period = amPmMatch[3].toUpperCase();

      if (period === "PM" && hours < 12) hours += 12;
      if (period === "AM" && hours === 12) hours = 0;

      dateObj.setHours(hours, minutes, 0, 0);
    } else {
      const [hours, minutes] = time.split(":").map(Number);
      if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
        dateObj.setHours(hours, minutes, 0, 0);
      }
    }
  }

  return dateObj;
};

const getAppointmentDateTime = (date: string, time?: string) => {
  const d = new Date(date);

  if (time) {
    const rawTime = time.trim();
    const amPmMatch = rawTime.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);

    if (amPmMatch) {
      let hours = Number(amPmMatch[1]);
      const minutes = Number(amPmMatch[2]);
      const period = amPmMatch[3].toUpperCase();

      if (period === "PM" && hours < 12) hours += 12;
      if (period === "AM" && hours === 12) hours = 0;

      d.setHours(hours, minutes, 0, 0);
    } else {
      const [hours, minutes] = rawTime.split(":").map(Number);
      if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
        d.setHours(hours, minutes, 0, 0);
      }
    }
  }

  return d;
};

function getDisplayDate(rawDate?: string) {
  const datePart = rawDate?.includes("T") ? rawDate.split("T")[0] : rawDate;
  const parsedDate = new Date(datePart ?? "");

  if (Number.isNaN(parsedDate.getTime())) {
    return datePart ?? "Date TBD";
  }

  return parsedDate.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getDatePart(rawDate?: string) {
  return rawDate?.includes("T") ? rawDate.split("T")[0] : (rawDate ?? "");
}

function calculateRemainingTime(date: string, time: string, now: Date) {
  const appointmentTime = getAppointmentDateTime(date, time);

  if (Number.isNaN(appointmentTime.getTime())) {
    return "";
  }

  const diff = appointmentTime.getTime() - now.getTime();

  if (diff <= 0) {
    return "Started";
  }

  const minutes = Math.floor(diff / 60000);

  if (minutes < 60) {
    return `Starts in ${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  return `Starts in ${hours} hr${hours > 1 ? "s" : ""}`;
}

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
  const [queue, setQueue] = useState<QueueState>({
    position: null,
    total: null,
    isLive: false,
  });
  const [showNotification, setShowNotification] = useState(false);
  const prevAppointmentsRef = useRef<DashboardAppointment[]>([]);
  const notificationTimeoutRef = useRef<number | null>(null);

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
        console.log("Appointments from API:", apiAppointments);
        console.log(
          "Parsed appointment times:",
          apiAppointments.map((appointment) => ({
            time: appointment.time,
            parsed: getAppointmentDateTimeFromAppointment(appointment),
          }))
        );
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
      const token = localStorage.getItem("token");

      if (!token) {
        setQueue({ position: null, total: null, isLive: false });
        return;
      }

      try {
        const response = await fetch(`${API_BASE}/patient/queue`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch queue");
        }

        const payload = await response.json();
        const queueData = payload?.data ?? payload;
        setQueue({
          position:
            typeof queueData?.position === "number" ? queueData.position : null,
          total: typeof queueData?.total === "number" ? queueData.total : null,
          isLive: Boolean(queueData?.isLive),
        });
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
        setShowNotification(true);

        if (notificationTimeoutRef.current) {
          window.clearTimeout(notificationTimeoutRef.current);
        }

        notificationTimeoutRef.current = window.setTimeout(() => {
          setShowNotification(false);
        }, 4000);
      }
    });

    prevAppointmentsRef.current = appointments;
  }, [appointments]);

  useEffect(() => {
    return () => {
      if (notificationTimeoutRef.current) {
        window.clearTimeout(notificationTimeoutRef.current);
      }
    };
  }, []);

  const currentTime = new Date();

  const upcomingAppointments: UpcomingAppointmentCardData[] = appointments
    .filter((appointment) => {
      const d = getAppointmentDateTimeFromAppointment(appointment);
      const status = appointment.status?.toLowerCase();
      return (
        (status === "approved" || status === "pending") &&
        !Number.isNaN(d.getTime()) &&
        d >= currentTime
      );
    })
    .sort(
      (a, b) =>
        getAppointmentDateTimeFromAppointment(a).getTime() -
        getAppointmentDateTimeFromAppointment(b).getTime()
    )
    .map((appointment) => {
      const rawDate = appointment.date || appointment.appointmentDate;
      const datePart = getDatePart(rawDate);
      const timeValue = appointment.time || "00:00";
      const normalizedStatus = appointment.status?.toLowerCase();

      return {
        id: appointment._id,
        doctor: appointment.doctor?.name ?? appointment.doctorName ?? "Doctor",
        specialty: appointment.specialty ?? appointment.type ?? "General Consultation",
        date: getDisplayDate(rawDate),
        time: appointment.time ?? "Time TBD",
        location: appointment.location ?? "Clinic",
        status: normalizedStatus === "approved" ? "approved" : "pending",
        countdownDate: datePart,
        countdownTime: timeValue,
      };
    });

  const sortedUpcomingAppointments = [...upcomingAppointments].sort(
    (a, b) =>
      getAppointmentDateTime(a.countdownDate, a.countdownTime).getTime() -
      getAppointmentDateTime(b.countdownDate, b.countdownTime).getTime()
  );

  return (
    <>
      {showNotification ? (
        <div className="fixed top-4 right-4 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg z-50 animate-slide-in">
          Appointment Approved ✅
        </div>
      ) : null}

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
            value="#3"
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
            ) : sortedUpcomingAppointments.length === 0 ? (
              <div className="p-4 rounded-xl bg-card border shadow-card text-sm text-muted-foreground">
                No upcoming appointments.
              </div>
            ) : (
              <div className="space-y-3">
                {sortedUpcomingAppointments.map((appointment, index) => (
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
                      countdownText={calculateRemainingTime(
                        appointment.countdownDate,
                        appointment.countdownTime,
                        now
                      )}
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
            <QueueStatus
              position={queue.position ?? 0}
              totalWaiting={queue.total ?? 0}
              estimatedWait={
                queue.isLive
                  ? "Now"
                  : queue.position && queue.position > 1
                    ? `${(queue.position - 1) * 10} mins`
                    : "-"
              }
              department="Cardiology"
            />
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