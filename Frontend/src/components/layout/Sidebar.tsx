import { NavLink } from 'react-router-dom';
import {
  Stethoscope,
  Home,
  Calendar,
  FileText,
  Users,
  Clock,
  IndianRupee,
  CalendarX,
  Star,
  Settings,
  LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { motion } from 'framer-motion';

const navItems = [
  { to: '/doctor/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/doctor/appointments', icon: Calendar, label: 'Appointments' },
  { to: '/doctor/queue', icon: Clock, label: 'Queue' },
  { to: '/doctor/prescriptions', icon: FileText, label: 'Prescriptions' },
  { to: '/doctor/records', icon: Users, label: 'Records' },
  { to: '/doctor/billing', icon: FileText, label: 'Billing' },
  { to: '/doctor/earnings', icon: IndianRupee, label: 'Earnings' },
  { to: '/doctor/leave', icon: CalendarX, label: 'Leave' },
  { to: '/doctor/reviews', icon: Star, label: 'Reviews' },
  { to: '/doctor/settings', icon: Settings, label: 'Settings' },
];

const Sidebar = () => {
  const { logout } = useAuth();

  return (
    <motion.div
      initial={{ x: '-100%' }}
      animate={{ x: 0 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
      className="w-64 bg-background border-r border-border flex flex-col flex-shrink-0"
    >
      {/* HEADER */}
      <div className="p-6 border-b border-border flex items-center space-x-3">
        <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
          <Stethoscope className="w-6 h-6 text-primary-foreground" />
        </div>

        <div>
          <h1 className="text-xl font-bold text-foreground">WellNest</h1>
          <p className="text-sm text-muted-foreground">Doctor Portal</p>
        </div>
      </div>

      {/* NAV */}
      <nav className="mt-6 flex-1 px-4 space-y-2 overflow-y-auto min-h-0">
        {navItems.map((item) => (
          <NavLink
            key={item.label}
            to={item.to}
            end
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-muted text-primary font-semibold'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground font-medium'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* FOOTER */}
      <div className="p-4 border-t border-border">
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:bg-muted"
          onClick={logout}
        >
          <LogOut className="w-5 h-5 mr-3" />
          <span className="font-medium">Logout</span>
        </Button>
      </div>
    </motion.div>
  );
};

export default Sidebar;