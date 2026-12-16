import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Mail } from 'lucide-react';
import { AuthCard, FormError } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TEXT_LINK } from '@/components/ui/link';
import { cn } from '@/lib/utils';
import { askForPasswordReset } from '@/utils/api';
import { errorMessage } from '@/utils/errorMessage';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await askForPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    }
    setSending(false);
  };

  return (
    <AuthCard
      icon={sent && <Mail />}
      title={sent ? 'Check your email' : 'Forgot your password?'}
      description={
        sent
          ? `If ${email} has an account, we've sent a link to choose a new password. It works for 30 minutes.`
          : "Enter your email and we'll send you a link to choose a new one."
      }
    >
      {sent ? (
        <p className="text-sm text-muted-foreground">
          Nothing there? Check your spam folder, or{' '}
          <button type="button" onClick={() => setSent(false)} className={TEXT_LINK}>try again</button>.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormError>{error}</FormError>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={sending}>
            {sending ? <><Loader2 className="animate-spin" /> Sending...</> : 'Send Link'}
          </Button>
        </form>
      )}
      <p className={cn('mt-5 text-sm', !sent && 'text-center')}>
        <Link to="/login" className={TEXT_LINK}>Back to login</Link>
      </p>
    </AuthCard>
  );
};

export default ForgotPasswordPage;
