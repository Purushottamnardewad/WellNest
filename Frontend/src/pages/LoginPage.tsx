import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthCard, FormError } from '@/components/auth/AuthCard';
import { DemoButtons } from '@/components/auth/DemoButtons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TEXT_LINK } from '@/components/ui/link';
import { PasswordInput } from '@/components/ui/password-input';
import { useAuth } from '@/context/AuthContext';
import { errorMessage } from '@/utils/errorMessage';

const LoginPage = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // The route sends them on once they are logged in
      await login(email, password);
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Log in" description="Welcome back to WellNest">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError>{error}</FormError>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="focus-ring rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground">Forgot password?</Link>
          </div>
          <PasswordInput id="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? <><Loader2 className="animate-spin" /> Logging in...</> : 'Log In'}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        New here? <Link to="/register" className={TEXT_LINK}>Create an account</Link>
      </p>
      <DemoButtons />
    </AuthCard>
  );
};

export default LoginPage;
