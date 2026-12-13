import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { PageLoader } from '@/components/shared/PageLoader';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { SELECT_CLASS } from '@/components/ui/nativeSelect';
import { EMPTY_PERSON, PersonFields, toPersonDetails } from '@/components/shared/PersonFields';
import { getFamily, removeFamilyMember, saveFamilyMember } from '@/utils/api';
import type { FamilyMember } from '@/utils/api';
import { initialsOf } from '@/utils/people';

const RELATIONS = ['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Brother', 'Sister', 'Other'];

interface MemberFormProps {
  member: FamilyMember | null;
  onSaved: () => void;
}

const MemberForm = ({ member, onSaved }: MemberFormProps) => {
  const [details, setDetails] = useState(member ? toPersonDetails(member) : EMPTY_PERSON);
  const [relation, setRelation] = useState(member?.relation ?? '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveFamilyMember({ ...details, relation }, member?.id);
      toast.success(member ? 'Changes saved' : `${details.name.trim()} added`);
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PersonFields value={details} onChange={setDetails}>
        <div className="space-y-1">
          <Label htmlFor="relation">Relation to you</Label>
          <select id="relation" name="relation" required value={relation} onChange={(e) => setRelation(e.target.value)} className={SELECT_CLASS}>
            <option value="">Choose...</option>
            {RELATIONS.map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
      </PersonFields>
      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : member ? 'Save Changes' : 'Add Member'}</Button>
      </div>
    </form>
  );
};

export default function FamilyPage() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [family, setFamily] = useState<FamilyMember[] | null>(null);
  const [error, setError] = useState('');
  // null: closed, 'new': adding, otherwise the member being edited
  const [editing, setEditing] = useState<FamilyMember | 'new' | null>(null);

  const load = useCallback(() => {
    getFamily()
      .then((members) => {
        setFamily(members);
        setError('');
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  const handleRemove = async (member: FamilyMember) => {
    const sure = await confirm({
      title: `Remove ${member.name}?`,
      description: 'Their past visits and bills are kept.',
      confirmLabel: 'Remove',
    });
    if (!sure) return;
    try {
      await removeFamilyMember(member.id);
      toast.success(`${member.name} removed`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove');
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">Book visits and keep records for the people you care for.</p>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4 mr-2" /> Add Member
        </Button>
      </div>

      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      {!family && !error && <PageLoader />}

      {family?.length === 0 && (
        <div className="bg-card border border-border rounded-xl p-10 text-center">
          <p className="font-medium text-foreground">No family members yet</p>
          <p className="text-sm text-muted-foreground mt-1">Add someone to book appointments for them from your account.</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {family?.map((member) => (
          <article key={member.id} className="bg-card border border-border rounded-xl shadow-card p-4 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="bg-primary rounded-xl w-14 h-14 shrink-0 flex items-center justify-center text-primary-foreground font-bold">
                {initialsOf(member.name)}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-bold text-foreground truncate">{member.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {[member.relation, member.age !== null && `${member.age} years`, member.bloodGroup].filter(Boolean).join(' • ')}
                </p>
                {member.phone && <p className="text-sm text-muted-foreground">{member.phone}</p>}
                {member.allergies && <p className="text-sm text-foreground mt-2">Allergies: {member.allergies}</p>}
              </div>
              <div className="flex">
                <Button variant="ghost" size="sm" aria-label={`Edit ${member.name}`} onClick={() => setEditing(member)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" aria-label={`Remove ${member.name}`} onClick={() => handleRemove(member)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-border">
              <Button variant="outline" className="flex-1" onClick={() => navigate(`/patient/records?member=${member.id}`)}>
                View Records
              </Button>
              <Button className="flex-1" onClick={() => navigate('/patient/appointments', { state: { bookFor: member.id } })}>
                Book Appointment
              </Button>
            </div>
          </article>
        ))}
      </div>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing === 'new' ? 'Add Family Member' : 'Edit Family Member'}</DialogTitle>
            <DialogDescription>Doctors see these details once they accept an appointment.</DialogDescription>
          </DialogHeader>
          {editing && (
            <MemberForm
              member={editing === 'new' ? null : editing}
              onSaved={() => {
                setEditing(null);
                load();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
