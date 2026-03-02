import { Routes, Route, Navigate, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { PatientLayout } from "../layouts/PatientLayout";
import { StatsCard } from "../components/StatsCard";
import { AppointmentCard } from "../components/AppointmentCard";
import { QueueStatus } from "../components/QueueStatus";
import { ReminderItem } from "../components/ReminderItem";
import { FamilyMemberCard } from "../components/FamilyMemberCard";
import { Calendar, Pill, Receipt, Clock, Bell } from "lucide-react";
import AppointmentsPage from "./AppointmentsPage";
import PrescriptionsPage from "./PrescriptionsPage";
import BillsPage from "./BillsPage";
import QueuePage from "./QueuePage";
import RemindersPage from "./RemindersPage";
import FamilyPage from "./FamilyPage";

// Mock data for dashboard
const upcomingAppointments = [
  {
    doctor: "Dr. Priya Sharma",
    specialty: "Cardiologist",
    date: "Jan 2, 2025",
    time: "10:00 AM",
    location: "Building A",
    status: "upcoming" as const,
  },
  {
    doctor: "Dr. Arun Patel",
    specialty: "General Physician",
    date: "Jan 5, 2025",
    time: "2:30 PM",
    location: "Building B",
    status: "upcoming" as const,
  },
];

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

  return (
    <PatientLayout>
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
            value={2}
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

            <div className="space-y-3">
              {upcomingAppointments.map((appointment, index) => (
                <AppointmentCard
                  key={index}
                  doctor={appointment.doctor}
                  specialty={appointment.specialty}
                  date={appointment.date}
                  time={appointment.time}
                  location={appointment.location}
                  status={appointment.status}
                />
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4">
              Queue Status
            </h2>
            <QueueStatus
              position={3}
              totalWaiting={12}
              estimatedWait="25 mins"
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
    </PatientLayout>
  );
}

// Main router wrapper component
export default function PatientDashboardPage() {
  return (
    <Routes>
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
  );
}