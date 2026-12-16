import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AuthCard, FormError } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TEXT_LINK } from '@/components/ui/link';
import { NativeSelect } from '@/components/ui/native-select';
import { PasswordInput } from '@/components/ui/password-input';
import { publicRequest } from '@/utils/api';
import { errorMessage } from '@/utils/errorMessage';

const EMPTY = { name: '', email: '', password: '', role: 'patient', specialty: '', licenseNumber: '' };

const RegisterPage = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [awaitingApproval, setAwaitingApproval] = useState(false);
  const isDoctor = form.role === 'doctor';

  const field = (name: keyof typeof EMPTY) => ({
    id: name,
    name,
    value: form[name],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: e.target.value }),
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { specialty, licenseNumber, ...account } = form;
      const { approvalStatus } = await publicRequest<{ approvalStatus: string }>(
        '/auth/register',
        isDoctor ? { ...account, specialty, licenseNumber } : account
      );
      if (approvalStatus === 'pending') {
        setAwaitingApproval(true);
      } else {
        toast.success('Account created. You can log in now.');
        navigate('/login');
      }
    } catch (err) {
      setError(errorMessage(err));
    }
    setLoading(false);
  };

  if (awaitingApproval) {
    return (
      <AuthCard
        icon={<Check />}
        tone="success"
        title="Registration received"
        description="A moderator will check your license details. We'll email you when your account is approved."
      >
        <Button asChild size="lg" className="w-full"><Link to="/login">Back to Login</Link></Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Create an account" description="Book visits and keep your health records in one place">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError>{error}</FormError>
        <div className="space-y-1.5">
          <Label htmlFor="role">I am a</Label>
          <NativeSelect {...field('role')}>
            <option value="patient">Patient</option>
            <option value="doctor">Doctor</option>
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input {...field('name')} autoComplete="name" minLength={2} maxLength={80} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input {...field('email')} type="email" autoComplete="email" placeholder="name@example.com" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <PasswordInput {...field('password')} autoComplete="new-password" aria-describedby="password-help" minLength={8} required />
          <p id="password-help" className="text-xs text-muted-foreground">At least 8 characters</p>
        </div>
        {isDoctor && (
          <div className="space-y-4 border-t pt-4 duration-200 animate-in fade-in-0">
            <div className="space-y-1.5">
              <Label htmlFor="specialty">Specialty</Label>
              <Input {...field('specialty')} placeholder="Cardiology" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="licenseNumber">Medical license number</Label>
              <Input {...field('licenseNumber')} placeholder="MH-12345" required />
            </div>
          </div>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? <><Loader2 className="animate-spin" /> Creating account...</> : 'Create Account'}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already have an account? <Link to="/login" className={TEXT_LINK}>Log in</Link>
      </p>
    </AuthCard>
  );
};

export default RegisterPage;
