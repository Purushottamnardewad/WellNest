import { NavLink } from 'react-router-dom';
import { LogOut, Stethoscope } from 'lucide-react';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import type { NavItem } from './navigation';

const LINK = 'flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

interface SidebarProps {
  portal: string;
  nav: NavItem[];
  /** Called after a link is followed, to close the menu on phones. */
  onNavigate?: () => void;
}

/** What's inside the side menu, on every screen size. */
const Sidebar = ({ portal, nav, onNavigate }: SidebarProps) => {
  const { logout } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-border p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Stethoscope className="h-6 w-6" aria-hidden />
        </div>
        <div>
          <p className="text-lg font-bold">WellNest</p>
          <p className="text-sm text-muted-foreground">{portal}</p>
        </div>
      </div>

      <nav aria-label="Main" className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                LINK,
                isActive
                  ? 'bg-primary/10 font-semibold text-primary'
                  : 'font-medium text-muted-foreground hover:bg-muted hover:text-foreground'
              )
            }
          >
            <item.icon className="h-5 w-5" aria-hidden />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-border p-3">
        <div className="px-1 sm:hidden"><ThemeToggle /></div>
        <button type="button" onClick={logout} className={cn(LINK, 'w-full font-medium text-muted-foreground hover:bg-muted hover:text-foreground')}>
          <LogOut className="h-5 w-5" aria-hidden />
          Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
