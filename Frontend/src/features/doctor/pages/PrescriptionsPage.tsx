import React, { useEffect, useState } from 'react';
import PageTransition from '@/components/shared/PageTransition';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getPrescriptions, createPrescription, getPatients } from '@/utils/api';
import { Loader2, Plus, Download, Trash2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const PrescriptionsPage = () => {
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [open, setOpen] = useState(false);

  const [selectedPatient, setSelectedPatient] = useState("");
  const [notes, setNotes] = useState("");
  const [medications, setMedications] = useState([
    { name: "", dosage: "", duration: "", instructions: "" }
  ]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [prescriptionsData, patientsData] = await Promise.all([
        getPrescriptions(),
        getPatients()
      ]);
      setPrescriptions(prescriptionsData);
      setPatients(patientsData);
      setLoading(false);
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
      await createPrescription({ patientId: selectedPatient, medications, notes });
      const data = await getPrescriptions();
      setPrescriptions(data);

      setMedications([{ name: "", dosage: "", duration: "", instructions: "" }]);
      setNotes("");
      setSelectedPatient("");
      setOpen(false);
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
    <PageTransition>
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
                            <SelectItem key={p.id} value={p.id}>
                              {p.name}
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
                            <Input
                              placeholder="e.g., 7 days"
                              value={med.duration}
                              onChange={(e) => handleMedicationChange(index, "duration", e.target.value)}
                            />
                          </div>
                        </div>

                        <div>
                          <Label>Instructions</Label>
                          <Input
                            placeholder="e.g., Take after meals"
                            value={med.instructions}
                            onChange={(e) => handleMedicationChange(index, "instructions", e.target.value)}
                          />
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
            {prescriptions.map((rx) => (
              <div key={rx.id} className="border border-border rounded-lg p-4 hover:bg-muted">

                <div className="flex items-center justify-between">

                  <div>
                    <p className="font-semibold text-foreground">
                      {rx.patient?.name} - #{rx.id}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      {rx.medications?.map((m: any) =>
                        `${m.name} ${m.dosage}`
                      ).join(', ')}
                    </p>

                    <p className="text-xs text-muted-foreground mt-1">
                      Created: {rx.date}
                    </p>
                  </div>

                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    PDF
                  </Button>

                </div>

              </div>
            ))}
          </CardContent>

        </Card>

      </div>
    </PageTransition>
  );
};

export default PrescriptionsPage;