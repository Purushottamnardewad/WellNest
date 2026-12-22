import { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';
import { clinicDay, formatDay } from '@/utils/clinicTime';
import { NotificationBell } from '../common/NotificationBell';
import Sidebar from './Sidebar';
import type { NavItem } from './navigation';

const ICON_BUTTON = buttonVariants({ variant: 'ghost', size: 'icon' });

/** The side menu on phones and tablets. */
const MobileMenu = ({ portal, nav }: { portal: string; nav: NavItem[] }) => {
  const [open, setOpen] = useState(false);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger aria-label="Open menu" className={cn(ICON_BUTTON, '-ml-3 sm:-ml-2.5 lg:hidden')}>
        <Menu aria-hidden />
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] dark:bg-black/60 data-[state=open]:duration-200 data-[state=closed]:duration-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r bg-background text-foreground shadow-lg transition-none ease-out-expo focus:outline-none data-[state=open]:duration-300 data-[state=closed]:duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left"
        >
          <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
          <Sidebar portal={portal} nav={nav} onNavigate={() => setOpen(false)} />
          <DialogPrimitive.Close aria-label="Close menu" className={cn(ICON_BUTTON, 'absolute right-2 top-2 sm:top-2.5')}>
            <X aria-hidden />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

const Header = ({ portal, nav, title }: { portal: string; nav: NavItem[]; title: string }) => {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4 sm:px-6 lg:px-8">
      <MobileMenu portal={portal} nav={nav} />
      <h1 className="min-w-0 flex-1 truncate text-md font-semibold">{title}</h1>
      <p className="mr-2 hidden text-sm tabular-nums text-muted-foreground xl:block">{formatDay(clinicDay())}</p>
      <NotificationBell />
      <div className="hidden sm:block"><ThemeToggle /></div>
    </header>
  );
};

export default Header;
