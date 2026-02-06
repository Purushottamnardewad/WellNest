import { Routes, Route, Navigate } from "react-router-dom";
import { PatientLayout } from "../layouts/PatientLayout";
import { StatsCard } from "../components/StatsCard";
import { Calendar, Pill, Receipt } from "lucide-react";
import AppointmentsPage from "./AppointmentsPage";
import PrescriptionsPage from "./PrescriptionsPage";
import BillsPage from "./BillsPage";
import QueuePage from "./QueuePage";
import RemindersPage from "./RemindersPage";
import FamilyPage from "./FamilyPage";

// Dashboard content component
function DashboardContent() {
  return (
    <PatientLayout>
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Patient Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatsCard
            title="Upcoming Appointments"
            value={2}
            icon={<Calendar className="h-5 w-5" />}
            variant="primary"
          />
          <StatsCard
            title="Active Prescriptions"
            value={4}
            icon={<Pill className="h-5 w-5" />}
            variant="success"
          />
          <StatsCard
            title="Pending Bills"
            value="₹3,200"
            icon={<Receipt className="h-5 w-5" />}
            variant="warning"
          />
        </div>
      </div>
    </PatientLayout>
  );
}

// Main router wrapper component
export default function PatientDashboardPage() {
  return (
    <Routes>
      {/* Default redirect from /patient to /patient/dashboard */}
      <Route path="/" element={<Navigate to="/patient/dashboard" replace />} />
      
      {/* Patient sub-routes */}
      <Route path="/dashboard" element={<DashboardContent />} />
      <Route path="/appointments" element={<AppointmentsPage />} />
      <Route path="/prescriptions" element={<PrescriptionsPage />} />
      <Route path="/bills" element={<BillsPage />} />
      <Route path="/queue" element={<QueuePage />} />
      <Route path="/reminders" element={<RemindersPage />} />
      <Route path="/family" element={<FamilyPage />} />
      
      {/* Catch-all for unknown patient routes */}
      <Route path="*" element={<Navigate to="/patient/dashboard" replace />} />
    </Routes>
  );
}