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
      <div className="max-w-7xl mx-auto text-gray-900 dark:text-white">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Prescriptions
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Manage your medications and refill requests
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

          <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-4">
              <div className="bg-teal-100 dark:bg-teal-900/30 rounded-lg p-3">
                <Pill className="h-6 w-6 text-teal-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Active</p>
                <p className="text-3xl font-bold">2</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-4">
              <div className="bg-amber-100 dark:bg-amber-900/30 rounded-lg p-3">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Expiring Soon</p>
                <p className="text-3xl font-bold">1</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 dark:bg-blue-900/30 rounded-lg p-3">
                <RefreshCw className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Refills Available</p>
                <p className="text-3xl font-bold">5</p>
              </div>
            </div>
          </div>

        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {prescriptions.map((prescription) => (
            <div
              key={prescription.id}
              className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6"
            >
              <div className="flex items-start gap-4 mb-4">
                <div className="bg-teal-500 rounded-xl p-4">
                  <Pill className="h-6 w-6 text-white" />
                </div>

                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <h3 className="text-lg font-bold">
                      {prescription.name}
                    </h3>

                    <span
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-medium",
                        prescription.status === "active" &&
                          "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
                        prescription.status === "expiring" &&
                          "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
                        prescription.status === "expired" &&
                          "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      )}
                    >
                      {prescription.status === "active" && "Active"}
                      {prescription.status === "expiring" && "Expiring Soon"}
                      {prescription.status === "expired" && "Expired"}
                    </span>
                  </div>

                  <p className="text-gray-600 dark:text-gray-400">
                    {prescription.dosage}
                  </p>
                </div>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <Clock className="h-4 w-4 text-gray-400" />
                  <span className="font-medium">Frequency:</span>
                  <span>{prescription.frequency}</span>
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-400 pl-6">
                  {prescription.instructions}
                </p>

                <p className="text-sm text-gray-700 dark:text-gray-300 pl-6">
                  <span className="font-medium">Refills:</span>{" "}
                  <span
                    className={cn(
                      prescription.refills === 0
                        ? "text-red-600 dark:text-red-400 font-medium"
                        : ""
                    )}
                  >
                    {prescription.refills} remaining
                  </span>
                </p>

                <p className="text-xs text-gray-500 dark:text-gray-400 pl-6">
                  Prescribed by {prescription.doctor} • Valid until{" "}
                  {prescription.validUntil}
                </p>
              </div>

              <div className="flex gap-3 pt-4 border-t dark:border-gray-700">
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
                  <Eye className="h-4 w-4" />
                  View
                </button>

                {prescription.status !== "expired" && (
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg text-sm font-medium hover:bg-teal-600">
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