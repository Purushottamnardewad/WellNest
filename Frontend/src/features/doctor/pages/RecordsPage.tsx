import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getPatients, getPatientDetails } from '@/utils/api';
import { Loader2, Search, FileText, Image as ImageIcon, Upload } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
    console.log("Clicked patient ID:", patientId);
    
    // Let's also find the full patient object to log it:
    const clickedPatient = patients.find(p => p.id === patientId || p._id === patientId);
    console.log("Clicked patient object:", clickedPatient);

    const details = await getPatientDetails(patientId);
    setSelectedPatient(details);
    setModalOpen(true);
  };

  // ✅ NEW: file upload handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedPatient) return;

    const newDoc = {
      id: Date.now(),
      name: file.name,
      type: file.type.includes('pdf') ? 'pdf' : 'image',
    };

    setSelectedPatient((prev: any) => ({
      ...prev,
      documents: [...prev.documents, newDoc],
    }));
  };

  const filteredPatients = patients.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <div className="p-6 bg-background text-foreground min-h-screen">

        <Card className="bg-card text-card-foreground border-border">

          <CardHeader>
            <div className="flex items-center justify-between">

              <CardTitle>Patient Records</CardTitle>

              <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search patients..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

            </div>
          </CardHeader>

          <CardContent>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

              {filteredPatients.map((patient, index) => {
                const patientId = patient._id || patient.id;
                const initials = patient.name ? patient.name.charAt(0).toUpperCase() : 'U';
                
                return (
                <div
                  key={patientId || index}
                  className="border border-border bg-card rounded-lg p-4 hover:bg-muted transition cursor-pointer"
                  onClick={() => handleViewDetails(patientId)}
                >

                  <div className="flex items-center space-x-3 mb-3">

                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-primary-foreground font-semibold">
                        {initials}
                      </span>
                    </div>

                    <div>
                      <p className="font-semibold text-foreground">
                        {patient.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Age: {patient.age}, {patient.gender}
                      </p>
                    </div>

                  </div>

                  <div className="text-sm text-muted-foreground">
                    <p>Last Visit: {patient.lastVisit || 'Not recorded'}</p>
                    <p>Condition: {patient.condition || 'Not specified'}</p>
                  </div>

                </div>
                );
              })}

            </div>

          </CardContent>
        </Card>

        {/* MODAL */}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto bg-card text-card-foreground">

            <DialogHeader>
              <DialogTitle>Patient Details</DialogTitle>
            </DialogHeader>

            {selectedPatient && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 py-4">

                {/* LEFT */}
                <div className="lg:col-span-1">

                  <div className="bg-muted rounded-lg p-6 space-y-4">

                    <div className="text-center">
                      <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                        <span className="text-primary-foreground font-bold text-2xl">
                          {selectedPatient.initials}
                        </span>
                      </div>

                      <h3 className="text-xl font-semibold text-foreground">
                        {selectedPatient.name}
                      </h3>

                      <p className="text-muted-foreground">
                        {selectedPatient.age} years, {selectedPatient.gender}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Phone</p>
                      <p>{selectedPatient.phone}</p>
                    </div>

                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Email</p>
                      <p>{selectedPatient.email}</p>
                    </div>

                  </div>

                </div>

                {/* RIGHT */}
                <div className="lg:col-span-2 space-y-6">

                  {/* HISTORY */}
                  <div>
                    <h4 className="text-lg font-semibold text-foreground mb-2">
                      Medical History
                    </h4>

                    <div className="space-y-2">
                      {selectedPatient.history.map((h: any, i: number) => (
                        <div key={i} className="border border-border rounded-lg p-3">
                          <p className="font-medium">{h.diagnosis}</p>
                          <p className="text-sm text-muted-foreground">
                            Prescription: {h.prescription} on {h.date}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* DOCUMENTS */}
                  <div>
                    <h4 className="text-lg font-semibold text-foreground mb-2">
                      Uploaded Documents
                    </h4>

                    <div className="grid grid-cols-2 gap-4">

                      {selectedPatient.documents.map((d: any) => (
                        <div
                          key={d.id}
                          className="border border-border rounded-lg p-4 text-center cursor-pointer hover:bg-muted"
                        >
                          {d.type === 'pdf' ? (
                            <FileText className="mx-auto w-8 h-8 text-red-500" />
                          ) : (
                            <ImageIcon className="mx-auto w-8 h-8 text-blue-500" />
                          )}
                          <p className="text-sm mt-2">{d.name}</p>
                        </div>
                      ))}

                      {/* ✅ hidden file input */}
                      <input
                        type="file"
                        id="fileUpload"
                        className="hidden"
                        onChange={handleFileUpload}
                      />

                      {/* ✅ updated button */}
                      <Button
                        variant="outline"
                        className="h-full flex flex-col items-center justify-center"
                        onClick={() => document.getElementById('fileUpload')?.click()}
                      >
                        <Upload className="w-8 h-8 text-muted-foreground" />
                        <p className="mt-2 text-sm">Upload New</p>
                      </Button>

                    </div>
                  </div>

                </div>

              </div>
            )}

          </DialogContent>
        </Dialog>

      </div>
    </>
  );
};

export default RecordsPage;