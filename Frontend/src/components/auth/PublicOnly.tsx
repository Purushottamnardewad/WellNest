import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

const HOME = { patient: '/patient/dashboard', doctor: '/doctor/dashboard', moderator: '/moderator/overview' };

/** Sends people who are already logged in to the page they wanted, or their dashboard. */
export function PublicOnly({ children }: { children?: ReactNode }) {
  const { user, loading } = useAuth();
  const { state } = useLocation();

  if (loading) return null;
  if (user?.role) {
    const wanted = state?.from as { pathname: string; search: string } | undefined;
    const allowed = wanted?.pathname.startsWith(`/${user.role}/`);
    return <Navigate to={wanted && allowed ? `${wanted.pathname}${wanted.search}` : HOME[user.role]} replace />;
  }
  return children ?? <Navigate to="/login" replace />;
}
