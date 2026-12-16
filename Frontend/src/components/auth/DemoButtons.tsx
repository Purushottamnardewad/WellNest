import { useEffect, useState } from 'react';
import { CalendarCheck, ChevronRight, Loader2, ShieldCheck, Stethoscope } from 'lucide-react';
import { FormError } from '@/components/auth/AuthCard';
import { useAuth } from '@/context/AuthContext';
import { DEMO_ROLES } from '@/utils/demo';
import type { DemoRole } from '@/utils/demo';
import { errorMessage } from '@/utils/errorMessage';

const SLOW_MS = 4000;

const ABOUT = {
  patient: { Icon: CalendarCheck, text: 'Book visits, see records and pay bills' },
  doctor: { Icon: Stethoscope, text: "Run today's queue and write prescriptions" },
  moderator: { Icon: ShieldCheck, text: 'Approve doctors and see clinic reports' },
};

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
    <section aria-labelledby="demo-title" className="mt-8 space-y-3">
      <div className="space-y-1.5 text-center">
        <h2 id="demo-title" className="flex items-center gap-3 text-sm font-medium before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">Just looking?</h2>
        <p className="text-sm text-muted-foreground">
          <span className="min-[360px]:inline-block">Try a private demo with made-up data.</span>{' '}
          <span className="min-[360px]:inline-block">No sign-up needed.</span>
        </p>
      </div>
      <FormError>{error}</FormError>
      <div className="divide-y overflow-hidden rounded-lg border border-input bg-card shadow-xs">
        {DEMO_ROLES.map(({ role, label }) => {
          const { Icon, text } = ABOUT[role];
          return (
            <button
              key={role}
              type="button"
              disabled={starting !== null}
              onClick={() => start(role)}
              className="group flex w-full items-center gap-3 px-3 py-2.5 text-left outline-none transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary" aria-hidden>
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium"><span className="sr-only">Try the demo as a </span>{label}</span>
                <span className="block text-balance text-xs text-muted-foreground">{starting === role ? 'Starting...' : text}</span>
              </span>
              {starting === role
                ? <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-hidden />
                : <ChevronRight className="size-4 shrink-0 text-subtle-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />}
            </button>
          );
        })}
      </div>
      <p role="status" className="text-center text-xs text-muted-foreground empty:!mt-0">
        {slow && 'The server is waking up. This can take a minute.'}
      </p>
    </section>
  );
}
