import { PatientLayout } from "../layouts/PatientLayout";
import { Pill, AlertTriangle, RefreshCw, Eye } from "lucide-react";

export default function PrescriptionsPage() {

  // 🔥 UPDATED DATA STRUCTURE (document-based)
  const prescriptions = [
    {
      id: 1,
      title: "General Checkup Prescription",
      doctor: "Dr. Priya Sharma",
      expiryDate: "Mar 1, 2025",
      status: "active" as const,
    },
    {
      id: 2,
      title: "Diabetes Follow-up",
      doctor: "Dr. Arun Patel",
      expiryDate: "Feb 15, 2025",
      status: "active" as const,
    },
    {
      id: 3,
      title: "Cardiac Review",
      doctor: "Dr. Priya Sharma",
      expiryDate: "Jan 1, 2025",
      status: "expiring" as const,
    },
    {
      id: 4,
      title: "Blood Pressure Treatment",
      doctor: "Dr. Kavita Reddy",
      expiryDate: "Dec 1, 2024",
      status: "expired" as const,
    },
  ];

  // ✅ DOWNLOAD
  const downloadPDF = async (id: number) => {
    try {
      const res = await fetch(`/api/prescription/download/${id}`);
      if (!res.ok) throw new Error("Failed to download");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `prescription-${id}.pdf`;
      a.click();
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ VIEW
  const viewPDF = (id: number) => {
    window.open(`/api/prescription/download/${id}`, "_blank");
  };

  return (
    <PatientLayout>
      <div className="max-w-7xl mx-auto text-gray-900 dark:text-white">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Prescriptions</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            View and download your prescriptions
          </p>
        </div>

        {/* Stats (unchanged) */}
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
                <p className="text-sm text-gray-600 dark:text-gray-400">Total</p>
                <p className="text-3xl font-bold">{prescriptions.length}</p>
              </div>
            </div>
          </div>

        </div>

        {/* 🔥 NEW CARDS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {prescriptions.map((prescription) => (
            <div
              key={prescription.id}
              className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6"
            >
              {/* Title + Expiry */}
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="text-lg font-bold">
                    {prescription.title}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Prescribed by {prescription.doctor}
                  </p>
                </div>

                <span className="text-sm text-red-500 font-medium">
                  Expires: {prescription.expiryDate}
                </span>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t dark:border-gray-700">

                <button
                  onClick={() => viewPDF(prescription.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border rounded-lg text-sm"
                >
                  <Eye className="h-4 w-4" />
                  View
                </button>

                <button
                  onClick={() => downloadPDF(prescription.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg text-sm"
                >
                  Download
                </button>

              </div>
            </div>
          ))}
        </div>

      </div>
    </PatientLayout>
  );
}