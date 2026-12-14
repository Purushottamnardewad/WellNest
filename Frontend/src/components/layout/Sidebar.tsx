import { Fragment } from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { BrandMark } from '@/components/shared/BrandMark';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import type { NavItem } from './navigation';

const LINK =
  'focus-ring flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:h-8 [&_svg]:size-4 [&_svg]:shrink-0';

interface SidebarProps {
  portal: string;
  nav: NavItem[];
  /** Called after a link is followed, to close the menu on phones. */
  onNavigate?: () => void;
}

/** What's inside the side menu, on every screen size. */
const Sidebar = ({ portal, nav, onNavigate }: SidebarProps) => {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col">
      {/* As tall as the header, so the two lines meet */}
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b px-4">
        <BrandMark />
        <div className="min-w-0">
          <p className="text-md font-semibold leading-5">WellNest</p>
          <p className="truncate text-xs text-muted-foreground">{portal}</p>
        </div>
      </div>

      <nav aria-label="Main" className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-3">
        {nav.map((item, index) => (
          <Fragment key={item.to}>
            {item.group && item.group !== nav[index - 1]?.group && (
              <p className="px-2.5 pb-1 pt-4 text-xs font-medium text-subtle-foreground">{item.group}</p>
            )}
            <NavLink
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) => cn(LINK, isActive && 'bg-accent text-foreground [&_svg]:text-primary')}
            >
              <item.icon aria-hidden />
              {item.label}
            </NavLink>
          </Fragment>
        ))}
      </nav>

      <div className="space-y-1 border-t p-3">
        <div className="px-1 pb-1 sm:hidden"><ThemeToggle /></div>
        {user && (
          <div className="flex items-center gap-2.5 px-1.5 py-1">
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
        )}
        <button type="button" onClick={logout} className={cn(LINK, 'w-full')}>
          <LogOut aria-hidden />
          Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
