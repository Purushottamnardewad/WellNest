import { Suspense } from 'react';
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
import { lazyPage } from './utils/lazyPage';

const RegisterPage = lazyPage(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazyPage(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazyPage(() => import('./pages/ResetPasswordPage'));

const patientPages = {
  dashboard: lazyPage(() => import('./features/patient/pages/DashboardPage')),
  doctors: lazyPage(() => import('./features/patient/pages/DoctorsPage')),
  appointments: lazyPage(() => import('./features/patient/pages/AppointmentsPage')),
  prescriptions: lazyPage(() => import('./features/patient/pages/PrescriptionsPage')),
  records: lazyPage(() => import('./features/patient/pages/RecordsPage')),
  bills: lazyPage(() => import('./features/patient/pages/BillsPage')),
  queue: lazyPage(() => import('./features/patient/pages/QueuePage')),
  reminders: lazyPage(() => import('./features/patient/pages/RemindersPage')),
  family: lazyPage(() => import('./features/patient/pages/FamilyPage')),
  profile: lazyPage(() => import('./features/patient/pages/ProfilePage')),
};

const doctorPages = {
  dashboard: lazyPage(() => import('./features/doctor/pages/DashboardPage')),
  appointments: lazyPage(() => import('./features/doctor/pages/AppointmentsPage')),
  queue: lazyPage(() => import('./features/doctor/pages/QueuePage')),
  prescriptions: lazyPage(() => import('./features/doctor/pages/PrescriptionsPage')),
  records: lazyPage(() => import('./features/doctor/pages/RecordsPage')),
  billing: lazyPage(() => import('./features/doctor/pages/BillingPage')),
  earnings: lazyPage(() => import('./features/doctor/pages/EarningsPage')),
  leave: lazyPage(() => import('./features/doctor/pages/LeavePage')),
  reviews: lazyPage(() => import('./features/doctor/pages/ReviewsPage')),
  settings: lazyPage(() => import('./features/doctor/pages/SettingsPage')),
};

const moderatorPages = {
  overview: lazyPage(() => import('./features/moderator/pages/OverviewPage')),
  approvals: lazyPage(() => import('./features/moderator/pages/ApprovalsPage')),
  users: lazyPage(() => import('./features/moderator/pages/UsersPage')),
  appointments: lazyPage(() => import('./features/moderator/pages/AppointmentsPage')),
  leave: lazyPage(() => import('./features/moderator/pages/LeavePage')),
  billing: lazyPage(() => import('./features/moderator/pages/BillingPage')),
  announcements: lazyPage(() => import('./features/moderator/pages/AnnouncementsPage')),
  activity: lazyPage(() => import('./features/moderator/pages/ActivityPage')),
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
