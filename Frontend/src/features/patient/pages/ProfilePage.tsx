import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ChangePasswordForm } from '@/components/shared/ChangePasswordForm';
import { PageLoader } from '@/components/shared/PageLoader';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PersonFields, toPersonDetails } from '@/components/shared/PersonFields';
import type { PersonDetails } from '@/components/shared/PersonFields';
import { useAuth } from '@/context/AuthContext';
import { getProfile, updateProfile } from '@/utils/api';

export default function ProfilePage() {
  const { user, updateName } = useAuth();
  const [details, setDetails] = useState<PersonDetails | null>(null);
  const [emailReminders, setEmailReminders] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getProfile()
      .then((profile) => {
        setDetails(toPersonDetails(profile));
        setEmailReminders(profile.emailReminders);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details) return;
    setSaving(true);
    try {
      const saved = await updateProfile({ ...details, emailReminders });
      setDetails(toPersonDetails(saved));
      updateName(saved.name);
      toast.success('Profile saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <p className="text-sm text-muted-foreground">
        Doctors see these details once they accept your appointment. You sign in as {user?.email}.
      </p>

      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      {!details && !error && <PageLoader />}
      {details && (
        <form onSubmit={handleSubmit} className="bg-card border border-border rounded-xl p-4 space-y-6 sm:p-6">
          <PersonFields value={details} onChange={setDetails} />
          <label className="flex items-start gap-3 text-sm">
            <Checkbox
              name="emailReminders"
              className="mt-0.5"
              checked={emailReminders}
              onChange={(e) => setEmailReminders(e.target.checked)}
            />
            <span>
              <span className="block font-medium">Email me the day before an appointment</span>
              <span className="text-muted-foreground">You always get reminders here in WellNest.</span>
            </span>
          </label>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
          </div>
        </form>
      )}
      <ChangePasswordForm />
    </div>
  );
}
