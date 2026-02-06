import { PatientLayout } from "../layouts/PatientLayout";
import { Pill } from "lucide-react";

export default function PrescriptionsPage() {
  return (
    <PatientLayout>
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Prescriptions</h1>

        <div className="p-4 rounded-xl bg-card border shadow-card">
          <div className="flex items-center gap-3">
            <Pill className="h-6 w-6 text-primary" />
            <span className="font-medium">Lisinopril – 10mg</span>
          </div>
        </div>
      </div>
    </PatientLayout>
  );
}