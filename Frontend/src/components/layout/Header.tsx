import { useLocation } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';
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

  // Leave reminder logic
  const [leaveStatus, setLeaveStatus] = useState<{status: string, startDate: string, endDate: string} | null>(null);
  const [showDropdown, setShowDropdown] = useState(false); // Revert to open on click
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getLeaveRequests().then((leaves) => {
      if (!leaves || leaves.length === 0) return;
      // Find the latest leave (by endDate)
      const sorted = [...leaves].sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime());
      const latest = sorted[0];
      if (latest.status === 'Approved' || latest.status === 'Rejected') {
        setLeaveStatus({ status: latest.status, startDate: latest.startDate, endDate: latest.endDate });
      } else {
        setLeaveStatus(null);
      }
    });
  }, []);

  useEffect(() => {
    if (!showDropdown) return;
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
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
    <header className="bg-white shadow-sm border-b px-6 py-4 flex-shrink-0">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">{pageTitle}</h2>
          <p className="text-gray-600">Welcome back, {user?.name}</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="relative">
            <button
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg relative"
              onClick={() => {
                setShowDropdown((v) => !v);
              }}
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
            </button>
            {leaveStatus && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
            )}
            {/* Dropdown for leave reminder */}
            {showDropdown && (
              <div ref={dropdownRef} className="absolute right-0 mt-2 w-80 bg-white border-2 border-blue-500 rounded-lg shadow-lg z-50 p-4" style={{paddingTop: '1.5rem'}}>
                {/* Triangle pointer - centered below bell */}
                <div style={{
                  position: 'absolute',
                  top: '-18px',
                  right: '6.8px', // move further right to center under bell
                  width: 0,
                  height: 0,
                  borderLeft: '10px solid transparent',
                  borderRight: '10px solid transparent',
                  borderBottom: '12px solid #3b82f6',
                  zIndex: 51
                }}></div>
                <div style={{
                  position: 'absolute',
                  top: '-15px',
                  right: '24px', // match above for white fill
                  width: 0,
                  height: 0,
                  borderLeft: '8px solid transparent',
                  borderRight: '8px solid transparent',
                  borderBottom: '10px solid #fff',
                  zIndex: 52
                }}></div>
                {leaveStatus ? (
                  <>
                    <div className="flex items-center space-x-2 mb-2">
                      <span className={`inline-block w-2 h-2 rounded-full ${leaveStatus.status === 'Approved' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                      <span className="font-semibold text-gray-800">
                        {leaveStatus.status === 'Approved' ? 'Leave Approved' : 'Leave Rejected'}
                      </span>
                    </div>
                    <div className="text-sm text-gray-700">
                      Your leave request for <b>{leaveStatus.startDate}</b> to <b>{leaveStatus.endDate}</b> has been <b>{leaveStatus.status.toLowerCase()}</b> by the moderator.
                    </div>
                  </>
                ) : (
                  <div className="text-center text-teal-600 font-semibold py-4">Oops! No reminders for now</div>
                )}
              </div>
            )}
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-gray-800">{today}</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;