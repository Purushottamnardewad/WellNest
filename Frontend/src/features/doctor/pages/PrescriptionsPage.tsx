import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PageLoader } from '@/components/shared/PageLoader';
import { matches, SearchInput } from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getPrescriptions, createPrescription, getPatients, getPrescriptionPdf, saveFile } from '@/utils/api';
import { personKey, personLabel } from '@/utils/people';
import type { PatientOfDoctor } from '@/utils/people';
import { toast } from 'sonner';
import { Loader2, Plus, Download, Trash2, Clock } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  const [patients, setPatients] = useState<PatientOfDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const [selectedPatient, setSelectedPatient] = useState("");
  const [notes, setNotes] = useState("");
  const [medications, setMedications] = useState<MedicationInput[]>([
    { name: "", dosage: "", duration: "", instructions: "", frequency: "", reminderTimes: [], remindersEnabled: false }
  ]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [prescriptionsData, patientsData] = await Promise.all([getPrescriptions(), getPatients()]);

        const normalizedPrescriptions = prescriptionsData.map((rx: any) => ({
          ...rx,
          patientName: rx.patientName || rx.patient?.name || '',
          createdAt: rx.createdAt || rx.date || ''
        }));

        setPrescriptions(normalizedPrescriptions);
        setPatients(patientsData);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load prescriptions');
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

    const patient = patients.find((option) => personKey(option) === selectedPatient);
    if (!patient) {
      toast.error('Select a patient');
      setIsSubmitting(false);
      return;
    }

    try {
      const validMedications = medications.filter(
        m => m.name.trim() !== '' || m.dosage.trim() !== '' || m.duration.trim() !== '' || m.instructions.trim() !== ''
      );

      for (const m of validMedications) {
        if (!m.name.trim() || !m.dosage.trim() || !m.duration.trim() || !m.instructions.trim()) {
          toast.error("Please fill out all core fields (name, dosage, duration, instructions) for the entered medications.");
          setIsSubmitting(false);
          return;
        }
      }

      const payload = {
        patientId: patient.patientId,
        familyMemberId: patient.familyMemberId,
        medications: validMedications,
        notes,
      };

      const createdPrescription = await createPrescription(payload);

      setPrescriptions(prev => [createdPrescription, ...prev]);
      setOpen(false);
      toast.success('Prescription created');

      setMedications([{ name: "", dosage: "", duration: "", instructions: "", frequency: "", reminderTimes: [], remindersEnabled: false }]);
      setNotes("");
      setSelectedPatient("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create prescription');
    }

    setIsSubmitting(false);
  };

  const handleDownload = async (id: string) => {
    try {
      saveFile(await getPrescriptionPdf(id, 'download'), `prescription-${id.slice(-8)}.pdf`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed');
    }
  };

  const shown = prescriptions.filter((rx) =>
    matches(search, rx.patientName, ...(rx.medications ?? []).map((medication: any) => medication.name))
  );

  if (loading) {
    return <PageLoader />;
  }

  return (
    <>
      <div>

        <Card className="bg-card text-card-foreground border-border">

          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
            <div>
              <CardTitle>Prescriptions you wrote</CardTitle>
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

              <DialogContent aria-describedby={undefined} className="max-w-2xl">

                <DialogHeader>
                  <DialogTitle>Create E-Prescription</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">

                  <div className="space-y-4">

                    {/* PATIENT */}
                    <div>
                      <p className="mb-1 text-sm font-medium">Patient</p>
                      <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                        <SelectTrigger aria-label="Patient">
                          <SelectValue placeholder="Select a patient" />
                        </SelectTrigger>
                        <SelectContent>
                          {patients.map(p => (
                            <SelectItem key={personKey(p)} value={personKey(p)}>
                              {personLabel(p)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* MEDICATIONS */}
                    {medications.map((med, index) => (
                      <div key={index} className="border border-border rounded-lg p-4 space-y-4">

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <Label htmlFor={`name-${index}`}>Medicine</Label>
                            <Input
                              id={`name-${index}`}
                              placeholder="e.g., Paracetamol"
                              value={med.name}
                              onChange={(e) => handleMedicationChange(index, "name", e.target.value)}
                            />
                          </div>

                          <div>
                            <Label htmlFor={`dosage-${index}`}>Dosage</Label>
                            <Input
                              id={`dosage-${index}`}
                              placeholder="e.g., 500mg"
                              value={med.dosage}
                              onChange={(e) => handleMedicationChange(index, "dosage", e.target.value)}
                            />
                          </div>

                          <div>
                            <p className="mb-1 text-sm font-medium">Duration</p>
                            <Select
                              value={med.duration}
                              onValueChange={(value) => handleMedicationChange(index, "duration", value)}
                            >
                              <SelectTrigger aria-label="Duration">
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
                          <p className="mb-1 text-sm font-medium">Instructions</p>
                          <Select
                            value={med.instructions}
                            onValueChange={(value) => handleMedicationChange(index, "instructions", value)}
                          >
                            <SelectTrigger aria-label="Instructions">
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
                              aria-label="Remind the patient automatically"
                              className="w-4 h-4 cursor-pointer accent-primary"
                              checked={med.remindersEnabled}
                              onChange={(e) => handleMedicationChange(index, "remindersEnabled", e.target.checked)}
                            />
                          </div>

                          {med.remindersEnabled && (
                            <div className="space-y-3 bg-card p-4 rounded-lg border border-border">
                              <div>
                                <p className="mb-1 text-sm font-medium">Frequency</p>
                                <Select
                                  value={med.frequency}
                                  onValueChange={(value) => handleFrequencyChange(index, value)}
                                >
                                  <SelectTrigger aria-label="Frequency">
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
                                          aria-label={`Reminder ${timeIdx + 1}`}
                                          value={time || ''}
                                          onChange={(e) => handleTimeChange(index, timeIdx, e.target.value)}
                                          className="bg-transparent border-none text-sm outline-none w-24 cursor-pointer"
                                        />
                                        <button
                                          type="button"
                                          aria-label={`Remove reminder ${timeIdx + 1}`}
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
                      <Label htmlFor="rx-notes">Additional Notes</Label>
                      <Textarea
                        id="rx-notes"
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
            {prescriptions.length > 0 && (
              <SearchInput label="Search by patient or medicine" value={search} onChange={setSearch} />
            )}
            {shown.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {prescriptions.length === 0 ? 'No prescriptions yet.' : 'No prescriptions match.'}
              </p>
            )}
            {shown.map((rx) => {
              const firstMedication = rx.medications?.[0];
              const summary = firstMedication ? `${firstMedication.name} ${firstMedication.dosage}` : '';
              return (
                <div key={rx.id} className="border border-border rounded-lg p-4 hover:bg-muted transition-colors">

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">
                        {rx.patientName}
                      </p>

                      <p className="text-sm text-muted-foreground">
                        {summary} {rx.medications?.length > 1 ? `(+${rx.medications.length - 1} more)` : ''}
                      </p>

                      <p className="text-xs text-muted-foreground mt-1 flex flex-wrap items-center gap-2">
                        <span>Created: {formatDateTime(rx.createdAt)}</span>
                        {rx.medications?.some((m: any) => m.remindersEnabled) && (
                          <span className="flex items-center gap-1 text-primary bg-primary/10 px-1.5 py-0.5 rounded text-xs font-medium">
                            <Clock className="w-3 h-3" /> Reminders Active
                          </span>
                        )}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Download prescription for ${rx.patientName}`}
                      onClick={() => handleDownload(rx.id)}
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