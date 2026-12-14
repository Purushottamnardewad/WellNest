import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { FormError } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { changePassword } from '@/utils/api';
import { errorMessage } from '@/utils/errorMessage';

export function ChangePasswordForm() {
  const { user, logout } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await changePassword(current, next);
      toast.success('Password changed. Please log in again.');
      logout();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  // Demo accounts don't have one
  if (user?.isDemo) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>Changing it logs you out on every device, including this one.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormError>{error}</FormError>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="current-password">Current password</Label>
              <Input id="current-password" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={next} onChange={(e) => setNext(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="outline" disabled={saving}>{saving ? 'Changing...' : 'Change Password'}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
