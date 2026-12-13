import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PersonFields, toPersonDetails } from '@/components/shared/PersonFields';
import type { PersonDetails } from '@/components/shared/PersonFields';
import { useAuth } from '@/context/AuthContext';
import { getProfile, updateProfile } from '@/utils/api';

export default function ProfilePage() {
  const { user, updateName } = useAuth();
  const [details, setDetails] = useState<PersonDetails | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getProfile()
      .then((profile) => setDetails(toPersonDetails(profile)))
      .catch((err: Error) => setError(err.message));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details) return;
    setSaving(true);
    try {
      const saved = await updateProfile(details);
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
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-foreground">My Profile</h1>
      <p className="text-muted-foreground mt-1 mb-6">
        Doctors see these details once they accept your appointment. You sign in as {user?.email}.
      </p>

      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      {!details && !error && <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />}
      {details && (
        <form onSubmit={handleSubmit} className="bg-card border border-border rounded-xl p-6 space-y-6">
          <PersonFields value={details} onChange={setDetails} />
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
          </div>
        </form>
      )}
    </div>
  );
}
