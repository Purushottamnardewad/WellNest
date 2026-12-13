import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getPrescriptions, createPrescription, getPatients, getPatientDetails, getDoctorProfile } from '@/utils/api';
import { Loader2, Plus, Download, Trash2, Clock } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { generatePrescriptionPDF } from '@/utils/pdf';
import { formatDateTime } from '@/utils/clinicTime';

const durationOptions = Array.from({ length: 15 }, (_, i) => `${i + 1} days`);

const frequencyPresets = [
  { label: 'Once Daily', times: ['08:00'] },
  { label: 'Twice Daily', times: ['08:00', '20:00'] },
  { label: 'Three Times Daily', times: ['08:00', '14:00', '20:00'] },
  { label: 'Four Times Daily', times: ['08:00', '12:00', '16:00', '20:00'] },
  { label: 'Every 6 Hours', times: ['06:00', '12:00', '18:00', '00:00'] },
  { label: 'Every 8 Hours', times: ['08:00', '16:00', '00:00'] },
  { label: 'Every 12 Hours', times: ['08:00', '20:00'] },
  { label: 'Custom', times: [] },
];

export interface MedicationInput {
  name: string;
  dosage: string;
  duration: string;
  instructions: string;
  frequency: string;
  reminderTimes: string[];
  remindersEnabled: boolean;
}

const PrescriptionsPage = () => {
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [open, setOpen] = useState(false);
  const [doctorName, setDoctorName] = useState('');

  const [selectedPatient, setSelectedPatient] = useState("");
  const [notes, setNotes] = useState("");
  const [medications, setMedications] = useState<MedicationInput[]>([
    { name: "", dosage: "", duration: "", instructions: "", frequency: "", reminderTimes: [], remindersEnabled: false }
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
        // Handle error quietly
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleMedicationChange = (index: number, field: keyof MedicationInput, value: any) => {
    const updated = [...medications];
    updated[index] = { ...updated[index], [field]: value };
    setMedications(updated);
  };

  const handleFrequencyChange = (index: number, freqLabel: string) => {
    const preset = frequencyPresets.find(p => p.label === freqLabel);
    const updated = [...medications];
    const newMed = { ...updated[index], frequency: freqLabel };
    if (preset && preset.label !== 'Custom') {
      newMed.reminderTimes = [...preset.times];
    }
    updated[index] = newMed;
    setMedications(updated);
  };

  const handleTimeChange = (medIndex: number, timeIndex: number, newTime: string) => {
    const updated = [...medications];
    const updatedTimes = [...updated[medIndex].reminderTimes];
    updatedTimes[timeIndex] = newTime;
    updated[medIndex] = { ...updated[medIndex], reminderTimes: updatedTimes };
    setMedications(updated);
  };

  const addTime = (medIndex: number) => {
    const updated = [...medications];
    const updatedTimes = [...updated[medIndex].reminderTimes, "08:00"];
    updated[medIndex] = { ...updated[medIndex], reminderTimes: updatedTimes };
    setMedications(updated);
  };

  const removeTime = (medIndex: number, timeIndex: number) => {
    const updated = [...medications];
    const updatedTimes = updated[medIndex].reminderTimes.filter((_, i) => i !== timeIndex);
    updated[medIndex] = { ...updated[medIndex], reminderTimes: updatedTimes };
    setMedications(updated);
  };

  const addMedication = () => {
    setMedications([...medications, { name: "", dosage: "", duration: "", instructions: "", frequency: "", reminderTimes: [], remindersEnabled: false }]);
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

      const patient = patients.find(p => p.id === selectedPatient || p._id === selectedPatient);
      
      const validMedications = medications.filter(
        m => m.name.trim() !== '' || m.dosage.trim() !== '' || m.duration.trim() !== '' || m.instructions.trim() !== ''
      );

      for (const m of validMedications) {
        if (!m.name.trim() || !m.dosage.trim() || !m.duration.trim() || !m.instructions.trim()) {
          alert("Please fill out all core fields (name, dosage, duration, instructions) for the entered medications.");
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
        medications: validMedications,
        notes,
        createdAt
      });

      setMedications([{ name: "", dosage: "", duration: "", instructions: "", frequency: "", reminderTimes: [], remindersEnabled: false }]);
      setNotes("");
      setSelectedPatient("");
    } catch (err) {
      // Handle error quietly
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
                Create and manage digital prescriptions with automated patient reminders.
              </CardDescription>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  New Prescription
                </Button>
              </DialogTrigger>

              <DialogContent className="sm:max-w-[700px] max-h-[90vh] bg-card text-card-foreground">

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
                      <div key={index} className="border border-border rounded-lg p-5 space-y-4 bg-muted/20">

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                              <SelectItem value="Take Before Meal - One Time">Take Before Meal - One Time</SelectItem>
                              <SelectItem value="Take Before Meal - Two Times">Take Before Meal - Two Times</SelectItem>
                              <SelectItem value="Take Before Meal - Three Times">Take Before Meal - Three Times</SelectItem>
                              <SelectItem value="Take After Meal - One Time">Take After Meal - One Time</SelectItem>
                              <SelectItem value="Take After Meal - Two Times">Take After Meal - Two Times</SelectItem>
                              <SelectItem value="Take After Meal - Three Times">Take After Meal - Three Times</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* REMINDERS CONFIGURATION */}
                        <div className="pt-2 border-t border-border mt-2">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <Label className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-primary" />
                                Automated Reminders
                              </Label>
                              <p className="text-xs text-muted-foreground mt-1">Patient will be notified automatically.</p>
                            </div>
                            <input 
                              type="checkbox"
                              className="w-4 h-4 cursor-pointer"
                              checked={med.remindersEnabled}
                              onChange={(e) => handleMedicationChange(index, "remindersEnabled", e.target.checked)}
                            />
                          </div>

                          {med.remindersEnabled && (
                            <div className="space-y-3 bg-card p-4 rounded-lg border border-border">
                              <div>
                                <Label>Frequency</Label>
                                <Select
                                  value={med.frequency}
                                  onValueChange={(value) => handleFrequencyChange(index, value)}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select frequency" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {frequencyPresets.map((preset) => (
                                      <SelectItem key={preset.label} value={preset.label}>
                                        {preset.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              {med.frequency && (
                                <div>
                                  <Label className="mb-2 block">Scheduled Times</Label>
                                  <div className="flex flex-wrap gap-2">
                                    {med.reminderTimes.map((time, timeIdx) => (
                                      <div key={timeIdx} className="flex items-center bg-muted rounded-md px-2 py-1">
                                        <input
                                          type="time"
                                          value={time || ''}
                                          onChange={(e) => handleTimeChange(index, timeIdx, e.target.value)}
                                          className="bg-transparent border-none text-sm outline-none w-24 cursor-pointer"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => removeTime(index, timeIdx)}
                                          className="text-muted-foreground hover:text-destructive ml-1"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    ))}
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => addTime(index)}
                                      className="h-8"
                                    >
                                      <Plus className="w-3.5 h-3.5 mr-1" /> Add Time
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex justify-end pt-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeMedication(index)}
                            className="text-destructive hover:bg-muted"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Remove Medication
                          </Button>
                        </div>

                      </div>
                    ))}

                    <Button type="button" variant="outline" className="w-full" onClick={addMedication}>
                      <Plus className="w-4 h-4 mr-2" /> Add Another Medication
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
                <div key={rx.id} className="border border-border rounded-lg p-4 hover:bg-muted transition-colors">

                  <div className="flex items-center justify-between">

                    <div>
                      <p className="font-semibold text-foreground">
                        {rx.patientName || rx.patient?.name} - #{rx.id.slice(-6)}
                      </p>

                      <p className="text-sm text-muted-foreground">
                        {summary} {rx.medications?.length > 1 ? `(+${rx.medications.length - 1} more)` : ''}
                      </p>

                      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                        <span>Created: {formatDateTime(rx.createdAt)}</span>
                        {rx.medications?.some((m: any) => m.remindersEnabled) && (
                          <span className="flex items-center gap-1 text-primary bg-primary/10 px-1.5 py-0.5 rounded text-[10px] font-medium">
                            <Clock className="w-3 h-3" /> Reminders Active
                          </span>
                        )}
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