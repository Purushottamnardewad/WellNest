import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { SEGMENTED_ITEM, SEGMENTED_TRACK } from '@/components/ui/segmented';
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
    <section aria-label="Demo" className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted/60 px-4 py-1.5 text-sm sm:px-6 lg:px-8">
      <span className="text-muted-foreground"><strong className="font-semibold text-foreground">Demo.</strong><span className="hidden md:inline"> Only you can see it, and it's deleted after 24 hours.</span></span>
      <div role="group" aria-label="View the demo as" className={cn(SEGMENTED_TRACK, 'bg-background/60')}>
        {DEMO_ROLES.map(({ role, label }) => (
          <button
            key={role}
            type="button"
            aria-pressed={user.role === role}
            onClick={() => change(role)}
            className={cn(SEGMENTED_ITEM, 'h-8 px-2 sm:h-7 sm:px-2.5')}
          >
            {label}
          </button>
        ))}
      </div>
      <Button type="button" variant="ghost" size="sm" onClick={logout} className="-mr-2 ml-auto px-2 sm:px-2">
        Leave
      </Button>
    </section>
  );
}
