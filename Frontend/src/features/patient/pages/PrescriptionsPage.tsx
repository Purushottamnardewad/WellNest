import { PatientLayout } from "../layouts/PatientLayout";
import { Pill, AlertTriangle, RefreshCw, Clock, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

export default function PrescriptionsPage() {
  const prescriptions = [
    {
      id: 1,
      name: "Lisinopril",
      dosage: "10mg",
      frequency: "Once daily",
      instructions: "Take with or without food in the morning",
      refills: 3,
      doctor: "Dr. Priya Sharma",
      validUntil: "Mar 1, 2025",
      status: "active" as const,
    },
    {
      id: 2,
      name: "Metformin",
      dosage: "500mg",
      frequency: "Twice daily",
      instructions: "Take with meals to reduce stomach upset",
      refills: 2,
      doctor: "Dr. Arun Patel",
      validUntil: "Feb 15, 2025",
      status: "active" as const,
    },
    {
      id: 3,
      name: "Atorvastatin",
      dosage: "20mg",
      frequency: "Once daily at bedtime",
      instructions: "Take at the same time each evening",
      refills: 0,
      doctor: "Dr. Priya Sharma",
      validUntil: "Jan 1, 2025",
      status: "expiring" as const,
    },
    {
      id: 4,
      name: "Amlodipine",
      dosage: "5mg",
      frequency: "Once daily",
      instructions: "Take in the morning with or without food",
      refills: 0,
      doctor: "Dr. Kavita Reddy",
      validUntil: "Dec 1, 2024",
      status: "expired" as const,
    },
  ];

  return (
    <PatientLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Prescriptions</h1>
          <p className="text-gray-500 mt-1">Manage your medications and refill requests</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Active */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <div className="flex items-center gap-4">
              <div className="bg-teal-100 rounded-lg p-3">
                <Pill className="h-6 w-6 text-teal-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Active</p>
                <p className="text-3xl font-bold text-gray-900">2</p>
              </div>
            </div>
          </div>

          {/* Expiring Soon */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <div className="flex items-center gap-4">
              <div className="bg-amber-100 rounded-lg p-3">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Expiring Soon</p>
                <p className="text-3xl font-bold text-gray-900">1</p>
              </div>
            </div>
          </div>

          {/* Refills Available */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 rounded-lg p-3">
                <RefreshCw className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Refills Available</p>
                <p className="text-3xl font-bold text-gray-900">5</p>
              </div>
            </div>
          </div>
        </div>

        {/* Prescriptions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {prescriptions.map((prescription) => (
            <div
              key={prescription.id}
              className="bg-white rounded-xl border shadow-sm p-6"
            >
              <div className="flex items-start gap-4 mb-4">
                <div className="bg-teal-500 rounded-xl p-4 flex-shrink-0">
                  <Pill className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="text-lg font-bold text-gray-900">
                      {prescription.name}
                    </h3>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap",
                        prescription.status === "active" &&
                          "bg-green-100 text-green-700",
                        prescription.status === "expiring" &&
                          "bg-amber-100 text-amber-700",
                        prescription.status === "expired" &&
                          "bg-red-100 text-red-700"
                      )}
                    >
                      {prescription.status === "active" && (
                        <>
                          <span className="w-1.5 h-1.5 bg-green-600 rounded-full" />
                          Active
                        </>
                      )}
                      {prescription.status === "expiring" && (
                        <>
                          <AlertTriangle className="w-3 h-3" />
                          Expiring Soon
                        </>
                      )}
                      {prescription.status === "expired" && (
                        <>
                          <span className="w-1.5 h-1.5 bg-red-600 rounded-full" />
                          Expired
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-gray-600">{prescription.dosage}</p>
                </div>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Clock className="h-4 w-4 text-gray-400" />
                  <span className="font-medium">Frequency:</span>
                  <span>{prescription.frequency}</span>
                </div>

                <p className="text-sm text-gray-600 pl-6">
                  {prescription.instructions}
                </p>

                <p className="text-sm text-gray-700 pl-6">
                  <span className="font-medium">Refills:</span>{" "}
                  <span
                    className={cn(
                      prescription.refills === 0
                        ? "text-red-600 font-medium"
                        : ""
                    )}
                  >
                    {prescription.refills} remaining
                  </span>
                </p>

                <p className="text-xs text-gray-500 pl-6">
                  Prescribed by {prescription.doctor} • Valid until{" "}
                  {prescription.validUntil}
                </p>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                  <Eye className="h-4 w-4" />
                  View
                </button>
                {prescription.status !== "expired" && (
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg text-sm font-medium hover:bg-teal-600 transition-colors">
                    <RefreshCw className="h-4 w-4" />
                    Request Refill
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </PatientLayout>
  );
}