import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { saveVisitNotes } from '@/utils/api';

interface VisitNotesFormProps {
  appointmentId: string;
  initial: { diagnosis: string | null; visitNotes: string | null };
}

export function VisitNotesForm({ appointmentId, initial }: VisitNotesFormProps) {
  const [diagnosis, setDiagnosis] = useState(initial.diagnosis ?? '');
  const [visitNotes, setVisitNotes] = useState(initial.visitNotes ?? '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveVisitNotes(appointmentId, { diagnosis, visitNotes });
      toast.success('Visit notes saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-muted/30 rounded-lg p-4 space-y-4">
      <p className="text-xs text-muted-foreground">Saved to the patient's records, where they can read it.</p>
      <div className="space-y-1.5">
        <Label htmlFor="diagnosis">Diagnosis</Label>
        <Input id="diagnosis" value={diagnosis} maxLength={200} required onChange={(e) => setDiagnosis(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="visitNotes">Notes and advice</Label>
        <Textarea id="visitNotes" value={visitNotes} maxLength={3000} rows={4} onChange={(e) => setVisitNotes(e.target.value)} />
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={saving}>{saving ? 'Saving...' : 'Save Notes'}</Button>
      </div>
    </form>
  );
}
