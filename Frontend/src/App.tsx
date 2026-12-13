import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicOnly } from './components/auth/PublicOnly';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';
import { doctorNav, moderatorNav, patientNav } from './components/layout/navigation';
import type { NavItem } from './components/layout/navigation';
import { ConfirmProvider } from './components/shared/ConfirmDialog';
import { PageLoader } from './components/shared/PageLoader';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import LoginPage from './pages/LoginPage';

// Each page is downloaded the first time it's opened
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));

const patientPages = {
  dashboard: lazy(() => import('./features/patient/pages/DashboardPage')),
  doctors: lazy(() => import('./features/patient/pages/DoctorsPage')),
  appointments: lazy(() => import('./features/patient/pages/AppointmentsPage')),
  prescriptions: lazy(() => import('./features/patient/pages/PrescriptionsPage')),
  records: lazy(() => import('./features/patient/pages/RecordsPage')),
  bills: lazy(() => import('./features/patient/pages/BillsPage')),
  queue: lazy(() => import('./features/patient/pages/QueuePage')),
  reminders: lazy(() => import('./features/patient/pages/RemindersPage')),
  family: lazy(() => import('./features/patient/pages/FamilyPage')),
  profile: lazy(() => import('./features/patient/pages/ProfilePage')),
};

const doctorPages = {
  dashboard: lazy(() => import('./features/doctor/pages/DashboardPage')),
  appointments: lazy(() => import('./features/doctor/pages/AppointmentsPage')),
  queue: lazy(() => import('./features/doctor/pages/QueuePage')),
  prescriptions: lazy(() => import('./features/doctor/pages/PrescriptionsPage')),
  records: lazy(() => import('./features/doctor/pages/RecordsPage')),
  billing: lazy(() => import('./features/doctor/pages/BillingPage')),
  earnings: lazy(() => import('./features/doctor/pages/EarningsPage')),
  leave: lazy(() => import('./features/doctor/pages/LeavePage')),
  reviews: lazy(() => import('./features/doctor/pages/ReviewsPage')),
  settings: lazy(() => import('./features/doctor/pages/SettingsPage')),
};

const moderatorPages = {
  overview: lazy(() => import('./features/moderator/pages/OverviewPage')),
  approvals: lazy(() => import('./features/moderator/pages/ApprovalsPage')),
  users: lazy(() => import('./features/moderator/pages/UsersPage')),
  appointments: lazy(() => import('./features/moderator/pages/AppointmentsPage')),
  leave: lazy(() => import('./features/moderator/pages/LeavePage')),
  billing: lazy(() => import('./features/moderator/pages/BillingPage')),
  announcements: lazy(() => import('./features/moderator/pages/AnnouncementsPage')),
  activity: lazy(() => import('./features/moderator/pages/ActivityPage')),
};

const portal = (
  role: 'patient' | 'doctor' | 'moderator',
  name: string,
  nav: NavItem[],
  pages: Record<string, React.ComponentType>
) => (
  <Route
    path={`/${role}`}
    element={
      <ProtectedRoute role={role}>
        <DashboardLayout portal={name} nav={nav} />
      </ProtectedRoute>
    }
  >
    {Object.entries(pages).map(([path, Page]) => (
      <Route key={path} path={path} element={<Page />} />
    ))}
    {/* The first page in the menu */}
    <Route index element={<Navigate to={nav[0].to} replace />} />
    <Route path="*" element={<Navigate to={nav[0].to} replace />} />
  </Route>
);

const App = () => (
  <AuthProvider>
    <NotificationProvider>
      <ConfirmProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
            <Route path="/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {portal('patient', 'Patient Portal', patientNav, patientPages)}
            {portal('doctor', 'Doctor Portal', doctorNav, doctorPages)}
            {portal('moderator', 'Moderator Portal', moderatorNav, moderatorPages)}

            <Route path="*" element={<PublicOnly />} />
          </Routes>
        </Suspense>
      </ConfirmProvider>
    </NotificationProvider>
  </AuthProvider>
);

export default App;
