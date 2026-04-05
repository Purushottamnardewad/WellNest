import { useEffect, useState } from 'react';
import { PatientLayout } from '../layouts/PatientLayout';
import { Pill, AlertTriangle, RefreshCw, Eye, Download } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getPrescriptions } from '@/utils/api';
import { generatePrescriptionPDF } from '@/utils/pdf';

export default function PrescriptionsPage() {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState<any[]>([]);

  useEffect(() => {
    if (!user?.id) return;

    const fetchPrescriptions = async () => {
      try {
        const data = await getPrescriptions(user.id);
        setPrescriptions(data);
      } catch (err) {
        console.error(err);
      }
    };

    fetchPrescriptions();
  }, [user?.id]);

  const downloadPDF = async (id: string) => {
    try {
      const res = await fetch(`http://localhost:5002/api/prescriptions/download/${id}`);
      if (!res.ok) throw new Error('Failed to download');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prescription-${id}.pdf`;
      a.click();
    } catch (err) {
      console.error(err);
    }
  };

  const viewPDF = (prescription: any) => {
    generatePrescriptionPDF({
      patientName: prescription.patientName || '',
      age: prescription.age || 0,
      gender: prescription.gender || '',
      contact: prescription.contact || '',
      doctorName: prescription.doctorName || '',
      medications: prescription.medications || [],
      notes: prescription.notes || '',
      createdAt: prescription.createdAt,
    });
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
              <div className="bg-amber-100 dark:bg-amber-900/30 rounded-lg p-3">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Recent</p>
                <p className="text-3xl font-bold">{prescriptions.slice(0, 3).length}</p>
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {prescriptions.map((prescription) => {
            const title = prescription.notes?.trim()
              ? prescription.notes.split('\n')[0]
              : `Prescription`;
            return (
              <div
                key={prescription.id}
                className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6"
              >
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-lg font-bold">{title}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Prescribed by {prescription.doctorName}
                    </p>
                  </div>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {prescription.createdAt ? new Date(prescription.createdAt).toLocaleString() : 'Unknown date'}
                  </span>
                </div>

                <div className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                  {prescription.medications?.[0]
                    ? `${prescription.medications[0].name} ${prescription.medications[0].dosage}`
                    : 'No medication listed'}
                </div>

                <div className="flex gap-3 pt-4 border-t dark:border-gray-700">
                  <button
                    onClick={() => viewPDF(prescription)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border rounded-lg text-sm"
                  >
                    <Eye className="h-4 w-4" />
                    View
                  </button>

                  <button
                    onClick={() => downloadPDF(prescription.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg text-sm"
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </button>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </PatientLayout>
  );
}