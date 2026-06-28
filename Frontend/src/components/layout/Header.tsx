import { useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '@/context/AuthContext';
import { NotificationBell } from '../common/NotificationBell';

const titles: { [key: string]: string } = {
  '/doctor/dashboard': 'Dashboard',
  '/doctor/appointments': 'Appointments',
  '/doctor/queue': 'Patient Queue',
  '/doctor/prescriptions': 'E-Prescriptions',
  '/doctor/records': 'Patient Records',
  '/doctor/billing': 'Billing',
  '/doctor/earnings': 'Earnings',
  '/doctor/leave': 'Leave Requests',
  '/doctor/reviews': 'Reviews',
  '/doctor/settings': 'Settings',
};

const Header = () => {
  const { user } = useAuth();
  const location = useLocation();
  const pageTitle = titles[location.pathname] || 'Dashboard';
  const today = format(new Date(), 'eeee, MMMM d, yyyy');

  return (
    <header className="bg-background border-b border-border px-6 py-4 flex-shrink-0">
      <div className="flex items-center justify-between">

        {/* LEFT */}
        <div>
          <h2 className="text-2xl font-bold text-foreground">
            {pageTitle}
          </h2>
          <p className="text-muted-foreground">
            Welcome back, {user?.name}
          </p>
        </div>

        {/* RIGHT */}
        <div className="flex items-center space-x-4">

          {/* NOTIFICATION */}
          <NotificationBell />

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