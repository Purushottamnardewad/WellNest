import { Route, Routes, Navigate, useLocation } from 'react-router-dom';
import DashboardLayout from './components/layout/DashboardLayout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './features/doctor/pages/DashboardPage';
import AppointmentsPage from './features/doctor/pages/AppointmentsPage';
import PrescriptionsPage from './features/doctor/pages/PrescriptionsPage';
import RecordsPage from './features/doctor/pages/RecordsPage';
import QueuePage from './features/doctor/pages/QueuePage';
import EarningsPage from './features/doctor/pages/EarningsPage';
import LeavePage from './features/doctor/pages/LeavePage';
import ReviewsPage from './features/doctor/pages/ReviewsPage';
import SettingsPage from './features/doctor/pages/SettingsPage';
import BillingPage from './features/doctor/pages/BillingPage';
import ModeratorDashboardPage from './features/moderator/pages/ModeratorDashboardPage';
import LeaveManagement from './features/moderator/pages/LeaveManagement';
import { ModeratorLayout } from './features/moderator/layouts/ModeratorLayout';
import PatientDashboardPage from './features/patient/pages/PatientDashboardPage';
import { useAuth } from './context/AuthContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { AnimatePresence } from 'framer-motion';

/**
 * A component dedicated to handling the root path redirection logic.
 * This isolates the useAuth hook call from the main App component body.
 */
const RootRedirect = () => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const isDev = import.meta.env.DEV;
  
  // In development mode, always show LoginPage at root for easy testing
  if (isDev) {
    return <LoginPage />;
  }
  
  // Allow access to /login even when authenticated (for development testing)
  if (location.pathname === '/login') {
    return <LoginPage />;
  }
  
  // If the user is authenticated, redirect based on their role
  // Otherwise, redirect to the login page.
  if (isAuthenticated && user?.role === 'doctor') {
    return <Navigate to="/doctor/dashboard" replace />;
  } else if (isAuthenticated && user?.role === 'moderator') {
    return <Navigate to="/moderator" replace />;
  } else if (isAuthenticated && user?.role === 'patient') {
    return <Navigate to="/patient" replace />;
  } else {
    return <Navigate to="/login" replace />;
  }
};

function App() {
  const location = useLocation();

  const isDoctorRoute = location.pathname.startsWith('/doctor');
  const isPatientRoute = location.pathname.startsWith('/patient');
  
  let routeKey = location.pathname;
  if (isDoctorRoute) routeKey = 'doctor-portal';
  else if (isPatientRoute) routeKey = 'patient-portal';

  return (
    <AuthProvider>
    <NotificationProvider>
      <AnimatePresence mode="wait">
        <Routes location={location} key={routeKey}>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Doctor Routes with Layout */}
          <Route 
            element={
              <ProtectedRoute role="doctor">
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/doctor/dashboard" element={<DashboardPage />} />
            <Route path="/doctor/appointments" element={<AppointmentsPage />} />
            <Route path="/doctor/prescriptions" element={<PrescriptionsPage />} />
            <Route path="/doctor/records" element={<RecordsPage />} />
            <Route path="/doctor/queue" element={<QueuePage />} />
            <Route path="/doctor/billing" element={<BillingPage />} />
            <Route path="/doctor/earnings" element={<EarningsPage />} />
            <Route path="/doctor/leave" element={<LeavePage />} />
            <Route path="/doctor/reviews" element={<ReviewsPage />} />
            <Route path="/doctor/settings" element={<SettingsPage />} />
          </Route>

          {/* Protected Moderator Routes */}
          <Route 
            path="/moderator" 
            element={
              <ProtectedRoute role="moderator">
                <ModeratorDashboardPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/moderator/leave" 
            element={
              <ProtectedRoute role="moderator">
                <ModeratorLayout>
                  <LeaveManagement />
                </ModeratorLayout>
              </ProtectedRoute>
            } 
          />

          {/* Protected Patient Routes */}
          <Route 
            path="/patient/*" 
            element={
              <ProtectedRoute role="patient">
                <PatientDashboardPage />
              </ProtectedRoute>
            } 
          />

          {/* Root Path Redirect Logic is now handled by the RootRedirect component */}
          <Route path="/" element={<RootRedirect />} />

          {/* Catch-all route for any other path */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </NotificationProvider>
    </AuthProvider>
  );
}

export default App;