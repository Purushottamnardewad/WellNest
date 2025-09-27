import { Route, Routes, Navigate } from 'react-router-dom';
import DashboardLayout from './components/layout/DashboardLayout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/doctor/DashboardPage';
import AppointmentsPage from './pages/doctor/AppointmentsPage';
import PrescriptionsPage from './pages/doctor/PrescriptionsPage';
import RecordsPage from './pages/doctor/RecordsPage';
import QueuePage from './pages/doctor/QueuePage';
import EarningsPage from './pages/doctor/EarningsPage';
import LeavePage from './pages/doctor/LeavePage';
import ReviewsPage from './pages/doctor/ReviewsPage';
import SettingsPage from './pages/doctor/SettingsPage';
import BillingPage from './pages/doctor/BillingPage';
import { useAuth } from './hooks/useAuth';
import { AuthProvider } from './context/AuthContext';

/**
 * A component dedicated to handling the root path redirection logic.
 * This isolates the useAuth hook call from the main App component body.
 */
const RootRedirect = () => {
  const { isAuthenticated, user } = useAuth();
  
  // If the user is authenticated and is a doctor, redirect to the doctor's dashboard.
  // Otherwise, redirect to the login page.
  return isAuthenticated && user?.role === 'doctor' 
    ? <Navigate to="/doctor/dashboard" replace /> 
    : <Navigate to="/login" replace />;
};

function App() {
  // By moving the hook-dependent logic to the RootRedirect component,
  // we no longer need to call useAuth() here, which resolves the error.
  return (
    <AuthProvider>
      <Routes>
        {/* Public Route: Login Page */}
        <Route path="/login" element={<LoginPage />} />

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

        {/* Root Path Redirect Logic is now handled by the RootRedirect component */}
        <Route path="/" element={<RootRedirect />} />

        {/* Catch-all route for any other path */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;

