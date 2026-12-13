import { useLocation, useOutlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import type { NavItem } from './navigation';
import { AnimatePresence, motion } from 'framer-motion';

/** Sidebar, header and page area for the doctor and moderator portals. */
const DashboardLayout = ({ portal, nav }: { portal: string; nav: NavItem[] }) => {
  const location = useLocation();
  const outlet = useOutlet();

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <Sidebar portal={portal} nav={nav} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Header nav={nav} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="h-full"
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;