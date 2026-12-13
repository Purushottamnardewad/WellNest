import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { DEMO_ROLES } from '@/utils/demo';
import type { DemoRole } from '@/utils/demo';

/** Shown on every page of a demo, to look at the same clinic as someone else. */
export function DemoBar() {
  const navigate = useNavigate();
  const { user, enterDemo, logout } = useAuth();
  if (!user?.isDemo) return null;

  const change = async (role: DemoRole) => {
    await enterDemo(role);
    navigate(`/${role}`);
  };

  return (
    <section aria-label="Demo" className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-info/10 px-4 py-2 text-sm sm:px-6">
      <span><strong className="font-semibold">Demo.</strong><span className="hidden md:inline"> Only you can see it, and it's deleted after 24 hours.</span></span>
      <div role="group" aria-label="View the demo as" className="flex gap-1">
        {DEMO_ROLES.map(({ role, label }) => (
          <button
            key={role}
            type="button"
            aria-pressed={user.role === role}
            onClick={() => change(role)}
            className={cn(
              'rounded-md px-2 py-1 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              user.role === role ? 'bg-card shadow-sm' : 'underline-offset-4 hover:underline'
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <button type="button" onClick={logout} className="ml-auto rounded font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Leave
      </button>
    </section>
  );
}
