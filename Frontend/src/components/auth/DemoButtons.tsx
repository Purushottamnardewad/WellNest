import { useEffect, useState } from 'react';
import { FormError } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { DEMO_ROLES } from '@/utils/demo';
import type { DemoRole } from '@/utils/demo';
import { errorMessage } from '@/utils/errorMessage';

const SLOW_MS = 4000;

/** Lets visitors look around without signing up. */
export function DemoButtons() {
  const { enterDemo } = useAuth();
  const [starting, setStarting] = useState<DemoRole | null>(null);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!starting) return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [starting]);

  const start = async (role: DemoRole) => {
    setStarting(role);
    setError('');
    try {
      await enterDemo(role);
    } catch (err) {
      setError(errorMessage(err));
      setStarting(null);
    }
  };

  return (
    <section aria-labelledby="demo-title" className="mt-6 space-y-3 border-t border-border pt-6">
      <div className="text-center">
        <h2 id="demo-title" className="font-semibold">Just looking?</h2>
        <p className="text-sm text-muted-foreground">Try a private demo with made-up data. No sign-up needed.</p>
      </div>
      <FormError>{error}</FormError>
      <div className="grid grid-cols-3 gap-2">
        {DEMO_ROLES.map(({ role, label }) => (
          <Button
            key={role}
            type="button"
            variant="outline"
            className="px-2"
            aria-label={`Try the demo as a ${label.toLowerCase()}`}
            disabled={starting !== null}
            onClick={() => start(role)}
          >
            {starting === role ? 'Starting...' : label}
          </Button>
        ))}
      </div>
      <p role="status" className="text-center text-xs text-muted-foreground">
        {slow && 'The server is waking up. This can take a minute.'}
      </p>
    </section>
  );
}
