import { useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '@/context/AuthContext';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { NotificationBell } from '../common/NotificationBell';
import type { NavItem } from './navigation';

const Header = ({ nav }: { nav: NavItem[] }) => {
  const { user } = useAuth();
  const location = useLocation();
  const page = nav.find((item) => item.to === location.pathname);
  const today = format(new Date(), 'eeee, MMMM d, yyyy');

  return (
    <header className="bg-background border-b border-border px-6 py-4 flex-shrink-0">
      <div className="flex items-center justify-between">

        {/* LEFT */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {page?.title ?? page?.label ?? 'WellNest'}
          </h1>
          <p className="text-muted-foreground">
            Welcome back, {user?.name}
          </p>
        </div>

        {/* RIGHT */}
        <div className="flex items-center space-x-4">

          {/* NOTIFICATION */}
          <NotificationBell />
          <ThemeToggle />

          {/* DATE */}
          <div className="text-right">
            <p className="text-sm font-medium text-foreground">
              {today}
            </p>
          </div>

        </div>

      </div>
    </header>
  );
};

export default Header;