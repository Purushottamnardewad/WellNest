import { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { useAuth } from '@/context/AuthContext';
import { clinicDay, formatDay } from '@/utils/clinicTime';
import { NotificationBell } from '../common/NotificationBell';
import Sidebar from './Sidebar';
import type { NavItem } from './navigation';

const ICON_BUTTON = 'rounded-lg p-2 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** The side menu on phones and tablets. */
const MobileMenu = ({ portal, nav }: { portal: string; nav: NavItem[] }) => {
  const [open, setOpen] = useState(false);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger aria-label="Open menu" className={`${ICON_BUTTON} lg:hidden`}>
        <Menu className="h-6 w-6" aria-hidden />
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-border bg-card text-card-foreground shadow-xl focus:outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-left"
        >
          <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
          <Sidebar portal={portal} nav={nav} onNavigate={() => setOpen(false)} />
          <DialogPrimitive.Close aria-label="Close menu" className={`${ICON_BUTTON} absolute right-3 top-5`}>
            <X className="h-5 w-5" aria-hidden />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

const Header = ({ portal, nav, title }: { portal: string; nav: NavItem[]; title: string }) => {
  const { user } = useAuth();

  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-border bg-background px-4 py-3 sm:px-6">
      <MobileMenu portal={portal} nav={nav} />
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl font-bold sm:text-2xl">{title}</h1>
        <p className="truncate text-sm text-muted-foreground">{user?.name}</p>
      </div>
      <NotificationBell />
      <div className="hidden sm:block"><ThemeToggle /></div>
      <p className="hidden text-sm font-medium xl:block">{formatDay(clinicDay())}</p>
    </header>
  );
};

export default Header;
