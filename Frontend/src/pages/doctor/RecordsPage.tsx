import { useEffect, useState } from 'react';
import PageTransition from '@/components/shared/PageTransition';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getPatients, getPatientDetails } from '@/utils/api';
import { Loader2, Search, User, FileText, Image as ImageIcon, Upload, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const RecordsPage = () => {
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchPatients = async () => {
      setLoading(true);
      const data = await getPatients();
      setPatients(data);
      setLoading(false);
    };
    fetchPatients();
  }, []);

  const handleViewDetails = async (patientId: string) => {
    const details = await getPatientDetails(patientId);
    setSelectedPatient(details);
    setModalOpen(true);
  };

  const filteredPatients = patients.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  if (loading) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }

  return (
    <PageTransition>
      <div className="p-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
                <CardTitle>Patient Records</CardTitle>
                <div className="relative w-full max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <Input placeholder="Search patients by name..." className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPatients.map(patient => (
                <div key={patient.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => handleViewDetails(patient.id)}>
                  <div className="flex items-center space-x-3 mb-3">
                    <div className={`w-12 h-12 ${patient.avatarColor} rounded-full flex items-center justify-center`}>
                      <span className="text-white font-semibold">{patient.initials}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{patient.name}</p>
                      <p className="text-sm text-gray-600">Age: {patient.age}, {patient.gender}</p>
                    </div>
                  </div>
                  <div className="text-sm text-gray-600">
                    <p>Last Visit: {patient.lastVisit}</p>
                    <p>Condition: {patient.condition}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Patient Details</DialogTitle>
            </DialogHeader>
            {selectedPatient && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 py-4">
                <div className="lg:col-span-1">
                  <div className="bg-gray-50 rounded-lg p-6 space-y-4">
                    <div className="text-center">
                        <div className={`w-20 h-20 ${selectedPatient.avatarColor} rounded-full flex items-center justify-center mx-auto mb-4`}>
                            <span className="text-white font-bold text-2xl">{selectedPatient.initials}</span>
                        </div>
                        <h3 className="text-xl font-semibold text-gray-800">{selectedPatient.name}</h3>
                        <p className="text-gray-600">{selectedPatient.age} years old, {selectedPatient.gender}</p>
                    </div>
                     <div><p className="text-sm font-medium text-gray-700">Phone</p><p>{selectedPatient.phone}</p></div>
                     <div><p className="text-sm font-medium text-gray-700">Email</p><p>{selectedPatient.email}</p></div>
                  </div>
                </div>
                <div className="lg:col-span-2 space-y-6">
                    <div>
                        <h4 className="text-lg font-semibold text-gray-800 mb-2">Medical History</h4>
                        <div className="space-y-2">
                            {selectedPatient.history.map((h: any, i:number) => <div key={i} className="border rounded-lg p-3"><p className="font-medium">{h.diagnosis}</p><p className="text-sm text-gray-500">Prescription: {h.prescription} on {h.date}</p></div>)}
                        </div>
                    </div>
                     <div>
                        <h4 className="text-lg font-semibold text-gray-800 mb-2">Uploaded Documents</h4>
                        <div className="grid grid-cols-2 gap-4">
                           {selectedPatient.documents.map((d: any) => <div key={d.id} className="border rounded-lg p-4 text-center cursor-pointer hover:bg-gray-50">{d.type === 'pdf' ? <FileText className="mx-auto w-8 h-8 text-red-500" /> : <ImageIcon className="mx-auto w-8 h-8 text-blue-500" />}<p className="text-sm mt-2">{d.name}</p></div>)}
                           <Button variant="outline" className="h-full flex flex-col items-center justify-center"><Upload className="w-8 h-8 text-gray-500" /><p className="mt-2 text-sm">Upload New</p></Button>
                        </div>
                    </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
};

export default RecordsPage;
