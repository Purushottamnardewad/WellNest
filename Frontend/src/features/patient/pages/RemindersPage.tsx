import { PatientLayout } from "../layouts/PatientLayout";
import { Bell } from "lucide-react";

export default function RemindersPage() {
  return (
    <PatientLayout>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Reminders</h1>

        <div className="p-4 rounded-xl bg-card border shadow-card flex items-center gap-3">
          <Bell className="h-5 w-5 text-primary" />
          <span>Take morning medication at 8:00 AM</span>
        </div>
      </div>
    </PatientLayout>
  );
}