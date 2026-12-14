import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ChangePasswordForm } from '@/components/shared/ChangePasswordForm';
import { PageLoader } from '@/components/shared/PageLoader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/context/AuthContext';
import { getProfile, updateProfile } from '@/utils/api';
import { WorkingHoursForm } from '../components/WorkingHoursForm';

const EDITABLE = ['name', 'phone', 'qualifications', 'experienceYears', 'consultationFee', 'bio'] as const;
type Form = Record<(typeof EDITABLE)[number], string>;

const toForm = (profile: any) =>
  Object.fromEntries(EDITABLE.map((field) => [field, String(profile[field] ?? '')])) as Form;

const toNumber = (text: string) => (text === '' ? null : Number(text));

const SettingsPage = () => {
  const { updateName } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getProfile()
      .then((data) => {
        setProfile(data);
        setForm(toForm(data));
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const saved = await updateProfile({
        ...form,
        experienceYears: toNumber(form.experienceYears),
        consultationFee: toNumber(form.consultationFee),
      });
      setProfile(saved);
      setForm(toForm(saved));
      updateName(saved.name);
      toast.success('Profile saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (error) return <p className="text-sm text-destructive" role="alert">{error}</p>;
  if (!form) {
    return <PageLoader />;
  }

  const field = (name: keyof Form) => ({
    id: name,
    name,
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [name]: e.target.value }),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <WorkingHoursForm saved={profile.availability} />
      <Card>
        <CardHeader>
          <CardTitle>Profile Settings</CardTitle>
          <CardDescription>
            Patients see your specialty, qualifications, experience, fee and bio when they book. Your phone number stays private.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4 rounded-lg bg-muted p-4 text-sm">
            <dl className="grid gap-4 sm:grid-cols-3">
              {[['Email', profile.email], ['Specialty', profile.specialty], ['License number', profile.licenseNumber]].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium break-words">{value || 'Not provided'}</dd>
                </div>
              ))}
            </dl>
              <p className="text-xs text-muted-foreground">
                These were checked when you joined. Ask a moderator if they need to change.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <Input {...field('name')} minLength={2} maxLength={80} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input {...field('phone')} type="tel" placeholder="+91 98765 43210" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qualifications">Qualifications</Label>
                <Input {...field('qualifications')} maxLength={200} placeholder="MBBS, MD" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="experienceYears">Years of experience</Label>
                <Input {...field('experienceYears')} type="number" min={0} max={70} step={1} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="consultationFee">Consultation fee (₹)</Label>
                <Input {...field('consultationFee')} type="number" min={0} step="0.01" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="bio">About you</Label>
                <Textarea {...field('bio')} maxLength={600} />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <ChangePasswordForm />
    </div>
  );
};

export default SettingsPage;
