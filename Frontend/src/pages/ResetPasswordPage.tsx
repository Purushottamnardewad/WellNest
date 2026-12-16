import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { AuthCard, FormError } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { TEXT_LINK } from '@/components/ui/link';
import { PasswordInput } from '@/components/ui/password-input';
import { useAuth } from '@/context/AuthContext';
import { resetPassword } from '@/utils/api';
import { errorMessage } from '@/utils/errorMessage';

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  // After the #, which browsers never send to a server
  const token = useLocation().hash.slice(1);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await resetPassword(token, password);
      toast.success('Password changed. You can log in now.');
      // Any login saved here stopped working when the password changed
      if (user) logout();
      else navigate('/login', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  if (!token) {
    return (
      <AuthCard icon={<TriangleAlert />} tone="warning" title="This link is incomplete" description="Open the link from your email again, or ask for a new one.">
        <Button asChild size="lg" className="w-full"><Link to="/forgot-password">Get a New Link</Link></Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" description="You'll be logged out on every device.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError>{error}</FormError>
        <div className="space-y-1.5">
          <Label htmlFor="password">New password</Label>
          <PasswordInput
            id="password" autoComplete="new-password" aria-describedby="password-help"
            minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required
          />
          <p id="password-help" className="text-xs text-muted-foreground">At least 8 characters</p>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={saving}>
          {saving ? <><Loader2 className="animate-spin" /> Saving...</> : 'Save Password'}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm">
        <Link to="/forgot-password" className={TEXT_LINK}>Get a new link</Link>
      </p>
    </AuthCard>
  );
};

export default ResetPasswordPage;
