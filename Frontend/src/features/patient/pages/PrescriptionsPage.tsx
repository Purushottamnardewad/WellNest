import { useEffect, useState } from 'react';
import { Pill, AlertTriangle, RefreshCw, Eye, Download } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getPrescriptions, getPrescriptionPdf } from '@/utils/api';
import type { Prescription } from '@/utils/api';
import { endsSoon, isActive } from '@/utils/prescriptions';
import { formatDateTime } from '@/utils/clinicTime';

export default function PrescriptionsPage() {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);

  useEffect(() => {
    if (!user?.id) return;

    const fetchPrescriptions = async () => {
      try {
        const data = await getPrescriptions();
        setPrescriptions(data);
      } catch (err) {
        console.error(err);
      }
    };

    fetchPrescriptions();
  }, [user?.id]);

  const downloadPDF = async (id: string) => {
    try {
      const blob = await getPrescriptionPdf(id, 'download');
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prescription-${id}.pdf`;
      a.click();
    } catch (err) {
      console.error(err);
    }
  };

  const viewPDF = async (prescription: any) => {
    try {
      const blob = await getPrescriptionPdf(prescription.id, 'view');
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      <div className="max-w-7xl mx-auto text-gray-900 dark:text-white">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Prescriptions</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            View and download your prescriptions
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

          <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-4">
              <div className="bg-teal-100 dark:bg-teal-900/30 rounded-lg p-3">
                <Pill className="h-6 w-6 text-teal-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Active</p>
                <p className="text-3xl font-bold">{prescriptions.filter(isActive).length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-4">
              <div className="bg-amber-100 dark:bg-amber-900/30 rounded-lg p-3">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Ending in 3 Days</p>
                <p className="text-3xl font-bold">{prescriptions.filter(endsSoon).length}</p>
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

        {prescriptions.length === 0 && (
          <p className="text-sm text-muted-foreground">No prescriptions yet.</p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {prescriptions.map((prescription) => {
            return (
              <div
                key={prescription.id}
                className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6"
              >
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-lg font-bold">{prescription.patientName}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Prescribed by {prescription.doctorName}
                    </p>
                  </div>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {formatDateTime(prescription.createdAt)}
                  </span>
                </div>

                <div className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                  <ul>
                    {prescription.medications.map((medication, index) => (
                      <li key={index}>
                        {medication.name} {medication.dosage}, {medication.duration}
                      </li>
                    ))}
                  </ul>
                  {prescription.notes && <p className="mt-2 whitespace-pre-wrap">{prescription.notes}</p>}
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
    </>
  );
}