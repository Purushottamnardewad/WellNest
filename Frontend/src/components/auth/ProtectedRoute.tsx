import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  role: UserRole;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, role: requiredRole }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return null;
  }

  // If the user is not authenticated or the user object doesn't exist,
  // redirect them to the login page. We pass the current location in state
  // so we can redirect them back to their intended page after they log in.
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If the user is authenticated but does not have the required role for this route,
  // redirect them away. In this case, we send them back to the login page.
  // In a more complex app, this might redirect to a specific "Unauthorized" page.
  if (user.role !== requiredRole) {
    return <Navigate to="/login" replace />;
  }

  // If the user is authenticated and has the correct role, render the child components.
  return <>{children}</>;
};

export default ProtectedRoute;