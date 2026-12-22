import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { SearchInput } from '@/components/shared/SearchInput';
import { matches } from '@/utils/search';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getPrescriptions, createPrescription, getPatients, getPrescriptionPdf, saveFile } from '@/utils/api';
import { personKey, personLabel } from '@/utils/people';
import type { PatientOfDoctor } from '@/utils/people';
import { toast } from 'sonner';
import { Loader2, Plus, Download, Trash2, Clock, Pill, TriangleAlert } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDateTime } from '@/utils/clinicTime';

const TIME_CHIP =
  'flex h-9 items-center gap-1 rounded-md border border-input bg-card pl-2.5 pr-1 shadow-xs transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20 sm:h-8';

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

  const patient = patients.find((option) => personKey(option) === selectedPatient);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    // Allergies may have changed since the page was opened. If this fails, the earlier list stays
    if (next) getPatients().then(setPatients, () => {});
  };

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
    <Card className="overflow-hidden">

      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Prescriptions you wrote</CardTitle>
          <CardDescription>
            Create and manage digital prescriptions with automated patient reminders.
          </CardDescription>
        </div>

        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button>
              <Plus />
              New Prescription
            </Button>
          </DialogTrigger>

          <DialogContent aria-describedby={undefined} className="max-w-2xl">

            <DialogHeader>
              <DialogTitle>Create E-Prescription</DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-5">

              <div className="space-y-5">

                {/* PATIENT */}
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Patient</p>
                  <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                    <SelectTrigger aria-label="Patient" aria-describedby={patient && 'rx-allergies'}>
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
                  {patient?.allergies && (
                    <Callout id="rx-allergies" tone="warning" icon={<TriangleAlert />} className="break-words">
                      <span className="font-medium">Allergies:</span> {patient.allergies}
                    </Callout>
                  )}
                  {patient && !patient.allergies && (
                    <p id="rx-allergies" className="text-xs text-muted-foreground">No allergies recorded. Ask the patient to be sure.</p>
                  )}
                </div>

                {/* MEDICATIONS */}
                {medications.map((med, index) => (
                  <div key={index} className="space-y-4 border-t pt-5">

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label htmlFor={`name-${index}`}>Medicine</Label>
                        <Input
                          id={`name-${index}`}
                          placeholder="e.g., Paracetamol"
                          value={med.name}
                          onChange={(e) => handleMedicationChange(index, "name", e.target.value)}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`dosage-${index}`}>Dosage</Label>
                        <Input
                          id={`dosage-${index}`}
                          placeholder="e.g., 500mg"
                          value={med.dosage}
                          onChange={(e) => handleMedicationChange(index, "dosage", e.target.value)}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-sm font-medium">Duration</p>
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

                    <div className="space-y-1.5">
                      <p className="text-sm font-medium">Instructions</p>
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
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                      <label className="flex items-start gap-3 text-sm">
                        <Checkbox
                          aria-label="Remind the patient automatically"
                          className="mt-0.5"
                          checked={med.remindersEnabled}
                          onChange={(e) => handleMedicationChange(index, "remindersEnabled", e.target.checked)}
                        />
                        <span>
                          <span className="block font-medium">Automated Reminders</span>
                          <span className="block text-xs text-muted-foreground">Patient will be notified automatically.</span>
                        </span>
                      </label>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeMedication(index)}
                        className="order-last -ml-3 hover:text-destructive sm:order-none sm:-mr-3 sm:ml-0"
                      >
                        <Trash2 />
                        Remove Medication
                      </Button>

                      {med.remindersEnabled && (
                        <div className="w-full space-y-4 rounded-md bg-muted/50 p-4">
                          <div className="space-y-1.5">
                            <p className="text-sm font-medium">Frequency</p>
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
                              <Label className="mb-1.5">Scheduled Times</Label>
                              <div className="flex flex-wrap gap-2">
                                {med.reminderTimes.map((time, timeIdx) => (
                                  <div key={timeIdx} className={TIME_CHIP}>
                                    <input
                                      type="time"
                                      aria-label={`Reminder ${timeIdx + 1}`}
                                      value={time || ''}
                                      onChange={(e) => handleTimeChange(index, timeIdx, e.target.value)}
                                      className="cursor-pointer border-none bg-transparent text-base tabular-nums outline-none sm:text-sm"
                                    />
                                    <button
                                      type="button"
                                      aria-label={`Remove reminder ${timeIdx + 1}`}
                                      onClick={() => removeTime(index, timeIdx)}
                                      className="focus-ring inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-destructive"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </button>
                                  </div>
                                ))}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => addTime(index)}
                                >
                                  <Plus /> Add Time
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                <Button type="button" variant="outline" className="w-full" onClick={addMedication}>
                  <Plus /> Add Another Medication
                </Button>

                {/* NOTES */}
                <div className="space-y-1.5">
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
              <div className="flex justify-end gap-2 border-t pt-5">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>

                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && (
                    <Loader2 className="animate-spin" />
                  )}
                  Create & Save
                </Button>
              </div>

            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>

      {/* LIST */}
      {prescriptions.length > 0 && (
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <SearchInput label="Search by patient or medicine" value={search} onChange={setSearch} />
        </div>
      )}
      <div className="divide-y border-t">
        {shown.length === 0 && (
          <EmptyState icon={<Pill />} title={prescriptions.length === 0 ? 'No prescriptions yet.' : 'No prescriptions match.'} />
        )}
        {shown.map((rx) => {
          const firstMedication = rx.medications?.[0];
          const summary = firstMedication ? `${firstMedication.name} ${firstMedication.dosage}` : '';
          return (
            <div key={rx.id} className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {rx.patientName}
                </p>

                <p className="text-sm text-muted-foreground">
                  {summary} {rx.medications?.length > 1 ? `(+${rx.medications.length - 1} more)` : ''}
                </p>

                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs tabular-nums text-muted-foreground">
                  <span>Created: {formatDateTime(rx.createdAt)}</span>
                  {rx.medications?.some((m: any) => m.remindersEnabled) && (
                    <Badge variant="soft" tone="info">
                      <Clock className="size-3" aria-hidden /> Reminders Active
                    </Badge>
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
                <Download />
                PDF
              </Button>
            </div>
          );
        })}
      </div>

    </Card>
  );
};

export default PrescriptionsPage;
