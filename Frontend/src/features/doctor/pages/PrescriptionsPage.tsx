import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getPrescriptions, createPrescription, getPatients, getPatientDetails, getDoctorProfile } from '@/utils/api';
import { Loader2, Plus, Download, Trash2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { generatePrescriptionPDF } from '@/utils/pdf';

const durationOptions = Array.from({ length: 15 }, (_, i) => `${i + 1} days`);

const PrescriptionsPage = () => {
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [open, setOpen] = useState(false);
  const [doctorName, setDoctorName] = useState('');

  const [selectedPatient, setSelectedPatient] = useState("");
  const [notes, setNotes] = useState("");
  const [medications, setMedications] = useState([
    { name: "", dosage: "", duration: "", instructions: "" }
  ]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [prescriptionsData, patientsData, doctorData] = await Promise.all([
          getPrescriptions(),
          getPatients(),
          getDoctorProfile()
        ]);

        const normalizedPrescriptions = prescriptionsData.map((rx: any) => ({
          ...rx,
          patientName: rx.patientName || rx.patient?.name || '',
          createdAt: rx.createdAt || rx.date || ''
        }));

        setPrescriptions(normalizedPrescriptions);
        setPatients(patientsData);
        setDoctorName(doctorData.name);
      } catch (err) {
        console.error("Failed to fetch prescriptions data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleMedicationChange = (index: number, field: keyof typeof medications[0], value: string) => {
    const updated = [...medications];
    updated[index][field] = value;
    setMedications(updated);
  };

  const addMedication = () => {
    setMedications([...medications, { name: "", dosage: "", duration: "", instructions: "" }]);
  };

  const removeMedication = (index: number) => {
    setMedications(medications.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (!selectedPatient) {
      alert("Select patient");
      setIsSubmitting(false);
      return;
    }

    try {
      const now = new Date();
      const createdAt = now.toISOString();

      // The backend patients array might have _id instead of id depending on Mongoose virtuals
      const patient = patients.find(p => p.id === selectedPatient || p._id === selectedPatient);
      
      const validMedications = medications.filter(
        m => m.name.trim() !== '' || m.dosage.trim() !== '' || m.duration.trim() !== '' || m.instructions.trim() !== ''
      );

      for (const m of validMedications) {
        if (!m.name.trim() || !m.dosage.trim() || !m.duration.trim() || !m.instructions.trim()) {
          alert("Please fill out all fields (name, dosage, duration, instructions) for the entered medications.");
          setIsSubmitting(false);
          return;
        }
      }

      const payload = {
        patientId: selectedPatient,
        patientName: patient?.name || '',
        doctorName,
        medications: validMedications,
        notes,
        createdAt,
      };

      console.log("Prescription Payload:", payload);

      const createdPrescription = await createPrescription(payload);

      setPrescriptions(prev => [createdPrescription, ...prev]);
      setOpen(false);

      const patientDetails = await getPatientDetails(selectedPatient);

      generatePrescriptionPDF({
        patientName: createdPrescription.patientName,
        age: patient?.age || 0,
        gender: patient?.gender || '',
        contact: patientDetails?.phone || '',
        doctorName,
        medications,
        notes,
        createdAt
      });

      setMedications([{ name: "", dosage: "", duration: "", instructions: "" }]);
      setNotes("");
      setSelectedPatient("");
    } catch (err) {
      console.error(err);
    }

    setIsSubmitting(false);
  };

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

          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>E-Prescriptions</CardTitle>
              <CardDescription>
                Create and manage digital prescriptions.
              </CardDescription>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  New Prescription
                </Button>
              </DialogTrigger>

              <DialogContent className="sm:max-w-[625px] max-h-[90vh] bg-card text-card-foreground">

                <DialogHeader>
                  <DialogTitle>Create E-Prescription</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="flex flex-col max-h-[80vh]">

                  <div className="flex-1 overflow-y-auto pr-2 space-y-4">

                    {/* PATIENT */}
                    <div>
                      <Label>Patient</Label>
                      <Select onValueChange={(value) => setSelectedPatient(value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a patient" />
                        </SelectTrigger>
                        <SelectContent>
                          {patients.map(p => (
                            <SelectItem key={p?._id || p?.id || Math.random().toString()} value={p?._id || p?.id}>
                              {p?.name || 'Unknown Patient'}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* MEDICATIONS */}
                    {medications.map((med, index) => (
                      <div key={index} className="border border-border rounded-lg p-4 space-y-2">

                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <Label>Medicine</Label>
                            <Input
                              placeholder="e.g., Paracetamol"
                              value={med.name}
                              onChange={(e) => handleMedicationChange(index, "name", e.target.value)}
                            />
                          </div>

                          <div>
                            <Label>Dosage</Label>
                            <Input
                              placeholder="e.g., 500mg"
                              value={med.dosage}
                              onChange={(e) => handleMedicationChange(index, "dosage", e.target.value)}
                            />
                          </div>

                          <div>
                            <Label>Duration</Label>
                            <Select
                              value={med.duration}
                              onValueChange={(value) => handleMedicationChange(index, "duration", value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select duration" />
                              </SelectTrigger>
                              <SelectContent>
                                {durationOptions.map((duration) => (
                                  <SelectItem key={duration} value={duration}>
                                    {duration}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div>
                          <Label>Instructions</Label>
                          <Select
                            value={med.instructions}
                            onValueChange={(value) => handleMedicationChange(index, "instructions", value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select instruction" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="before">Take Before Meal - One Time</SelectItem>
                              <SelectItem value="before">Take Before Meal - Two Times</SelectItem>
                              <SelectItem value="before">Take Before Meal - Three Times</SelectItem>
                              <SelectItem value="after">Take After Meal - One Time</SelectItem>
                              <SelectItem value="after">Take After Meal - Two Times</SelectItem>
                              <SelectItem value="after">Take After Meal - Three Times</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeMedication(index)}
                            className="text-destructive hover:bg-muted"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Remove
                          </Button>
                        </div>

                      </div>
                    ))}

                    <Button type="button" variant="outline" className="w-full" onClick={addMedication}>
                      + Add Another Medication
                    </Button>

                    {/* NOTES */}
                    <div>
                      <Label>Additional Notes</Label>
                      <Textarea
                        placeholder="Any other notes..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                    </div>

                  </div>

                  {/* FOOTER */}
                  <div className="flex justify-end space-x-2 pt-4 border-t border-border bg-card">
                    <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                      Cancel
                    </Button>

                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting && (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      )}
                      Create & Save
                    </Button>
                  </div>

                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>

          {/* LIST */}
          <CardContent className="space-y-4">
            {prescriptions.map((rx) => {
              const firstMedication = rx.medications?.[0];
              const summary = firstMedication ? `${firstMedication.name} ${firstMedication.dosage}` : '';
              return (
                <div key={rx.id} className="border border-border rounded-lg p-4 hover:bg-muted">

                  <div className="flex items-center justify-between">

                    <div>
                      <p className="font-semibold text-foreground">
                        {rx.patientName || rx.patient?.name} - #{rx.id}
                      </p>

                      <p className="text-sm text-muted-foreground">
                        {summary}
                      </p>

                      <p className="text-xs text-muted-foreground mt-1">
                        Created: {rx.createdAt ? new Date(rx.createdAt).toLocaleString() : rx.date}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => generatePrescriptionPDF({
                        patientName: rx.patientName || rx.patient?.name || '',
                        age: 0,
                        gender: '',
                        contact: '',
                        doctorName,
                        medications: rx.medications || [],
                        notes: '',
                        createdAt: rx.createdAt || rx.date
                      })}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      PDF
                    </Button>

                  </div>

                </div>
              );
            })}
          </CardContent>

        </Card>

      </div>
    </>
  );
};

export default PrescriptionsPage;