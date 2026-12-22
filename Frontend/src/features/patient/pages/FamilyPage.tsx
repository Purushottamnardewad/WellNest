import { Fragment, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CircleAlert, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar } from '@/components/shared/Avatar';
import { Callout } from '@/components/shared/Callout';
import { useConfirm } from '@/components/shared/useConfirm';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { Toolbar } from '@/components/shared/Toolbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { PersonFields } from '@/components/shared/PersonFields';
import { EMPTY_PERSON, toPersonDetails } from '@/utils/personDetails';
import { getFamily, removeFamilyMember, saveFamilyMember } from '@/utils/api';
import type { FamilyMember } from '@/utils/api';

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
    <form onSubmit={handleSubmit} className="space-y-5">
      <PersonFields value={details} onChange={setDetails}>
        <div className="space-y-1.5">
          <Label htmlFor="relation">Relation to you</Label>
          <NativeSelect id="relation" name="relation" required value={relation} onChange={(e) => setRelation(e.target.value)}>
            <option value="">Choose...</option>
            {RELATIONS.map((option) => <option key={option}>{option}</option>)}
          </NativeSelect>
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
    <div className="space-y-6">
      <Toolbar
        actions={
          <Button className="w-full sm:w-auto" onClick={() => setEditing('new')}>
            <Plus /> Add Member
          </Button>
        }
      >
        <p className="text-sm text-muted-foreground">Book visits and keep records for the people you care for.</p>
      </Toolbar>

      {error && <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>}
      {!family && !error && <PageLoader />}

      {family?.length === 0 && (
        <Card>
          <EmptyState
            icon={<Users />}
            title="No family members yet"
            description="Add someone to book appointments for them from your account."
          />
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {family?.map((member) => (
          <article key={member.id} className="flex flex-col rounded-lg border bg-card p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <Avatar name={member.name} size="lg" />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-md font-semibold">{member.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {[member.relation, member.age !== null && `${member.age} years`, member.bloodGroup].filter(Boolean).map((part, index) => (
                    <Fragment key={index}>
                      {index > 0 && <span aria-hidden> · </span>}
                      {part}
                    </Fragment>
                  ))}
                </p>
                {member.phone && <p className="text-sm tabular-nums text-muted-foreground">{member.phone}</p>}
                {member.allergies && (
                  <p className="mt-2 flex gap-1.5 text-sm">
                    <AlertTriangle className="mt-[3px] size-3.5 shrink-0 text-warning" aria-hidden />
                    <span className="min-w-0 break-words">Allergies: {member.allergies}</span>
                  </p>
                )}
              </div>
              <div className="-mr-2 -mt-1.5 flex">
                <Button variant="ghost" size="icon" className="sm:size-8" aria-label={`Edit ${member.name}`} onClick={() => setEditing(member)}>
                  <Pencil />
                </Button>
                <Button variant="ghost" size="icon" className="hover:text-destructive sm:size-8" aria-label={`Remove ${member.name}`} onClick={() => handleRemove(member)}>
                  <Trash2 />
                </Button>
              </div>
            </div>
            <div className="mt-auto pt-4">
              <div className="flex flex-wrap gap-2 border-t pt-4">
                <Button variant="ghost" className="flex-1" onClick={() => navigate(`/patient/records?member=${member.id}`)}>
                  View Records
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => navigate('/patient/appointments', { state: { bookFor: member.id } })}>
                  Book Appointment
                </Button>
              </div>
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
