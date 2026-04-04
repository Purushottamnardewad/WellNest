import { useLocation } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '@/context/AuthContext';
import { useEffect, useState, useRef } from 'react';
import { getLeaveRequests } from '@/utils/api';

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

  const [leaveStatus, setLeaveStatus] = useState<any>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getLeaveRequests().then((leaves) => {
      if (!leaves || leaves.length === 0) return;

      const sorted = [...leaves].sort(
        (a, b) =>
          new Date(b.endDate).getTime() -
          new Date(a.endDate).getTime()
      );

      const latest = sorted[0];

      if (latest.status === 'Approved' || latest.status === 'Rejected') {
        setLeaveStatus(latest);
      } else {
        setLeaveStatus(null);
      }
    });
  }, []);

  useEffect(() => {
    if (!showDropdown) return;

    function handleClick(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    }

    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowDropdown(false);
    }

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleEsc);

    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showDropdown]);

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
          <div className="relative">
            <button
              className="p-2 text-muted-foreground hover:bg-muted rounded-lg relative"
              onClick={() => setShowDropdown((v) => !v)}
            >
              <Bell className="w-5 h-5" />
            </button>

            {leaveStatus && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full animate-pulse"></div>
            )}

            {/* DROPDOWN */}
            {showDropdown && (
              <div
                ref={dropdownRef}
                className="absolute right-0 mt-2 w-80 bg-card border border-border rounded-lg shadow-lg z-50 p-4"
              >

                {leaveStatus ? (
                  <>
                    <div className="flex items-center space-x-2 mb-2">
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${
                          leaveStatus.status === 'Approved'
                            ? 'bg-green-500'
                            : 'bg-destructive'
                        }`}
                      ></span>

                      <span className="font-semibold text-foreground">
                        {leaveStatus.status === 'Approved'
                          ? 'Leave Approved'
                          : 'Leave Rejected'}
                      </span>
                    </div>

                    <div className="text-sm text-muted-foreground">
                      Your leave request for{" "}
                      <b>{leaveStatus.startDate}</b> to{" "}
                      <b>{leaveStatus.endDate}</b> has been{" "}
                      <b>{leaveStatus.status.toLowerCase()}</b>.
                    </div>
                  </>
                ) : (
                  <div className="text-center text-primary font-semibold py-4">
                    No reminders for now
                  </div>
                )}

              </div>
            )}
          </div>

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