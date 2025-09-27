import { NavLink } from 'react-router-dom';
import { Stethoscope, Home, Calendar, FileText, Users, Clock, DollarSign, CalendarX, Star, Settings, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { motion } from 'framer-motion';

const navItems = [
  { to: '/doctor/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/doctor/appointments', icon: Calendar, label: 'Appointments' },
  { to: '/doctor/queue', icon: Clock, label: 'Queue' },
  { to: '/doctor/prescriptions', icon: FileText, label: 'Prescriptions' },
  { to: '/doctor/records', icon: Users, label: 'Records' },
  { to: '/doctor/billing', icon: FileText, label: 'Billing' },
  { to: '/doctor/earnings', icon: DollarSign, label: 'Earnings' },
  { to: '/doctor/leave', icon: CalendarX, label: 'Leave' },
  { to: '/doctor/reviews', icon: Star, label: 'Reviews' },
  { to: '/doctor/settings', icon: Settings, label: 'Settings' },
];

const Sidebar = () => {
    const { user, logout } = useAuth();

  return (
    <motion.div 
      initial={{ x: '-100%' }}
      animate={{ x: 0 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
      className="w-64 bg-white shadow-lg flex flex-col flex-shrink-0"
    >
      <div className="p-6 border-b flex items-center space-x-3">
          <div className="w-10 h-10 bg-teal-600 rounded-lg flex items-center justify-center">
            <Stethoscope className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">WellNest</h1>
            <p className="text-sm text-gray-500">Doctor Portal</p>
          </div>
      </div>
      <nav className="mt-6 flex-1 px-4 space-y-2">
          {navItems.map((item) => (
            <NavLink key={item.label} to={item.to} end className={({ isActive }) =>`flex items-center space-x-3 px-4 py-3 text-gray-600 hover:bg-teal-50 hover:text-teal-600 rounded-lg transition-colors ${isActive ? 'bg-teal-50 text-teal-600 font-semibold' : 'font-medium'}`}>
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
      </nav>
      <div className="p-4 border-t">
         <Button variant="ghost" className="w-full justify-start text-gray-600" onClick={logout}>
            <LogOut className="w-5 h-5 mr-3"/>
            <span className="font-medium">Logout</span>
         </Button>
      </div>
    </motion.div>
  );
};
export default Sidebar;